import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Engine, type Mode } from "./engine/Engine";
import { Synth } from "./engine/audio";
import { buildFragment, validateFragment } from "./engine/shader";
import { ATTRACTORS, CURVES, CYMATICS, DENSITY_PRESETS, FRACTALS, NEBULAE, NUMBER_FIELDS } from "./lib/presets";
import { Btn } from "./components/ui";
import {
  AttractorPanel,
  CapturePanel,
  CurvePanel,
  CymaticsPanel,
  DensityPanel,
  FieldPanel,
  FractalPanel,
  NebulaPanel,
  SessionPanel,
  SoundPanel,
  type Shot,
} from "./components/panels";

const MODES: [Mode, string, string][] = [
  ["fractal", "Fractal", "❋"],
  ["attractor", "Attractor", "∞"],
  ["nebula", "Cosmic Nebula", "✨"],
  ["density", "Density", "✴"],
  ["cymatics", "Cymatics", "🫧"],
  ["curve", "Curve", "∿"],
  ["field", "Fields", "#"],
];

// Each mathematical realm owns a signature colour that lights up the whole UI
const MODE_ACCENT: Record<Mode, string> = {
  fractal: "#22d3ee",
  attractor: "#e879f9",
  nebula: "#a78bfa",
  density: "#2dd4bf",
  cymatics: "#fbbf24",
  curve: "#fb7185",
  field: "#a3e635",
};

const hexA = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

function ModePill({ m, label, icon, active, accent, compact, onClick }: {
  m: Mode; label: string; icon: string; active: boolean; accent: string;
  compact?: boolean; onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-pressed={active}
      className={`flex shrink-0 items-center gap-1.5 rounded-xl border font-medium transition-all duration-200 active:scale-90 ${
        compact ? "px-3 py-2 text-[12px]" : "px-2.5 py-1.5 text-[11px]"
      } ${active ? "text-white" : "border-white/10 bg-white/[0.05] text-white/55 hover:bg-white/10 hover:text-white/90"}`}
      style={active
        ? { borderColor: hexA(accent, 0.75), background: hexA(accent, 0.16), boxShadow: `0 0 20px ${hexA(accent, 0.35)}, inset 0 0 12px ${hexA(accent, 0.12)}` }
        : undefined}
      key={m}
    >
      <span className={active ? "" : "opacity-80"} style={active ? { color: accent, textShadow: `0 0 10px ${hexA(accent, 0.8)}` } : undefined}>{icon}</span>
      <span className="tracking-wide">{label}</span>
    </button>
  );
}

