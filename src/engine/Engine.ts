import * as THREE from "three";
import { VERT, buildFragment } from "./shader";
import { compileExpr } from "../lib/expr";

export type Mode = "fractal" | "attractor" | "nebula" | "cymatics" | "field" | "density" | "curve";

export type EngineEvents = {
  onStatus?: (s: string) => void;
  onTone?: (v: number) => void;
  onZoom?: (z: number) => void;
};

const sieve = (limit: number) => {
  const flags = new Uint8Array(limit + 1);
  const primes: number[] = [];
  for (let i = 2; i <= limit; i++) {
    if (!flags[i]) {
      primes.push(i);
      for (let j = i * i; j <= limit; j += i) flags[j] = 1;
    }
  }
  return primes;
};

export class Engine {
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  clock = new THREE.Clock();
  mode: Mode = "fractal";
  events: EngineEvents = {};

  fractalMesh!: THREE.Mesh;
  uniforms: Record<string, THREE.IUniform> = {
    u_time: { value: 0 },
    u_zoom: { value: 0.6 },
    u_center: { value: new THREE.Vector2(-0.6, 0) },
    u_resolution: { value: new THREE.Vector2(1, 1) },
    u_maxIter: { value: 300 },
    u_trapType: { value: 0 },
    u_julia: { value: new THREE.Vector2(0, 0) },
    u_mode: { value: 0 },
    u_p: { value: 0.3 },
    u_paletteShift: { value: 0 },
    u_paletteId: { value: 0 },
    u_glow: { value: 0.25 },
  };

  group = new THREE.Group();
  cloud: THREE.Points | null = null;
  curveLine: THREE.Line | null = null;
  autoRotate = true;
  rotSpeed = 0.15;
  flatView = false;
  private raf = 0;
  private dragging = false;
  private lastPos = { x: 0, y: 0 };
  private spherical = { theta: 0.6, phi: 1.1, radius: 90 };
  private container!: HTMLElement;
  private recorder: MediaRecorder | null = null;
  private chunks: BlobPart[] = [];
  audioStream: MediaStream | null = null;

  constructor(container: HTMLElement, events: EngineEvents = {}) {
    this.container = container;
    this.events = events;
    this.scene.background = new THREE.Color(0x04040c);
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 5000);
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(this.renderer.domElement);
    this.scene.add(this.group);