export default function App() {
  const hostRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const synthRef = useRef<Synth>(new Synth());

  const [mode, setMode] = useState<Mode>("fractal");
  const [status, setStatus] = useState("Mandelbrot parameter plane");
  const [zoom, setZoom] = useState(0.6);
  const [muted, setMuted] = useState(false);
  const [scale, setScale] = useState("pentatonic");
  const [shots, setShots] = useState<Shot[]>([]);
  const [recording, setRecording] = useState(false);
  const [recTime, setRecTime] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [diceRoll, setDiceRoll] = useState(0);

  // Auto-Composing Jam Mode — the instrument writes its own generative piece
  const [jamMode, setJamMode] = useState(false);

  // Granular fractal synthesis
  const [granularEnabled, setGranularEnabled] = useState(false);

  // URL State Sharing — encode/decode current state into the URL hash
  const [shareUrl, setShareUrl] = useState("");

  const accent = MODE_ACCENT[mode];

  // mobile console
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetTab, setSheetTab] = useState<"math" | "capture" | "sound" | "more">("math");

  // fractal state
  const [fPreset, setFPreset] = useState("mandelbrot");
  const [formula, setFormula] = useState(FRACTALS[0].formula);
  const [iter, setIter] = useState(300);
  const [trap, setTrap] = useState(0);
  const [palette, setPalette] = useState(0);
  const [glow, setGlow] = useState(0.25);
  const [pParam, setPParam] = useState(0.3);
  const [shaderErr, setShaderErr] = useState<string | null>(null);

  // attractor state
  const [aPreset, setAPreset] = useState("lorenz");
  const [dx, setDx] = useState(ATTRACTORS[0].dx);
  const [dy, setDy] = useState(ATTRACTORS[0].dy);
  const [dz, setDz] = useState(ATTRACTORS[0].dz);
  const [dt, setDt] = useState(ATTRACTORS[0].dt);
  const [steps, setSteps] = useState(120000);
  const [hue, setHue] = useState(190);
  const [seed, setSeed] = useState<[number, number, number]>([0.1, 0, 0]);
  const [aErr, setAErr] = useState<string | null>(null);

  // cosmic nebula state
  const [nebPreset, setNebPreset] = useState("clifford");
  const [nebFx, setNebFx] = useState(NEBULAE[0].fx);
  const [nebFy, setNebFy] = useState(NEBULAE[0].fy);
  const [nebFz, setNebFz] = useState(NEBULAE[0].fz || "sin(a*x + b*y)*1.5");
  const [nebA, setNebA] = useState(NEBULAE[0].a);
  const [nebB, setNebB] = useState(NEBULAE[0].b);
  const [nebC, setNebC] = useState(NEBULAE[0].c);
  const [nebD, setNebD] = useState(NEBULAE[0].d);
  const [nebSteps, setNebSteps] = useState(180000);
  const [nebHue, setNebHue] = useState(270);
  const [nebErr, setNebErr] = useState<string | null>(null);

  // density (2D strange-attractor field) state
  const [denPreset, setDenPreset] = useState("clifford");
  const [denFx, setDenFx] = useState(DENSITY_PRESETS[0].fx);
  const [denFy, setDenFy] = useState(DENSITY_PRESETS[0].fy);
  const [denA, setDenA] = useState(DENSITY_PRESETS[0].a);
  const [denB, setDenB] = useState(DENSITY_PRESETS[0].b);
  const [denC, setDenC] = useState(DENSITY_PRESETS[0].c);
  const [denD, setDenD] = useState(DENSITY_PRESETS[0].d);
  const [denSteps, setDenSteps] = useState(320000);
  const [denHue, setDenHue] = useState(200);
  const [denErr, setDenErr] = useState<string | null>(null);

  // curve (parametric line art) state
  const [curvePreset, setCurvePreset] = useState("rose");
  const [curveFx, setCurveFx] = useState(CURVES[0].fx);
  const [curveFy, setCurveFy] = useState(CURVES[0].fy);
  const [curveFz, setCurveFz] = useState(CURVES[0].fz);
  const [curveA, setCurveA] = useState(CURVES[0].a);
  const [curveB, setCurveB] = useState(CURVES[0].b);
  const [curveHue, setCurveHue] = useState(310);
  const [curveFlat, setCurveFlat] = useState(CURVES[0].flat);
  const [curveErr, setCurveErr] = useState<string | null>(null);

  // cymatics state
  const [cymPreset, setCymPreset] = useState("chladnisquare");
  const [cymFx, setCymFx] = useState(CYMATICS[0].fx);
  const [cymFy, setCymFy] = useState(CYMATICS[0].fy);
  const [cymFz, setCymFz] = useState(CYMATICS[0].fz);
  const [cymPoints, setCymPoints] = useState(80000);
  const [cymP, setCymP] = useState(0.8);
  const [cymHue, setCymHue] = useState(160);
  const [cymErr, setCymErr] = useState<string | null>(null);

  // number-field state
  const [nPreset, setNPreset] = useState("primespiral");
  const [rExpr, setRExpr] = useState(NUMBER_FIELDS[0].expr);
  const [tExpr, setTExpr] = useState(NUMBER_FIELDS[0].angle);
  const [wExpr, setWExpr] = useState("sin(n*0.01)*20");
  const [count, setCount] = useState(30000);
  const [primesOnly, setPrimesOnly] = useState(true);
  const [nP, setNP] = useState(0.5);
  const [nHue, setNHue] = useState(200);
  const [nErr, setNErr] = useState<string | null>(null);

  const flash = useCallback((m: string) => {
    setToast(m);
    window.setTimeout(() => setToast((t) => (t === m ? null : t)), 2800);
  }, []);

  // ---- engine bootstrap ----
  useEffect(() => {
    if (!hostRef.current || engineRef.current) return;
    const eng = new Engine(hostRef.current, {
      onStatus: setStatus,
      onZoom: setZoom,
      onTone: (v) => synthRef.current.play(v),
    });
    engineRef.current = eng;
    eng.setMode("fractal");
    eng.resetFractal(FRACTALS[0].center, FRACTALS[0].zoom, FRACTALS[0].iter);
    const unlock = () => synthRef.current.init();
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => { eng.dispose(); engineRef.current = null; };
  }, []);

  useEffect(() => { engineRef.current?.setMode(mode); }, [mode]);
  useEffect(() => { synthRef.current.setMuted(muted); }, [muted]);
  useEffect(() => { synthRef.current.scale = scale; }, [scale]);

  // ---- fractal uniforms ----
  useEffect(() => {
    const u = engineRef.current?.uniforms;
    if (!u) return;
    u.u_maxIter.value = iter;
    u.u_trapType.value = trap;
    u.u_paletteId.value = palette;
    u.u_glow.value = glow;
    u.u_p.value = pParam;

    // Recompute granular buffer when fractal parameters change
    if (granularEnabled && engineRef.current) {
      const buffer = engineRef.current.computeFractalBuffer(64, 64);
      synthRef.current.setGranularBuffer(buffer);
    }
  }, [iter, trap, palette, glow, pParam, zoom, granularEnabled]);

  // ---- Auto-Composing Jam Mode ----
  // When enabled, the instrument plays itself: LFO-modulates parameters,
  // triggers random notes, and occasionally switches presets.
  useEffect(() => {
    if (jamMode) {
      // Play a note every 400-800ms
      const noteTimer = setInterval(() => {
        const degree = Math.floor(Math.random() * 12);
        synthRef.current.playNote(degree, 0.8 + Math.random() * 0.4, Math.random() > 0.5 ? "sine" : "triangle");
      }, 400 + Math.random() * 400);

      // Modulate parameters every 2-3 seconds
      const modTimer = setInterval(() => {
        if (mode === "fractal") {
          // Slowly rotate Julia c point
          const angle = Math.random() * Math.PI * 2;
          const r = 0.5 + Math.random() * 0.5;
          const cx = r * Math.cos(angle);
          const cy = r * Math.sin(angle);
          (engineRef.current!.uniforms.u_julia.value as any).set(cx, cy);
          synthRef.current.play(Math.random() * 20);
        } else if (mode === "attractor") {
          // Randomize seed
          setSeed([Math.random() * 4 - 2, Math.random() * 4 - 2, Math.random() * 4 - 2]);
        }
      }, 2000 + Math.random() * 1000);

      // Switch preset every 20-40 seconds
      const presetTimer = setInterval(() => {
        randomize();
      }, 20000 + Math.random() * 20000);

      return () => {
        clearInterval(noteTimer);
        clearInterval(modTimer);
        clearInterval(presetTimer);
      };
    }
  }, [jamMode, mode]);

  // ---- URL State Sharing ----
  // Encode current state into URL hash for sharing
  const encodeStateToUrl = useCallback(() => {
    const state = {
      mode,
      fractal: { id: fPreset, center: null, zoom, iter, trap, palette, glow, pParam },
      attractor: { id: aPreset, seed, dt, steps, hue },
      nebula: { id: nebPreset, a: nebA, b: nebB, c: nebC, d: nebD, steps: nebSteps, hue: nebHue },
      density: { id: denPreset, a: denA, b: denB, c: denC, d: denD, steps: denSteps, hue: denHue },
      cymatics: { id: cymPreset, p: cymP, points: cymPoints, hue: cymHue },
      curve: { id: curvePreset, a: curveA, b: curveB, hue: curveHue, flat: curveFlat },
      field: { id: nPreset, count, primesOnly, p: nP, hue: nHue },
    };
    const encoded = btoa(JSON.stringify(state));
    const url = `${window.location.origin}${window.location.pathname}#${encoded}`;
    setShareUrl(url);
    navigator.clipboard.writeText(url).then(() => flash("URL copied to clipboard"));
  }, [mode, fPreset, zoom, iter, trap, palette, glow, pParam, aPreset, seed, dt, steps, hue, nebPreset, nebA, nebB, nebC, nebD, nebSteps, nebHue, denPreset, denA, denB, denC, denD, denSteps, denHue, cymPreset, cymP, cymPoints, cymHue, curvePreset, curveA, curveB, curveHue, curveFlat, nPreset, count, primesOnly, nP, nHue, flash]);

  // Decode URL hash on mount
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (!hash) return;
    try {
      const state = JSON.parse(atob(hash));
      if (state.mode) setMode(state.mode);
      // Restore fractal state
      if (state.fractal) {
        setFPreset(state.fractal.id);
        if (state.fractal.zoom) setZoom(state.fractal.zoom);
        if (state.fractal.iter) setIter(state.fractal.iter);
        if (state.fractal.trap !== undefined) setTrap(state.fractal.trap);
        if (state.fractal.palette !== undefined) setPalette(state.fractal.palette);
        if (state.fractal.glow !== undefined) setGlow(state.fractal.glow);
        if (state.fractal.pParam !== undefined) setPParam(state.fractal.pParam);
      }
      flash("Restored shared state");
    } catch {
      // Invalid hash, ignore
    }
  }, []);

  const applyFormula = useCallback((f: string, spider: boolean) => {
    const err = validateFragment(buildFragment(f, spider));
    setShaderErr(err);
    if (!err) engineRef.current?.setFormula(f, spider);
    return !err;
  }, []);

  useEffect(() => { applyFormula(formula, fPreset === "spider"); /* eslint-disable-next-line */ }, []);

  // ---------- Keyboard instrument bindings ----------
  // White keys A S D F G H J K L → notes of current scale + Julia c around the cardioid
  // Number row 1-9 → morph parameters (iterations / dt / density / etc)
  // Space / Arrows / +/- / Z / R / M / / for transport
  useEffect(() => {
    const WHITE_KEYS = ["a", "s", "d", "f", "g", "h", "j", "k", "l"];

    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();

      // Don't capture when typing in inputs (equation editors, custom formula fields)
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;

      // Playable notes: A S D F G H J K L → 9 degrees of current scale
      if (WHITE_KEYS.includes(k)) {
        const degree = WHITE_KEYS.indexOf(k);
        const theta = (degree / WHITE_KEYS.length) * Math.PI * 2;
        synthRef.current.playNote(degree, 0.65, "sine");
        // Morph the active system with a note-shaped gesture
        if (mode === "fractal") {
          const r = 0.78;
          const cx = r * Math.cos(theta);
          const cy = r * Math.sin(theta);
          (engineRef.current!.uniforms.u_julia.value as any).set(cx, cy);
          engineRef.current!.uniforms.u_mode.value = 1;
          (engineRef.current!.uniforms.u_center.value as any).set(0, 0);
          engineRef.current!.uniforms.u_zoom.value = 0.55;
          setStatus(`Julia set  c = ${cx.toFixed(3)} ${cy >= 0 ? "+" : "−"} ${Math.abs(cy).toFixed(3)}i  ·  key ${k.toUpperCase()}`);
          synthRef.current.play(degree * 4);
        } else if (mode === "attractor") {
          const newSeed: [number, number, number] = [Math.cos(theta) * 2, Math.sin(theta) * 2, Math.sin(theta * 2)];
          setSeed(newSeed);
          buildAttractor({ seed: newSeed });
        } else if (mode === "nebula") {
          const a = 0.5 + degree * 0.3;
          const b = 1.5 - degree * 0.1;
          setNebA(a); setNebB(b);
          buildNebula({ a, b });
        } else if (mode === "density") {
          const a = 0.5 + degree * 0.3;
          const b = 1.5 - degree * 0.1;
          setDenA(a); setDenB(b);
          buildDensity({ a, b });
        } else if (mode === "cymatics") {
          setCymP(0.2 + degree * 0.3);
          buildCymatics({ p: 0.2 + degree * 0.3 });
        } else if (mode === "curve") {
          setCurveA(1 + degree * 0.8);
          buildCurve({ a: 1 + degree * 0.8 });
        }
      }

      // Number row 1–9 → quick parameter morph
      if (k >= "1" && k <= "9") {
        const n = parseInt(k);
        synthRef.current.playNote(n * 2, 0.4, "triangle");
        if (mode === "fractal") {
          const iters = [120, 200, 300, 500, 700, 900, 1100, 1300, 1500][n - 1];
          setIter(iters);
          flash(`Iterations → ${iters}`);
        } else if (mode === "attractor") {
          const dt = [0.001, 0.002, 0.004, 0.006, 0.008, 0.01, 0.015, 0.02, 0.025][n - 1];
          setDt(dt);
          buildAttractor({ dt });
          flash(`dt → ${dt.toFixed(3)}`);
        } else if (mode === "density") {
          const steps = [100000, 200000, 300000, 400000, 500000, 600000, 700000, 750000, 800000][n - 1];
          setDenSteps(steps);
          buildDensity({ steps });
          flash(`Density → ${(steps / 1000) | 0}k pts`);
        } else if (mode === "nebula") {
          const steps = [60000, 100000, 150000, 200000, 250000, 300000, 350000, 400000, 500000][n - 1];
          setNebSteps(steps);
          buildNebula({ steps });
          flash(`Nebula → ${(steps / 1000) | 0}k pts`);
        } else if (mode === "cymatics") {
          const steps = [20000, 40000, 60000, 80000, 100000, 130000, 160000, 200000, 250000][n - 1];
          setCymPoints(steps);
          buildCymatics({ points: steps });
          flash(`Cymatics → ${(steps / 1000) | 0}k pts`);
        }
      }

      // Transport
      if (k === " ") { e.preventDefault(); randomize(); }
      if (k === "z") { e.preventDefault(); snapshot(); }
      if (k === "r") { e.preventDefault(); toggleRecord(); }
      if (k === "m") { setMuted(!muted); synthRef.current.playNote(muted ? 0 : 7, 0.3, "triangle"); }
      if (k === "/") { e.preventDefault(); setShowHelp(true); }
      if (k === "escape") { if (sheetOpen) setSheetOpen(false); if (showHelp) setShowHelp(false); }

      // Pan / zoom (fractal) or orbit / dolly (3D modes)
      if (["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
        e.preventDefault();
        if (mode === "fractal") {
          const center = engineRef.current!.uniforms.u_center.value as any;
          const zoom = engineRef.current!.uniforms.u_zoom.value as number;
          const step = 0.15 / zoom;
          if (k === "arrowleft")  center.x -= step;
          if (k === "arrowright") center.x += step;
          if (k === "arrowup")    center.y += step;
          if (k === "arrowdown")  center.y -= step;
          synthRef.current.playNote(4, 0.3, "triangle");
        } else {
          const dtheta = k === "arrowleft" ? -0.1 : k === "arrowright" ? 0.1 : 0;
          const dphi = k === "arrowup" ? -0.1 : k === "arrowdown" ? 0.1 : 0;
          // Nudge via dispatch of synthetic pointer-like event is tricky; skip for now
          void dtheta; void dphi;
        }
      }
      if (k === "=" || k === "+") {
        if (mode === "fractal") {
          const z = Math.min(1e7, (engineRef.current!.uniforms.u_zoom.value as number) * 1.4);
          engineRef.current!.uniforms.u_zoom.value = z;
          setZoom(z);
          synthRef.current.playNote(7, 0.3, "triangle");
        }
      }
      if (k === "-" || k === "_") {
        if (mode === "fractal") {
          const z = Math.max(0.05, (engineRef.current!.uniforms.u_zoom.value as number) / 1.4);
          engineRef.current!.uniforms.u_zoom.value = z;
          setZoom(z);
          synthRef.current.playNote(2, 0.3, "triangle");
        }
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    mode, muted, sheetOpen, showHelp,
    // All state the keyboard handler reads — keeps closures fresh across slider/field changes.
    fPreset, formula, iter, trap, palette, glow, pParam,
    aPreset, dx, dy, dz, dt, steps, hue, seed,
    nebPreset, nebFx, nebFy, nebFz, nebA, nebB, nebC, nebD, nebSteps, nebHue,
    denPreset, denFx, denFy, denA, denB, denC, denD, denSteps, denHue,
    cymPreset, cymFx, cymFy, cymFz, cymPoints, cymP, cymHue,
    curvePreset, curveFx, curveFy, curveFz, curveA, curveB, curveHue, curveFlat,
    nPreset, rExpr, tExpr, wExpr, count, primesOnly, nP, nHue,
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  ]);

  const pickFractal = (id: string) => {
    const p = FRACTALS.find((f) => f.id === id)!;
    setFPreset(id);
    setFormula(p.formula);
    setIter(p.iter);
    applyFormula(p.formula, id === "spider");
    engineRef.current?.resetFractal(p.center, p.zoom, p.iter);
    const provenance = p.discoveredBy && p.year ? ` — ${p.discoveredBy}, ${p.year}` : "";
    setStatus(p.math + provenance);
    if (p.story) flash(`${p.name}: ${p.story.slice(0, 80)}…`);
    synthRef.current.play(id.length * 3);
  };

  // ---- attractor build ----
  const buildAttractor = useCallback((over?: Partial<{ dx: string; dy: string; dz: string; dt: number; steps: number; hue: number; seed: [number, number, number] }>) => {
    const eng = engineRef.current;
    if (!eng) return;
    try {
      eng.buildAttractor({
        dx: over?.dx ?? dx,
        dy: over?.dy ?? dy,
        dz: over?.dz ?? dz,
        start: over?.seed ?? seed,
        dt: over?.dt ?? dt,
        scale: 1,
        steps: over?.steps ?? steps,
        hue: over?.hue ?? hue,
      });
      setAErr(null);
    } catch (e) {
      setAErr((e as Error).message);
    }
  }, [dx, dy, dz, dt, steps, hue, seed]);

  const pickAttractor = (id: string) => {
    const p = ATTRACTORS.find((a) => a.id === id)!;
    setAPreset(id);
    setDx(p.dx); setDy(p.dy); setDz(p.dz); setDt(p.dt); setSeed(p.start);
    const provenance = p.discoveredBy && p.year ? ` — ${p.discoveredBy}, ${p.year}` : "";
    setStatus(`${p.name} — ${p.note}${provenance}`);
    if (p.story) flash(`${p.name}: ${p.story.slice(0, 80)}…`);
    buildAttractor({ dx: p.dx, dy: p.dy, dz: p.dz, dt: p.dt, seed: p.start });
    synthRef.current.play(id.length * 2);
  };

  // ---- cosmic nebula build ----
  const buildNebula = useCallback((over?: Partial<{ fx: string; fy: string; fz: string; a: number; b: number; c: number; d: number; steps: number; hue: number }>) => {
    const eng = engineRef.current;
    if (!eng) return;
    try {
      eng.buildNebula({
        fx: over?.fx ?? nebFx,
        fy: over?.fy ?? nebFy,
        fz: over?.fz ?? nebFz,
        a: over?.a ?? nebA,
        b: over?.b ?? nebB,
        c: over?.c ?? nebC,
        d: over?.d ?? nebD,
        steps: over?.steps ?? nebSteps,
        hue: over?.hue ?? nebHue,
      });
      setNebErr(null);
    } catch (e) {
      setNebErr((e as Error).message);
    }
  }, [nebFx, nebFy, nebFz, nebA, nebB, nebC, nebD, nebSteps, nebHue]);

  const pickNebula = (id: string) => {
    const p = NEBULAE.find((n) => n.id === id)!;
    setNebPreset(id);
    setNebFx(p.fx); setNebFy(p.fy); setNebFz(p.fz || "sin(a*x + b*y)*1.5");
    setNebA(p.a); setNebB(p.b); setNebC(p.c); setNebD(p.d);
    setStatus(`${p.name} — ${p.note}`);
    buildNebula({ fx: p.fx, fy: p.fy, fz: p.fz || "sin(a*x + b*y)*1.5", a: p.a, b: p.b, c: p.c, d: p.d });
    synthRef.current.play(id.length * 3);
  };

  // ---- density (2D strange-attractor field) build ----
  const buildDensity = useCallback((over?: Partial<{ fx: string; fy: string; a: number; b: number; c: number; d: number; steps: number; hue: number }>) => {
    const eng = engineRef.current;
    if (!eng) return;
    try {
      eng.buildDensity({
        fx: over?.fx ?? denFx,
        fy: over?.fy ?? denFy,
        a: over?.a ?? denA,
        b: over?.b ?? denB,
        c: over?.c ?? denC,
        d: over?.d ?? denD,
        steps: over?.steps ?? denSteps,
        hue: over?.hue ?? denHue,
      });
      setDenErr(null);
    } catch (e) {
      setDenErr((e as Error).message);
    }
  }, [denFx, denFy, denA, denB, denC, denD, denSteps, denHue]);

  const pickDensity = (id: string) => {
    const p = DENSITY_PRESETS.find((n) => n.id === id)!;
    setDenPreset(id);
    setDenFx(p.fx); setDenFy(p.fy);
    setDenA(p.a); setDenB(p.b); setDenC(p.c); setDenD(p.d);
    setStatus(`Density: ${p.name} — ${p.note}`);
    buildDensity({ fx: p.fx, fy: p.fy, a: p.a, b: p.b, c: p.c, d: p.d });
    synthRef.current.play(id.length * 3);
  };

  // live-morph handlers so the a/b/c/d sliders reshape the field continuously
  const densityHandlers = {
    onFx: (v: string) => { setDenFx(v); buildDensity({ fx: v }); },
    onFy: (v: string) => { setDenFy(v); buildDensity({ fy: v }); },
    onA: (v: number) => { setDenA(v); buildDensity({ a: v }); },
    onB: (v: number) => { setDenB(v); buildDensity({ b: v }); },
    onC: (v: number) => { setDenC(v); buildDensity({ c: v }); },
    onD: (v: number) => { setDenD(v); buildDensity({ d: v }); },
  };

  // live shape morph for curves (cheap: ~14k points)
  const curveHandlers = {
    onFx: (v: string) => { setCurveFx(v); buildCurve({ fx: v }); },
    onFy: (v: string) => { setCurveFy(v); buildCurve({ fy: v }); },
    onFz: (v: string) => { setCurveFz(v); buildCurve({ fz: v }); },
    onA: (v: number) => { setCurveA(v); buildCurve({ a: v }); },
    onB: (v: number) => { setCurveB(v); buildCurve({ b: v }); },
  };

  // ---- curve (parametric line art) build ----
  const buildCurve = useCallback((over?: Partial<{ fx: string; fy: string; fz: string; a: number; b: number; hue: number; flat: boolean }>) => {
    const eng = engineRef.current;
    if (!eng) return;
    try {
      eng.buildCurve({
        fx: over?.fx ?? curveFx,
        fy: over?.fy ?? curveFy,
        fz: over?.fz ?? curveFz,
        a: over?.a ?? curveA,
        b: over?.b ?? curveB,
        segments: 14000,
        hue: over?.hue ?? curveHue,
        flat: over?.flat ?? curveFlat,
      });
      setCurveErr(null);
    } catch (e) {
      setCurveErr((e as Error).message);
    }
  }, [curveFx, curveFy, curveFz, curveA, curveB, curveHue, curveFlat]);

  const pickCurve = (id: string) => {
    const p = CURVES.find((c) => c.id === id)!;
    setCurvePreset(id);
    setCurveFx(p.fx); setCurveFy(p.fy); setCurveFz(p.fz);
    setCurveA(p.a); setCurveB(p.b); setCurveFlat(p.flat);
    setStatus(`${p.name} — ${p.note}`);
    buildCurve({ fx: p.fx, fy: p.fy, fz: p.fz, a: p.a, b: p.b, flat: p.flat });
    synthRef.current.play(id.length * 2);
  };

  // ---- cymatics build ----
  const buildCymatics = useCallback((over?: Partial<{ fx: string; fy: string; fz: string; points: number; p: number; hue: number }>) => {
    const eng = engineRef.current;
    if (!eng) return;
    try {
      eng.buildCymatics({
        fx: over?.fx ?? cymFx,
        fy: over?.fy ?? cymFy,
        fz: over?.fz ?? cymFz,
        points: over?.points ?? cymPoints,
        p: over?.p ?? cymP,
        hue: over?.hue ?? cymHue,
      });
      setCymErr(null);
    } catch (e) {
      setCymErr((e as Error).message);
    }
  }, [cymFx, cymFy, cymFz, cymPoints, cymP, cymHue]);

  const pickCymatics = (id: string) => {
    const p = CYMATICS.find((c) => c.id === id)!;
    setCymPreset(id);
    setCymFx(p.fx); setCymFy(p.fy); setCymFz(p.fz);
    setStatus(`${p.name} — ${p.note}`);
    buildCymatics({ fx: p.fx, fy: p.fy, fz: p.fz });
    synthRef.current.play(id.length * 2);
  };

  // ---- number field build ----
  const buildField = useCallback((over?: Partial<{ r: string; theta: string; wave: string; count: number; primesOnly: boolean; p: number; hue: number }>) => {
    const eng = engineRef.current;
    if (!eng) return;
    try {
      eng.buildField({
        r: over?.r ?? rExpr,
        theta: over?.theta ?? tExpr,
        wave: over?.wave ?? wExpr,
        count: over?.count ?? count,
        primesOnly: over?.primesOnly ?? primesOnly,
        p: over?.p ?? nP,
        hue: over?.hue ?? nHue,
      });
      setNErr(null);
    } catch (e) {
      setNErr((e as Error).message);
    }
  }, [rExpr, tExpr, wExpr, count, primesOnly, nP, nHue]);

  const pickField = (id: string) => {
    const p = NUMBER_FIELDS.find((f) => f.id === id)!;
    setNPreset(id);
    setRExpr(p.expr); setTExpr(p.angle);
    setStatus(`${p.name} — ${p.note}`);
    buildField({ r: p.expr, theta: p.angle });
    synthRef.current.play(id.length * 2);
  };

  const switchMode = (m: Mode) => {
    setMode(m);
    synthRef.current.play(m.length * 4);
    if (m === "attractor") { buildAttractor(); setStatus(`${ATTRACTORS.find((a) => a.id === aPreset)?.name} attractor`); }
    if (m === "nebula") { buildNebula(); setStatus(`${NEBULAE.find((n) => n.id === nebPreset)?.name}`); }
    if (m === "density") { buildDensity(); setStatus(`${DENSITY_PRESETS.find((n) => n.id === denPreset)?.name} field`); }
    if (m === "cymatics") { buildCymatics(); setStatus(`${CYMATICS.find((c) => c.id === cymPreset)?.name}`); }
    if (m === "curve") { buildCurve(); setStatus(`${CURVES.find((c) => c.id === curvePreset)?.name}`); }
    if (m === "field") { buildField(); setStatus(`${NUMBER_FIELDS.find((f) => f.id === nPreset)?.name}`); }
    if (m === "fractal") setStatus(FRACTALS.find((f) => f.id === fPreset)?.math ?? "");
  };

  // ---- capture ----
  const download = (url: string, name: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const snapshot = () => {
    const eng = engineRef.current;
    if (!eng) return;
    try {
      const url = eng.snapshot();
      const name = `uncomputable-${mode}-${Date.now()}.png`;
      download(url, name);
      setShots((s) => [{ id: Date.now(), url, kind: "png" as const, label: name }, ...s].slice(0, 8));
      flash("Frame captured & downloaded");
    } catch {
      flash("Capture failed — try again after interacting with the canvas");
    }
  };

  useEffect(() => {
    if (!recording) return;
    const id = window.setInterval(() => setRecTime((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [recording]);

  const toggleRecord = async () => {
    const eng = engineRef.current;
    if (!eng) return;
    if (!recording) {
      const tracks = muted ? [] : synthRef.current.tracks();
      const ok = eng.startRecording(tracks);
      if (!ok) { flash("Recording is not supported in this browser — use Capture Frame instead"); return; }
      setRecTime(0);
      setRecording(true);
      flash("Recording live performance…");
    } else {
      setRecording(false);
      const blob = await eng.stopRecording();
      if (!blob) { flash("Nothing was recorded"); return; }
      const url = URL.createObjectURL(blob);
      const ext = blob.type.includes("mp4") ? "mp4" : "webm";
      const name = `uncomputable-${mode}-${Date.now()}.${ext}`;
      download(url, name);
      setShots((s) => [{ id: Date.now(), url, kind: "video" as const, label: name }, ...s].slice(0, 8));
      flash("Clip saved to your downloads");
    }
  };

  // Global "Surprise Me" Randomizer across all 5 systems
  const randomize = () => {
    const pickMode = MODES[Math.floor(Math.random() * MODES.length)][0];
    setMode(pickMode);

    if (pickMode === "fractal") {
      const p = FRACTALS[Math.floor(Math.random() * FRACTALS.length)];
      const t = Math.floor(Math.random() * 5);
      const pal = Math.floor(Math.random() * 4);
      const pp = Math.random();
      const gl = Math.random() * 0.5;
      setFPreset(p.id);
      setFormula(p.formula);
      setTrap(t);
      setPalette(pal);
      setPParam(pp);
      setGlow(gl);
      applyFormula(p.formula, p.id === "spider");
      engineRef.current?.resetFractal(p.center, p.zoom, p.iter);
      setStatus(`Fractal: ${p.name} · ${p.math}`);
      flash(`Generated: ${p.name} Fractal`);
    } else if (pickMode === "attractor") {
      const h = Math.floor(Math.random() * 360);
      setHue(h);
      const p = ATTRACTORS[Math.floor(Math.random() * ATTRACTORS.length)];
      setAPreset(p.id); setDx(p.dx); setDy(p.dy); setDz(p.dz); setDt(p.dt);
      const rSeed: [number, number, number] = [Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1];
      setSeed(rSeed);
      buildAttractor({ dx: p.dx, dy: p.dy, dz: p.dz, dt: p.dt, seed: rSeed, hue: h });
      setStatus(`Attractor: ${p.name} — ${p.note}`);
      flash(`Simulated: ${p.name} Attractor`);
    } else if (pickMode === "nebula") {
      const h = Math.floor(Math.random() * 360);
      setNebHue(h);
      const p = NEBULAE[Math.floor(Math.random() * NEBULAE.length)];
      setNebPreset(p.id); setNebFx(p.fx); setNebFy(p.fy); setNebFz(p.fz || "sin(a*x + b*y)*1.5");
      const varA = p.a + (Math.random() * 0.4 - 0.2);
      const varB = p.b + (Math.random() * 0.4 - 0.2);
      setNebA(varA); setNebB(varB); setNebC(p.c); setNebD(p.d);
      buildNebula({ fx: p.fx, fy: p.fy, fz: p.fz, a: varA, b: varB, c: p.c, d: p.d, hue: h });
      setStatus(`Cosmic Nebula: ${p.name}`);
      flash(`Wove: ${p.name} Nebula`);
    } else if (pickMode === "cymatics") {
      const h = Math.floor(Math.random() * 360);
      setCymHue(h);
      const p = CYMATICS[Math.floor(Math.random() * CYMATICS.length)];
      const randP = Math.random() * 2.5 + 0.2;
      setCymPreset(p.id); setCymFx(p.fx); setCymFy(p.fy); setCymFz(p.fz); setCymP(randP);
      buildCymatics({ fx: p.fx, fy: p.fy, fz: p.fz, p: randP, hue: h });
      setStatus(`Cymatics: ${p.name} — ${p.note}`);
      flash(`Resonated: ${p.name}`);
    } else if (pickMode === "density") {
      const h = Math.floor(Math.random() * 360);
      setDenHue(h);
      const p = DENSITY_PRESETS[Math.floor(Math.random() * DENSITY_PRESETS.length)];
      const ra = p.a + (Math.random() * 0.6 - 0.3);
      const rb = p.b + (Math.random() * 0.6 - 0.3);
      setDenPreset(p.id); setDenFx(p.fx); setDenFy(p.fy);
      setDenA(ra); setDenB(rb); setDenC(p.c); setDenD(p.d);
      buildDensity({ fx: p.fx, fy: p.fy, a: ra, b: rb, c: p.c, d: p.d, hue: h });
      setStatus(`Density Field: ${p.name}`);
      flash(`Breathed: ${p.name} smoke`);
    } else if (pickMode === "curve") {
      const h = Math.floor(Math.random() * 360);
      setCurveHue(h);
      const p = CURVES[Math.floor(Math.random() * CURVES.length)];
      setCurvePreset(p.id); setCurveFx(p.fx); setCurveFy(p.fy); setCurveFz(p.fz);
      const ra = p.a + (Math.random() * 1.2 - 0.6);
      const rb = p.b + (Math.random() * 1.2 - 0.6);
      setCurveA(ra); setCurveB(rb); setCurveFlat(p.flat);
      buildCurve({ fx: p.fx, fy: p.fy, fz: p.fz, a: ra, b: rb, flat: p.flat, hue: h });
      setStatus(`${p.name} curve`);
      flash(`Drew: ${p.name}`);
    } else {
      const h = Math.floor(Math.random() * 360);
      setNHue(h);
      const p = NUMBER_FIELDS[Math.floor(Math.random() * NUMBER_FIELDS.length)];
      const randP = Math.random() * 1.5;
      setNPreset(p.id); setRExpr(p.expr); setTExpr(p.angle); setNP(randP);
      buildField({ r: p.expr, theta: p.angle, p: randP, hue: h });
      setStatus(`Number Field: ${p.name}`);
      flash(`Plotted: ${p.name}`);
    }

    // Play an ascending arpeggio for discovery
    setDiceRoll((r) => r + 1);
    [10, 14, 18, 22].forEach((deg, i) => {
      window.setTimeout(() => synthRef.current.play(deg + Math.random() * 5), i * 70);
    });
  };

  const zoomLabel = useMemo(() => {
    if (zoom < 1000) return `${zoom.toFixed(2)}×`;
    return `${zoom.toExponential(2)}×`;
  }, [zoom]);

  const hint = mode === "fractal"
    ? "Drag to pan • Scroll or pinch to zoom • Double-tap to dive into Julia sets"
    : mode === "curve" && curveFlat
      ? "A 2D thread — drag to pan, scroll/pinch to zoom. Orbit is disabled for the poster look."
      : "Drag to orbit • Scroll or pinch to dolly • Edit the math equations in the panel";

  const resetView = () => {
    if (mode === "fractal") {
      const p = FRACTALS.find((f) => f.id === fPreset) ?? FRACTALS[0];
      engineRef.current?.resetFractal(p.center, p.zoom, iter);
    } else {
      setStatus("View reset");
    }
  };

  const sheetContent = (
    <>
      {sheetTab === "math" && (
        mode === "fractal" ? (
          <FractalPanel
            fPreset={fPreset} onPick={pickFractal}
            formula={formula} onFormula={setFormula}
            onCompile={() => {
              if (applyFormula(formula, false)) {
                setFPreset("custom");
                setStatus("Custom iteration: " + formula);
                flash("Your equation is live");
              }
            }}
            onResetFormula={() => { setFormula("cmul(z,z) + c"); applyFormula("cmul(z,z) + c", false); }}
            shaderErr={shaderErr}
            iter={iter} onIter={setIter}
            pParam={pParam} onP={(v) => { setPParam(v); synthRef.current.play(v * 30); }}
            glow={glow} onGlow={setGlow}
            trap={trap} onTrap={setTrap}
            palette={palette} onPalette={setPalette}
          />
        ) : mode === "attractor" ? (
          <AttractorPanel
            aPreset={aPreset} onPick={pickAttractor}
            dx={dx} dy={dy} dz={dz}
            onDx={setDx} onDy={setDy} onDz={setDz}
            dt={dt} onDt={setDt}
            steps={steps} onSteps={setSteps}
            hue={hue} onHue={setHue}
            onSimulate={() => { setAPreset("custom"); buildAttractor(); setStatus(`Custom system: x' = ${dx}`); flash("Simulating your system"); }}
            onNewSeed={() => setSeed([Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1])}
            err={aErr}
          />
        ) : mode === "nebula" ? (
          <NebulaPanel
            nebPreset={nebPreset} onPick={pickNebula}
            fx={nebFx} fy={nebFy} fz={nebFz}
            onFx={setNebFx} onFy={setNebFy} onFz={setNebFz}
            a={nebA} b={nebB} c={nebC} d={nebD}
            onA={setNebA} onB={setNebB} onC={setNebC} onD={setNebD}
            steps={nebSteps} onSteps={setNebSteps}
            hue={nebHue} onHue={setNebHue}
            onSimulate={() => { setNebPreset("custom"); buildNebula(); flash("Simulating nebula"); }}
            err={nebErr}
          />
        ) : mode === "cymatics" ? (
          <CymaticsPanel
            cymPreset={cymPreset} onPick={pickCymatics}
            fx={cymFx} fy={cymFy} fz={cymFz}
            onFx={setCymFx} onFy={setCymFy} onFz={setCymFz}
            points={cymPoints} onPoints={setCymPoints}
            pParam={cymP} onP={setCymP}
            hue={cymHue} onHue={setCymHue}
            onSimulate={() => { setCymPreset("custom"); buildCymatics(); flash("Simulating acoustic wave"); }}
            err={cymErr}
          />
        ) : mode === "density" ? (
          <DensityPanel
            densityPreset={denPreset} onPick={pickDensity}
            fx={denFx} fy={denFy}
            onFx={densityHandlers.onFx} onFy={densityHandlers.onFy}
            a={denA} b={denB} c={denC} d={denD}
            onA={densityHandlers.onA} onB={densityHandlers.onB} onC={densityHandlers.onC} onD={densityHandlers.onD}
            steps={denSteps} onSteps={(v) => { setDenSteps(v); buildDensity({ steps: v }); }}
            hue={denHue} onHue={(v) => { setDenHue(v); buildDensity({ hue: v }); }}
            onSimulate={() => { setDenPreset("custom"); buildDensity(); flash("Breathing smoke"); }}
            err={denErr}
          />
        ) : mode === "curve" ? (
          <CurvePanel
            curvePreset={curvePreset} onPick={pickCurve}
            fx={curveFx} fy={curveFy} fz={curveFz}
            onFx={curveHandlers.onFx} onFy={curveHandlers.onFy} onFz={curveHandlers.onFz}
            a={curveA} b={curveB}
            onA={curveHandlers.onA} onB={curveHandlers.onB}
            hue={curveHue} onHue={(v) => { setCurveHue(v); buildCurve({ hue: v }); }}
            flat={curveFlat}
            onSimulate={() => { setCurvePreset("custom"); buildCurve(); flash("Drawing the thread"); }}
            err={curveErr}
          />
        ) : (
          <FieldPanel
            nPreset={nPreset} onPick={pickField}
            rExpr={rExpr} tExpr={tExpr} wExpr={wExpr}
            onR={setRExpr} onT={setTExpr} onW={setWExpr}
            count={count} onCount={setCount}
            nP={nP} onNP={setNP}
            hue={nHue} onHue={setNHue}
            primesOnly={primesOnly} onPrimes={() => { setPrimesOnly(!primesOnly); buildField({ primesOnly: !primesOnly }); }}
            onPlot={() => { buildField(); flash("Field plotted"); }}
            err={nErr}
          />
        )
      )}
      {sheetTab === "capture" && (
        <>
          <CapturePanel snapshot={snapshot} recording={recording} recTime={recTime} onRecord={toggleRecord} shots={shots} />
          <SoundPanel
            muted={muted}
            onMuted={() => { setMuted(!muted); if (muted) synthRef.current.init(); }}
            scale={scale}
            onScale={setScale}
            granularEnabled={granularEnabled}
            onGranular={() => {
              setGranularEnabled(!granularEnabled);
              synthRef.current.setGranularEnabled(!granularEnabled);
              if (!granularEnabled && engineRef.current) {
                const buffer = engineRef.current.computeFractalBuffer(64, 64);
                synthRef.current.setGranularBuffer(buffer);
              }
            }}
            jamMode={jamMode}
            onJam={() => setJamMode(!jamMode)}
          />
        </>
      )}
      {sheetTab === "sound" && (
        <SoundPanel
          muted={muted}
          onMuted={() => { setMuted(!muted); if (muted) synthRef.current.init(); }}
          scale={scale}
          onScale={setScale}
          granularEnabled={granularEnabled}
          onGranular={() => {
            setGranularEnabled(!granularEnabled);
            synthRef.current.setGranularEnabled(!granularEnabled);
            if (!granularEnabled && engineRef.current) {
              const buffer = engineRef.current.computeFractalBuffer(64, 64);
              synthRef.current.setGranularBuffer(buffer);
            }
          }}
          jamMode={jamMode}
          onJam={() => setJamMode(!jamMode)}
        />
      )}
      {sheetTab === "more" && (
        <>
          <SessionPanel
            onRandom={randomize}
            onReset={resetView}
            onHelp={() => setShowHelp(true)}
            onShare={encodeStateToUrl}
            shareUrl={shareUrl}
          />
          <PanelHint />
        </>
      )}
    </>
  );

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#04040c] font-sans text-white select-none">
      <div ref={hostRef} className="absolute inset-0" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(0,0,0,0.65))]" />

      {/* Ambient mode glow — a living colour wash that follows the active realm */}
      <div
        className="pointer-events-none absolute inset-0 z-10 animate-[drift_16s_ease-in-out_infinite]"
        style={{
          background: `radial-gradient(55% 45% at 88% 6%, ${hexA(accent, 0.16)}, transparent 62%), radial-gradient(48% 42% at 8% 96%, ${hexA(accent, 0.1)}, transparent 60%)`,
          mixBlendMode: "screen",
        }}
      />

      {/* ---------- Mobile header ---------- */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 lg:hidden">
        <div className="flex items-center gap-2 p-3 pb-2">
          <div
            className="pointer-events-auto flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl border bg-black/60 px-3 py-2 shadow-lg backdrop-blur-xl transition-colors duration-700"
            style={{ borderColor: hexA(accent, 0.3) }}
          >
            <span className="shrink-0 text-lg leading-none" style={{ color: accent, textShadow: `0 0 12px ${hexA(accent, 0.7)}` }}>◈</span>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-[0.24em] text-white/75">Uncomputable</div>
              <div className="truncate font-serif text-[12px] italic" style={{ color: hexA(accent, 0.95) }}>{status}</div>
            </div>
          </div>
          <button
            onClick={randomize}
            aria-label="Surprise me with a new mathematical universe"
            className="pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-400/60 bg-gradient-to-br from-amber-500/30 via-pink-500/25 to-purple-500/30 text-xl shadow-[0_0_18px_rgba(245,158,11,0.35)] transition active:scale-90"
          >
            <span key={diceRoll} className="inline-block animate-[dice-roll_0.5s_ease]">🎲</span>
          </button>
        </div>
        <div className="no-scrollbar pointer-events-auto flex animate-[strip-in_0.35s_ease] gap-1.5 overflow-x-auto px-3 pb-2.5">
          {MODES.map(([m, label, icon]) => (
            <ModePill key={m} m={m} label={label} icon={icon} accent={MODE_ACCENT[m]} compact active={mode === m} onClick={() => switchMode(m)} />
          ))}
        </div>
      </header>

      {/* ---------- Desktop header ---------- */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 hidden items-start justify-between gap-4 p-6 lg:flex">
        <div className="pointer-events-auto min-w-0 max-w-md rounded-2xl border border-white/10 bg-black/45 px-5 py-4 shadow-xl backdrop-blur-xl">
          <h1
            className="truncate bg-clip-text text-lg font-bold uppercase tracking-[0.22em] text-transparent transition-all duration-700"
            style={{ backgroundImage: `linear-gradient(90deg, ${accent}, #ffffff 92%)` }}
          >
            The Uncomputable Instrument
          </h1>
          <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-white/40">
            Hack the Arts — living mathematics played like an instrument
          </p>
          <p className="mt-2 truncate font-serif text-[15px] italic" style={{ color: hexA(accent, 0.95) }}>{status}</p>
        </div>

        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex flex-wrap items-center justify-end gap-1.5 rounded-2xl border border-white/10 bg-black/45 p-1.5 shadow-xl backdrop-blur-xl">
            <button
              onClick={randomize}
              title="Surprise me with a new mathematical universe!"
              className="group relative flex items-center gap-2 overflow-hidden rounded-xl border border-amber-400/50 bg-gradient-to-r from-amber-500/25 via-pink-500/25 to-purple-500/25 px-3.5 py-2 text-[12px] font-semibold text-amber-100 shadow-[0_0_15px_rgba(245,158,11,0.2)] transition hover:shadow-[0_0_26px_rgba(245,158,11,0.45)] active:scale-95"
            >
              <span key={diceRoll} className="inline-block text-base animate-[dice-roll_0.5s_ease]">🎲</span>
              <span>Surprise Me</span>
              <span className="pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-white/30 to-transparent group-hover:animate-[shine_0.9s_ease]" />
            </button>
            <div className="hidden h-6 w-px bg-white/10 xl:block" />
            {MODES.map(([m, label, icon]) => (
              <ModePill key={m} m={m} label={label} icon={icon} accent={MODE_ACCENT[m]} active={mode === m} onClick={() => switchMode(m)} />
            ))}
          </div>

          <div className="hidden items-center gap-3 rounded-2xl border border-white/10 bg-black/45 px-4 py-2 text-right shadow-xl backdrop-blur-xl xl:flex">
            <div>
              <div className="text-[9px] uppercase tracking-[0.2em] text-white/40">Magnification</div>
              <div className="font-mono text-sm" style={{ color: accent }}>{mode === "fractal" ? zoomLabel : "orbit"}</div>
            </div>
            <div className="h-8 w-px bg-white/10" />
            <div>
              <div className="text-[9px] uppercase tracking-[0.2em] text-white/40">System Density</div>
              <div className="font-mono text-sm" style={{ color: accent }}>
                {mode === "fractal" ? `${iter} iters` : (mode === "attractor" ? `${(steps / 1000) | 0}k pts` : (mode === "nebula" ? `${(nebSteps / 1000) | 0}k pts` : (mode === "density" ? `${(denSteps / 1000) | 0}k pts` : (mode === "cymatics" ? `${(cymPoints / 1000) | 0}k pts` : (mode === "curve" ? "1 thread" : `${(count / 1000) | 0}k nums`)))))}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Desktop left column */}
      <div className="absolute bottom-24 left-6 top-36 z-20 hidden w-[340px] space-y-3 overflow-y-auto pr-1 lg:block [scrollbar-width:thin]">
        {mode === "fractal" && (
          <FractalPanel
            fPreset={fPreset} onPick={pickFractal}
            formula={formula} onFormula={setFormula}
            onCompile={() => {
              if (applyFormula(formula, false)) {
                setFPreset("custom");
                setStatus("Custom iteration: " + formula);
                flash("Your equation is live");
              }
            }}
            onResetFormula={() => { setFormula("cmul(z,z) + c"); applyFormula("cmul(z,z) + c", false); }}
            shaderErr={shaderErr}
            iter={iter} onIter={setIter}
            pParam={pParam} onP={(v) => { setPParam(v); synthRef.current.play(v * 30); }}
            glow={glow} onGlow={setGlow}
            trap={trap} onTrap={setTrap}
            palette={palette} onPalette={setPalette}
          />
        )}
        {mode === "attractor" && (
          <AttractorPanel
            aPreset={aPreset} onPick={pickAttractor}
            dx={dx} dy={dy} dz={dz}
            onDx={setDx} onDy={setDy} onDz={setDz}
            dt={dt} onDt={setDt}
            steps={steps} onSteps={setSteps}
            hue={hue} onHue={setHue}
            onSimulate={() => { setAPreset("custom"); buildAttractor(); setStatus(`Custom system: x' = ${dx}`); flash("Simulating your system"); }}
            onNewSeed={() => setSeed([Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1])}
            err={aErr}
          />
        )}
        {mode === "nebula" && (
          <NebulaPanel
            nebPreset={nebPreset} onPick={pickNebula}
            fx={nebFx} fy={nebFy} fz={nebFz}
            onFx={setNebFx} onFy={setNebFy} onFz={setNebFz}
            a={nebA} b={nebB} c={nebC} d={nebD}
            onA={setNebA} onB={setNebB} onC={setNebC} onD={setNebD}
            steps={nebSteps} onSteps={setNebSteps}
            hue={nebHue} onHue={setNebHue}
            onSimulate={() => { setNebPreset("custom"); buildNebula(); flash("Simulating nebula"); }}
            err={nebErr}
          />
        )}
        {mode === "cymatics" && (
          <CymaticsPanel
            cymPreset={cymPreset} onPick={pickCymatics}
            fx={cymFx} fy={cymFy} fz={cymFz}
            onFx={setCymFx} onFy={setCymFy} onFz={setCymFz}
            points={cymPoints} onPoints={setCymPoints}
            pParam={cymP} onP={setCymP}
            hue={cymHue} onHue={setCymHue}
            onSimulate={() => { setCymPreset("custom"); buildCymatics(); flash("Simulating acoustic wave"); }}
            err={cymErr}
          />
        )}
        {mode === "density" && (
          <DensityPanel
            densityPreset={denPreset} onPick={pickDensity}
            fx={denFx} fy={denFy}
            onFx={densityHandlers.onFx} onFy={densityHandlers.onFy}
            a={denA} b={denB} c={denC} d={denD}
            onA={densityHandlers.onA} onB={densityHandlers.onB} onC={densityHandlers.onC} onD={densityHandlers.onD}
            steps={denSteps} onSteps={(v) => { setDenSteps(v); buildDensity({ steps: v }); }}
            hue={denHue} onHue={(v) => { setDenHue(v); buildDensity({ hue: v }); }}
            onSimulate={() => { setDenPreset("custom"); buildDensity(); flash("Breathing smoke"); }}
            err={denErr}
          />
        )}
        {mode === "curve" && (
          <CurvePanel
            curvePreset={curvePreset} onPick={pickCurve}
            fx={curveFx} fy={curveFy} fz={curveFz}
            onFx={curveHandlers.onFx} onFy={curveHandlers.onFy} onFz={curveHandlers.onFz}
            a={curveA} b={curveB}
            onA={curveHandlers.onA} onB={curveHandlers.onB}
            hue={curveHue} onHue={(v) => { setCurveHue(v); buildCurve({ hue: v }); }}
            flat={curveFlat}
            onSimulate={() => { setCurvePreset("custom"); buildCurve(); flash("Drawing the thread"); }}
            err={curveErr}
          />
        )}
        {mode === "field" && (
          <FieldPanel
            nPreset={nPreset} onPick={pickField}
            rExpr={rExpr} tExpr={tExpr} wExpr={wExpr}
            onR={setRExpr} onT={setTExpr} onW={setWExpr}
            count={count} onCount={setCount}
            nP={nP} onNP={setNP}
            hue={nHue} onHue={setNHue}
            primesOnly={primesOnly} onPrimes={() => { setPrimesOnly(!primesOnly); buildField({ primesOnly: !primesOnly }); }}
            onPlot={() => { buildField(); flash("Field plotted"); }}
            err={nErr}
          />
        )}
      </div>

      {/* Desktop right column */}
      <div className="absolute bottom-24 right-6 top-40 z-20 hidden w-[270px] space-y-3 overflow-y-auto lg:block">
        <CapturePanel snapshot={snapshot} recording={recording} recTime={recTime} onRecord={toggleRecord} shots={shots} />
        <SoundPanel
          muted={muted}
          onMuted={() => { setMuted(!muted); if (muted) synthRef.current.init(); }}
          scale={scale}
          onScale={setScale}
          granularEnabled={granularEnabled}
          onGranular={() => {
            setGranularEnabled(!granularEnabled);
            synthRef.current.setGranularEnabled(!granularEnabled);
            if (!granularEnabled && engineRef.current) {
              const buffer = engineRef.current.computeFractalBuffer(64, 64);
              synthRef.current.setGranularBuffer(buffer);
            }
          }}
          jamMode={jamMode}
          onJam={() => setJamMode(!jamMode)}
        />
        <SessionPanel
          onRandom={randomize}
          onReset={resetView}
          onHelp={() => setShowHelp(true)}
          onShare={() => {
            encodeStateToUrl();
          }}
          shareUrl={shareUrl}
        />
      </div>

      {/* Footer hint on desktop */}
      <footer className="pointer-events-none absolute inset-x-0 bottom-0 z-20 hidden flex-col items-center gap-2 p-5 lg:flex">
        <div className="rounded-full border border-white/10 bg-black/50 px-5 py-2 text-[11px] tracking-wide text-white/50 backdrop-blur-xl shadow-lg">
          {hint}
        </div>
        <div className="rounded-full border border-white/10 bg-black/40 px-3 py-1.5 text-[10px] tracking-wide text-white/45 backdrop-blur-xl">
          <span className="font-mono text-white/60">A</span>–<span className="font-mono text-white/60">L</span> play notes &amp; shape the math ·
          <span className="font-mono text-white/60"> 1–9 </span> morph depth ·
          <span className="font-mono text-white/60"> Space </span> surprise ·
          <span className="font-mono text-white/60"> Z </span> capture ·
          <span className="font-mono text-white/60"> / </span> help
        </div>
      </footer>

      {/* ---------- Mobile console ---------- */}
      <div className="fixed inset-x-0 bottom-0 z-40 lg:hidden">
        {!sheetOpen ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center pb-[max(env(safe-area-inset-bottom),12px)]">
            <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-white/15 bg-black/70 px-3 py-2 shadow-2xl backdrop-blur-xl">
              <Btn onClick={() => setSheetOpen(true)}>⚙ Console</Btn>
              <Btn onClick={snapshot} title="Capture a still frame">📸</Btn>
              {recording ? (
                <Btn tone="danger" className="animate-pulse" onClick={() => { setSheetOpen(true); setSheetTab("capture"); }}>
                  ● {String(Math.floor(recTime / 60)).padStart(2, "0")}:{String(recTime % 60).padStart(2, "0")}
                </Btn>
              ) : (
                <Btn onClick={toggleRecord} title="Record a video clip">●</Btn>
              )}
            </div>
          </div>
        ) : (
          <div className="mx-2 mb-[max(env(safe-area-inset-bottom),8px)] animate-[sheet-up_0.28s_cubic-bezier(0.32,0.72,0,1)] overflow-hidden rounded-2xl border border-white/15 bg-[#07070f]/95 shadow-[0_-16px_60px_rgba(0,0,0,0.7)] backdrop-blur-2xl">
            <div className="flex justify-center pt-2">
              <div className="h-1 w-10 rounded-full bg-white/25" />
            </div>
            <div className="flex items-center gap-1 px-3 pb-2 pt-1.5">
              {([["math", "Math"], ["capture", "Capture"], ["sound", "Sound"], ["more", "More"]] as const).map(([k, label]) => (
                <button
                  key={k}
                  onClick={() => setSheetTab(k)}
                  className={`flex-1 rounded-xl border px-3 py-2 text-[12px] font-medium transition-all active:scale-95 ${
                    sheetTab === k ? "text-white" : "border-white/10 bg-white/[0.04] text-white/55 hover:bg-white/10"
                  }`}
                  style={sheetTab === k ? { borderColor: hexA(accent, 0.7), background: hexA(accent, 0.15), boxShadow: `0 0 14px ${hexA(accent, 0.25)}` } : undefined}
                >
                  {label}
                </button>
              ))}
              <button onClick={() => setSheetOpen(false)} title="Close console" className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-[12px] text-white/55 transition active:scale-95 hover:bg-white/10 hover:text-white">✕</button>
            </div>
            <div className="max-h-[44vh] space-y-3 overflow-y-auto overscroll-contain p-3">
              {sheetContent}
            </div>
          </div>
        )}
      </div>

      {toast && (
        <div
          key={toast}
          className="pointer-events-none absolute left-1/2 top-[7.6rem] z-50 -translate-x-1/2 whitespace-nowrap rounded-full border bg-black/85 px-4 py-1.5 text-[11px] font-medium backdrop-blur-xl md:top-6 md:px-5 md:py-2 md:text-[12px] animate-[toast-in_0.25s_ease]"
          style={{ borderColor: hexA(accent, 0.5), color: hexA(accent, 0.95), boxShadow: `0 0 22px ${hexA(accent, 0.3)}` }}
        >
          {toast}
        </div>
      )}

      {showHelp && (
        <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm md:p-6" onClick={() => setShowHelp(false)}>
          <div className="max-h-[85vh] max-w-lg space-y-4 overflow-y-auto rounded-2xl border border-white/12 bg-[#0a0a16] p-6 md:p-7 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-cyan-200">How to play the instrument</h3>
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 mb-4">
              <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/60">Keyboard instrument</div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[12px] text-white/70">
                <div><span className="font-mono text-cyan-200">A–L</span> play notes + shape the math</div>
                <div><span className="font-mono text-cyan-200">1–9</span> depth / density presets</div>
                <div><span className="font-mono text-cyan-200">Space</span> surprise roll</div>
                <div><span className="font-mono text-cyan-200">← → ↑ ↓</span> pan the fractal</div>
                <div><span className="font-mono text-cyan-200">+ / −</span> zoom in / out</div>
                <div><span className="font-mono text-cyan-200">Z</span> capture · <span className="font-mono text-cyan-200">R</span> record</div>
                <div><span className="font-mono text-cyan-200">M</span> mute · <span className="font-mono text-cyan-200">/</span> this help</div>
                <div><span className="font-mono text-cyan-200">Esc</span> close overlays</div>
              </div>
            </div>
            <ul className="space-y-2 text-[13px] leading-relaxed text-white/70">
              <li><b className="text-white">❋ Fractal</b> — 19 families from Mandelbrot, Burning Ship to Nova and Pickover Biomorph. Pan, zoom infinitely, or double-tap to enter Julia sets. Compile any GLSL equation live.</li>
              <li><b className="text-white">∞ Strange Attractors</b> — 16 systems including Lorenz, Aizawa, Chen, Halvorsen, Sprott, and Lü. Integrated via RK2 into swirling glowing velocity fields.</li>
              <li><b className="text-white">✨ Cosmic Nebulae</b> — 8 celestial maps (Clifford Pickover, Peter de Jong, Gumowski–Mira, Svensson Flame, Fractal Dream, Hopalong, Ikeda). Millions of points forming cosmic silk.</li>
              <li><b className="text-white">〰 Density Fields</b> — iterated 2D strange-attractor fields rendered flat & auto-framed as additive smoke: up to 800k points, poster-perfect. Drag to pan, pinch/scroll to zoom.</li>
              <li><b className="text-white">🫧 Cymatics & Waves</b> — Ernst Chladni's vibrating square plates, circular drum Bessel rings, hydrogen orbital $\Psi_{320}$, and 3D torus knots.</li>
              <li><b className="text-white">∿ Curves</b> — a single luminous thread with a hue gradient: Maurer rose, Gielis superformula, Fay's butterfly, spirograph, harmonograph, 3D Lissajous and torus knots. Orbit the 3D ones to reveal the braid.</li>
              <li><b className="text-white"># Number Fields</b> — 7 prime coordinate fields (Sacks spirals, Golden sunflower phyllotaxis, logarithmic growth, polar roses).</li>
              <li><b className="text-white">🎲 Surprise Me</b> — Tap anytime in the top bar to roll a completely new mathematical universe with audio fanfare.</li>
              <li><b className="text-white">📸 Capture & Record</b> — Save high-res PNG stills or record a WebM clip with real audio from your performance.</li>
            </ul>
            <Btn tone="primary" className="w-full justify-center" onClick={() => setShowHelp(false)}>Start Playing</Btn>
          </div>
        </div>
      )}
    </div>
  );
}

function PanelHint() {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/40 p-4 text-[11px] leading-relaxed text-white/45">
      <b className="text-white/70">Gestures:</b> drag to pan/orbit • pinch or scroll to zoom • double-tap on a fractal to jump into its Julia set. Open the Math tab to edit formulas or tweak parameters.
    </div>
  );
}