    const geo = new THREE.PlaneGeometry(2, 2);
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: VERT,
      fragmentShader: buildFragment("cmul(z,z) + c"),
    });
    this.fractalMesh = new THREE.Mesh(geo, mat);
    this.fractalMesh.frustumCulled = false;
    this.scene.add(this.fractalMesh);

    this.resize();
    window.addEventListener("resize", this.resize);
    this.bindPointer();
    this.loop();
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.resize);
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  resize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    (this.uniforms.u_resolution.value as THREE.Vector2).set(w, h);
  };

  setMode(m: Mode) {
    this.mode = m;
    this.fractalMesh.visible = m === "fractal";
    this.group.visible = m !== "fractal";
    this.flatView = false;
    this.group.position.set(0, 0, 0);
    // auto-rotate the orbitable 3D scenes (not fractals or flat 2D posters)
    this.autoRotate = m === "attractor" || m === "nebula" || m === "cymatics";
  }

  // ---------- fractal ----------
  setFormula(formula: string, spider = false) {
    const mat = this.fractalMesh.material as THREE.ShaderMaterial;
    mat.fragmentShader = buildFragment(formula, spider);
    mat.needsUpdate = true;
  }

  /**
   * Compute escape-time buffer for granular synthesis.
   * Samples a low-res grid of the fractal and returns smooth iteration counts.
   * This buffer becomes the granular synth's wavetable — every pixel's iteration
   * count drives a grain's pitch + position, making the sound unique to each view.
   */
  computeFractalBuffer(resX = 64, resY = 64): Float32Array {
    const maxIter = this.uniforms.u_maxIter.value as number;
    const zoom = this.uniforms.u_zoom.value as number;
    const center = this.uniforms.u_center.value as THREE.Vector2;
    const mode = this.uniforms.u_mode.value as number;
    const julia = this.uniforms.u_julia.value as THREE.Vector2;
    const buffer = new Float32Array(resX * resY);

    for (let j = 0; j < resY; j++) {
      for (let i = 0; i < resX; i++) {
        const u = (i / resX - 0.5) * 2 * (resX / resY);
        const v = -(j / resY - 0.5) * 2;
        let cx = center.x + u / zoom;
        let cy = center.y + v / zoom;
        let zx = 0, zy = 0;

        if (mode > 0.5) {
          zx = cx; zy = cy;
          cx = julia.x; cy = julia.y;
        }

        let iter = 0;
        while (iter < maxIter && zx * zx + zy * zy < 4) {
          const tmp = zx * zx - zy * zy + cx;
          zy = 2 * zx * zy + cy;
          zx = tmp;
          iter++;
        }

        let smooth = iter;
        if (iter < maxIter) {
          const logZn = Math.log(zx * zx + zy * zy) / 2;
          const nu = Math.log(logZn / Math.log(2)) / Math.log(2);
          smooth = iter + 1 - nu;
        }

        buffer[j * resX + i] = smooth / maxIter;
      }
    }
    return buffer;
  }

  resetFractal(center: [number, number], zoom: number, iter: number) {
    (this.uniforms.u_center.value as THREE.Vector2).set(center[0], center[1]);
    this.uniforms.u_zoom.value = zoom;
    this.uniforms.u_maxIter.value = iter;
    this.uniforms.u_mode.value = 0;
    this.events.onZoom?.(zoom);
  }

  toJulia(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const uvx = ((clientX - rect.left) / rect.width - 0.5) * 2 * (rect.width / rect.height);
    const uvy = -((clientY - rect.top) / rect.height - 0.5) * 2;
    const center = this.uniforms.u_center.value as THREE.Vector2;
    const zoom = this.uniforms.u_zoom.value as number;
    const cx = center.x + uvx / zoom;
    const cy = center.y + uvy / zoom;
    if (this.uniforms.u_mode.value === 0) {
      (this.uniforms.u_julia.value as THREE.Vector2).set(cx, cy);
      this.uniforms.u_mode.value = 1;
      center.set(0, 0);
      this.uniforms.u_zoom.value = 0.55;
    } else {
      this.uniforms.u_mode.value = 0;
      center.set(-0.6, 0);
      this.uniforms.u_zoom.value = 0.6;
    }
    this.events.onStatus?.(this.uniforms.u_mode.value === 1 ? `Julia set c = ${cx.toFixed(4)} + ${cy.toFixed(4)}i` : "Mandelbrot parameter plane");
  }

  // ---------- 3D clouds ----------
  setFlat(flat: boolean) {
    this.flatView = flat;
    if (flat) {
      this.autoRotate = false;
      this.group.position.set(0, 0, 0);
      this.spherical.theta = 0;
      this.spherical.phi = Math.PI / 2; // camera sits on +Z looking down -Z (flat 2D poster)
      this.spherical.radius = 120;
    }
  }

  private clearCloud() {
    if (this.cloud) {
      this.cloud.geometry.dispose();
      (this.cloud.material as THREE.Material).dispose();
      this.group.remove(this.cloud);
      this.cloud = null;
    }
    if (this.curveLine) {
      this.curveLine.geometry.dispose();
      (this.curveLine.material as THREE.Material).dispose();
      this.group.remove(this.curveLine);
      this.curveLine = null;
    }
  }

  private setCloud(positions: Float32Array, colors: Float32Array, size: number) {
    this.clearCloud();
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const m = new THREE.PointsMaterial({
      size,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.cloud = new THREE.Points(g, m);
    this.group.add(this.cloud);
  }

  buildAttractor(opts: {
    dx: string; dy: string; dz: string;
    start: [number, number, number];
    dt: number; scale: number; steps: number; hue: number;
  }) {
    const vars = ["x", "y", "z", "t"];
    const fx = compileExpr(opts.dx, vars);
    const fy = compileExpr(opts.dy, vars);
    const fz = compileExpr(opts.dz, vars);
    const n = opts.steps;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const s: Record<string, number> = { x: opts.start[0], y: opts.start[1], z: opts.start[2], t: 0 };
    const dt = opts.dt;
    let maxR = 1e-6;
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const k1x = fx(s), k1y = fy(s), k1z = fz(s);
      const mid = { x: s.x + k1x * dt * 0.5, y: s.y + k1y * dt * 0.5, z: s.z + k1z * dt * 0.5, t: s.t + dt * 0.5 };
      const k2x = fx(mid), k2y = fy(mid), k2z = fz(mid);
      s.x += k2x * dt; s.y += k2y * dt; s.z += k2z * dt; s.t += dt;
      if (!Number.isFinite(s.x) || !Number.isFinite(s.y) || !Number.isFinite(s.z) || Math.abs(s.x) > 1e6) {
        throw new Error("System diverged — try a smaller time step or different coefficients.");
      }
      const k = i * 3;
      pos[k] = s.x * opts.scale;
      pos[k + 1] = s.y * opts.scale;
      pos[k + 2] = s.z * opts.scale;
      maxR = Math.max(maxR, Math.abs(pos[k]), Math.abs(pos[k + 1]), Math.abs(pos[k + 2]));
      const speed = Math.min(1, Math.sqrt(k2x * k2x + k2y * k2y + k2z * k2z) / 60);
      c.setHSL((opts.hue / 360 + speed * 0.45 + i / n * 0.15) % 1, 0.85, 0.35 + speed * 0.35);
      col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b;
    }
    const target = 42 / maxR;
    for (let i = 0; i < pos.length; i++) pos[i] *= target;
    this.setCloud(pos, col, 0.35);
    this.spherical.radius = 110;
    return { maxR };
  }

  buildNebula(opts: {
    fx: string; fy: string; fz?: string;
    a: number; b: number; c: number; d: number;
    steps: number; hue: number;
  }) {
    const vars = ["x", "y", "z", "a", "b", "c", "d", "i"];
    const fnX = compileExpr(opts.fx, vars);
    const fnY = compileExpr(opts.fy, vars);
    const fnZ = opts.fz ? compileExpr(opts.fz, vars) : null;
    const n = opts.steps;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const s = { x: 0.1, y: 0.1, z: 0.1, a: opts.a, b: opts.b, c: opts.c, d: opts.d, i: 0 };
    let maxR = 1e-6;
    const clr = new THREE.Color();

    // warmup 100 iterations
    for (let i = 0; i < 100; i++) {
      s.i = i;
      const nx = fnX(s);
      const ny = fnY(s);
      s.x = nx; s.y = ny;
    }

    for (let i = 0; i < n; i++) {
      s.i = i;
      const nx = fnX(s);
      const ny = fnY(s);
      const nz = fnZ ? fnZ(s) : Math.sin(nx * 2) * Math.cos(ny * 2) * 1.5;
      s.x = nx; s.y = ny; s.z = nz;
      if (!Number.isFinite(s.x) || !Number.isFinite(s.y) || Math.abs(s.x) > 1e5) {
        throw new Error("Nebula map diverged — try adjusting parameters a, b, c, or d.");
      }
      const k = i * 3;
      pos[k] = s.x;
      pos[k + 1] = s.y;
      pos[k + 2] = s.z;
      maxR = Math.max(maxR, Math.abs(s.x), Math.abs(s.y), Math.abs(s.z));
      const dist = Math.sqrt(s.x * s.x + s.y * s.y + s.z * s.z);
      clr.setHSL((opts.hue / 360 + dist * 0.15 + i / n * 0.2) % 1, 0.9, 0.4 + 0.35 * Math.sin(i * 0.005));
      col[k] = clr.r; col[k + 1] = clr.g; col[k + 2] = clr.b;
    }
    const target = 45 / maxR;
    for (let i = 0; i < pos.length; i++) pos[i] *= target;
    this.setCloud(pos, col, 0.28);
    this.spherical.radius = 100;
    return { count: n };
  }

  buildDensity(opts: {
    fx: string; fy: string;
    a: number; b: number; c: number; d: number;
    steps: number; hue: number;
  }) {
    const vars = ["x", "y", "z", "a", "b", "c", "d", "i"];
    const fx = compileExpr(opts.fx, vars);
    const fy = compileExpr(opts.fy, vars);
    const n = opts.steps;
    const raw = new Float64Array(n * 2);
    const s: Record<string, number> = { x: 0.05, y: 0.05, z: 0, a: opts.a, b: opts.b, c: opts.c, d: opts.d, i: 0 };
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;

    // warmup 300 iterations to settle onto the attractor
    for (let i = 0; i < 300; i++) {
      s.i = i;
      const nx = fx(s);
      const ny = fy(s);
      s.x = nx; s.y = ny;
      if (!Number.isFinite(s.x) || !Number.isFinite(s.y) || Math.abs(s.x) > 1e5) {
        throw new Error("Density map diverged — try adjusting a, b, c, or d.");
      }
    }

    for (let i = 0; i < n; i++) {
      s.i = i;
      const nx = fx(s);
      const ny = fy(s);
      s.x = nx; s.y = ny;
      if (!Number.isFinite(s.x) || !Number.isFinite(s.y) || Math.abs(s.x) > 1e5) {
        throw new Error("Density map diverged — try adjusting a, b, c, or d.");
      }
      raw[i * 2] = nx; raw[i * 2 + 1] = ny;
      if (nx < minX) minX = nx; if (nx > maxX) maxX = nx;
      if (ny < minY) minY = ny; if (ny > maxY) maxY = ny;
    }

    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const span = Math.max(maxX - minX, maxY - minY, 1e-6);
    const scale = 46 / span;

    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const k = i * 3;
      pos[k] = (raw[i * 2] - cx) * scale;
      pos[k + 1] = (raw[i * 2 + 1] - cy) * scale;
      pos[k + 2] = 0;
      c.setHSL((opts.hue / 360 + (i / n) * 0.6) % 1, 0.9, 0.38 + 0.32 * Math.abs(Math.sin(i * 0.004)));
      col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b;
    }
    this.setCloud(pos, col, 0.13);
    this.setFlat(true);
    return { count: n };
  }

  buildCurve(opts: {
    fx: string; fy: string; fz: string;
    a: number; b: number;
    segments: number; hue: number; flat: boolean;
  }) {
    const vars = ["t", "i", "a", "b", "c", "d"];
    const fx = compileExpr(opts.fx, vars);
    const fy = compileExpr(opts.fy, vars);
    const fz = compileExpr(opts.fz, vars);
    const n = opts.segments;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const s: Record<string, number> = { t: 0, i: 0, a: opts.a, b: opts.b, c: opts.a * 0 + 1, d: 0 };
    const c = new THREE.Color();
    let maxR = 1e-6;
    for (let i = 0; i < n; i++) {
      s.t = i / (n - 1);
      s.i = i;
      const x = fx(s), y = fy(s), z = fz(s);
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
        throw new Error("Curve diverged — try adjusting a or b.");
      }
      const k = i * 3;
      pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
      maxR = Math.max(maxR, Math.abs(x), Math.abs(y), Math.abs(z));
      c.setHSL((opts.hue / 360 + (i / n) * 0.85) % 1, 0.92, 0.45 + 0.3 * Math.abs(Math.sin(i * 0.02)));
      col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b;
    }
    const target = 46 / maxR;
    for (let i = 0; i < pos.length; i++) pos[i] *= target;

    this.clearCloud();
    // A luminous thread: additive dots (glowing fiber) + a thin line stroke
    const gPts = new THREE.BufferGeometry();
    gPts.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    gPts.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const ptsMat = new THREE.PointsMaterial({
      size: opts.flat ? 0.55 : 0.28,
      vertexColors: true, transparent: true,
      opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
    });
    this.cloud = new THREE.Points(gPts, ptsMat);
    this.group.add(this.cloud);

    const gLine = new THREE.BufferGeometry();
    gLine.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3));
    gLine.setAttribute("color", new THREE.BufferAttribute(new Float32Array(col), 3));
    const lineMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.45 });
    this.curveLine = new THREE.Line(gLine, lineMat);
    this.group.add(this.curveLine);

    this.setFlat(opts.flat);
    this.spherical.radius = opts.flat ? 120 : 150;
    return { count: n };
  }

  buildCymatics(opts: {
    fx: string; fy: string; fz: string;
    points: number; p: number; hue: number;
  }) {
    const vars = ["u", "v", "p", "t", "i"];
    const fnX = compileExpr(opts.fx, vars);
    const fnY = compileExpr(opts.fy, vars);
    const fnZ = compileExpr(opts.fz, vars);
    const n = opts.points;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const clr = new THREE.Color();
    let maxR = 1e-6;
    const grid = Math.floor(Math.sqrt(n));

    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / grid);
      const colIdx = i % grid;
      const u = (colIdx / grid) * 2 - 1;
      const v = (row / grid) * 2 - 1;
      const s = { u, v, p: opts.p, t: 0, i };
      const x = fnX(s);
      const y = fnY(s);
      const z = fnZ(s);
      const k = i * 3;
      pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
      maxR = Math.max(maxR, Math.abs(x), Math.abs(y), Math.abs(z));
      const elevation = Math.abs(y);
      clr.setHSL((opts.hue / 360 + elevation * 0.04 + (i / n) * 0.15) % 1, 0.85, 0.4 + Math.min(0.4, elevation * 0.05));
      col[k] = clr.r; col[k + 1] = clr.g; col[k + 2] = clr.b;
    }
    const target = 45 / maxR;
    for (let i = 0; i < pos.length; i++) pos[i] *= target;
    this.setCloud(pos, col, 0.35);
    this.spherical.radius = 110;
    return { count: n };
  }

  buildField(opts: { r: string; theta: string; count: number; primesOnly: boolean; p: number; hue: number; wave: string }) {
    const vars = ["n", "p", "i"];
    const fr = compileExpr(opts.r, vars);
    const ft = compileExpr(opts.theta, vars);
    const fw = compileExpr(opts.wave || "0", vars);
    const nums = opts.primesOnly ? sieve(opts.count) : Array.from({ length: opts.count }, (_, i) => i + 1);
    const n = nums.length;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const c = new THREE.Color();
    let maxR = 1e-6;
    for (let i = 0; i < n; i++) {
      const s = { n: nums[i], p: opts.p, i };
      const r = fr(s);
      const th = ft(s);
      const k = i * 3;
      pos[k] = Math.cos(th) * r;
      pos[k + 1] = fw(s);
      pos[k + 2] = Math.sin(th) * r;
      maxR = Math.max(maxR, Math.abs(pos[k]), Math.abs(pos[k + 2]), Math.abs(pos[k + 1]));
      c.setHSL((opts.hue / 360 + (i / n) * 0.5) % 1, 0.8, 0.45 + 0.3 * (i / n));
      col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b;
    }
    const target = 45 / maxR;
    for (let i = 0; i < pos.length; i++) pos[i] *= target;
    this.setCloud(pos, col, 0.45);
    this.spherical.radius = 120;
    return { count: n };
  }

  // ---------- interaction ----------
  private pointers = new Map<number, { x: number; y: number }>();
  private bindPointer() {
    const el = this.renderer.domElement;
    el.style.touchAction = "none";
    el.addEventListener("pointerdown", (e) => {
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.dragging = true;
      this.lastPos = { x: e.clientX, y: e.clientY };
      try { el.setPointerCapture(e.pointerId); } catch { /* noop */ }
    });
    const lift = (e: PointerEvent) => {
      this.pointers.delete(e.pointerId);
      this.dragging = this.pointers.size > 0;
      try { el.releasePointerCapture(e.pointerId); } catch { /* noop */ }
    };
    el.addEventListener("pointerup", lift);
    el.addEventListener("pointercancel", lift);
    el.addEventListener("pointermove", (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      const prev = this.pointers.get(e.pointerId)!;
      const cur = { x: e.clientX, y: e.clientY };
      if (this.pointers.size === 2) {
        const other = [...this.pointers.entries()].find(([id]) => id !== e.pointerId);
        if (other) {
          const [oid, o] = other;
          const d0 = Math.hypot(prev.x - o.x, prev.y - o.y);
          const d1 = Math.hypot(cur.x - o.x, cur.y - o.y);
          if (d0 > 4 && d1 > 0) {
            const f = d1 / d0;
            if (this.mode === "fractal") {
              this.uniforms.u_zoom.value = Math.max(0.05, Math.min(1e7, (this.uniforms.u_zoom.value as number) * f));
              this.events.onZoom?.(this.uniforms.u_zoom.value as number);
              this.events.onTone?.(Math.log2(this.uniforms.u_zoom.value as number) * 2 + 8);
            } else {
              this.spherical.radius = Math.max(15, Math.min(600, this.spherical.radius / f));
              this.events.onTone?.(this.spherical.radius * 0.1);
            }
            void oid;
          }
        }
        this.pointers.set(e.pointerId, cur);
        return;
      }
      if (!this.dragging) return;
      const dx = e.clientX - this.lastPos.x;
      const dy = e.clientY - this.lastPos.y;
      this.lastPos = { x: e.clientX, y: e.clientY };
      if (this.mode === "fractal") {
        const rect = el.getBoundingClientRect();
        const zoom = this.uniforms.u_zoom.value as number;
        const center = this.uniforms.u_center.value as THREE.Vector2;
        center.x -= (dx / rect.height) * 2 / zoom;
        center.y += (dy / rect.height) * 2 / zoom;
        this.events.onTone?.(Math.abs(center.x) * 12 + Math.abs(center.y) * 9);
      } else if (this.flatView) {
        // flat poster: keep rotation disabled; translate the scene instead for panning
        const scale = Math.max(1, this.spherical.radius / 90);
        this.group.position.x += (dx / this.renderer.domElement.clientHeight) * 40 * scale;
        this.group.position.y -= (dy / this.renderer.domElement.clientHeight) * 40 * scale;
        this.events.onTone?.(Math.abs(this.group.position.x) * 3 + Math.abs(this.group.position.y) * 3);
      } else {
        this.spherical.theta -= dx * 0.005;
        this.spherical.phi = Math.max(0.05, Math.min(Math.PI - 0.05, this.spherical.phi - dy * 0.005));
        this.events.onTone?.(this.spherical.theta * 4 + this.spherical.phi * 3);
      }
    });
    el.addEventListener("wheel", (e) => {
      e.preventDefault();
      const f = Math.exp(-e.deltaY * 0.0015);
      if (this.mode === "fractal") {
        this.uniforms.u_zoom.value = Math.max(0.05, Math.min(1e7, (this.uniforms.u_zoom.value as number) * f));
        this.events.onZoom?.(this.uniforms.u_zoom.value as number);
        this.events.onTone?.(Math.log2(this.uniforms.u_zoom.value as number) * 2 + 8);
      } else {
        this.spherical.radius = Math.max(15, Math.min(600, this.spherical.radius / f));
        this.events.onTone?.(this.spherical.radius * 0.1);
      }
    }, { passive: false });
    el.addEventListener("dblclick", (e) => {
      if (this.mode === "fractal") this.toJulia(e.clientX, e.clientY);
    });
  }

  // ---------- capture ----------
  snapshot(): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL("image/png");
  }

  isRecording() { return !!this.recorder && this.recorder.state === "recording"; }

  startRecording(audioTracks: MediaStreamTrack[] = []): boolean {
    if (this.isRecording()) return false;
    const canvas = this.renderer.domElement as HTMLCanvasElement & { captureStream?: (fps: number) => MediaStream };
    if (!canvas.captureStream) return false;
    const stream = canvas.captureStream(30);
    audioTracks.forEach((t) => stream.addTrack(t));
    const types = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm;codecs=vp9",
      "video/webm",
      "video/mp4",
    ];
    const mimeType = types.find((t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t));
    try {
      this.recorder = mimeType ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8_000_000 }) : new MediaRecorder(stream);
    } catch {
      return false;
    }
    this.chunks = [];
    this.recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) this.chunks.push(e.data); };
    this.recorder.start(250);
    return true;
  }

  stopRecording(): Promise<Blob | null> {
    return new Promise((resolve) => {
      const rec = this.recorder;
      if (!rec || rec.state === "inactive") return resolve(null);
      rec.onstop = () => {
        const type = rec.mimeType || "video/webm";
        const blob = new Blob(this.chunks, { type });
        this.chunks = [];
        this.recorder = null;
        resolve(blob.size > 0 ? blob : null);
      };
      rec.requestData();
      rec.stop();
    });
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = this.clock.getDelta();
    this.uniforms.u_time.value += dt;
    if (this.mode !== "fractal") {
      if (this.autoRotate && !this.dragging && !this.flatView) this.spherical.theta += dt * this.rotSpeed * 0.3;
      const { theta, phi, radius } = this.spherical;
      this.camera.position.set(
        radius * Math.sin(phi) * Math.sin(theta),
        radius * Math.cos(phi),
        radius * Math.sin(phi) * Math.cos(theta)
      );
      this.camera.lookAt(0, 0, 0);
    }
    this.renderer.render(this.scene, this.camera);
  };
}
