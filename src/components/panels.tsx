import { Btn, Field, Panel, Slider } from "./ui";

export const TRAPS = ["None", "Line", "Point", "Grid", "Ring"];
export const PALETTES = ["Aurora", "Cobalt", "Ember", "Viridian"];
export type Shot = { id: number; url: string; kind: "png" | "video"; label: string };

// ---------------- Fractal ----------------
export function FractalPanel(p: {
  fPreset: string;
  onPick: (id: string) => void;
  formula: string;
  onFormula: (s: string) => void;
  onCompile: () => void;
  onResetFormula: () => void;
  shaderErr: string | null;
  iter: number;
  onIter: (n: number) => void;
  pParam: number;
  onP: (n: number) => void;
  glow: number;
  onGlow: (n: number) => void;
  trap: number;
  onTrap: (n: number) => void;
  palette: number;
  onPalette: (n: number) => void;
}) {
  return (
    <>
      <Panel title="Equation Library">
        <div className="grid grid-cols-2 gap-2">
          {(["mandelbrot", "burningship", "tricorn", "multibrot", "cubic", "quartic", "quintic", "lambda", "celtic", "perpendicular", "buffalo", "bird", "phoenix", "nova", "magnet", "sine", "spider", "biomorph", "feather"] as const).map((id) => {
            const name = ({
              mandelbrot: "Mandelbrot", burningship: "Burning Ship", tricorn: "Tricorn", multibrot: "Multibrot",
              cubic: "Cubic", quartic: "Quartic", quintic: "Quintic Star", lambda: "Lambda",
              celtic: "Celtic", perpendicular: "Perp. Ship", buffalo: "Buffalo", bird: "Bird of Prey",
              phoenix: "Phoenix", nova: "Nova", magnet: "Magnet I", sine: "C. Sine",
              spider: "Spider", biomorph: "Biomorph", feather: "Feather"
            } as Record<string, string>)[id] || id;
            return <Btn key={id} active={p.fPreset === id} onClick={() => p.onPick(id)}>{name}</Btn>;
          })}
        </div>
      </Panel>

      <Panel title="Write your own iteration">
        <p className="mb-2 text-[11px] leading-relaxed text-white/45">
          GLSL complex algebra. Variables: <code className="text-cyan-300">z</code>, <code className="text-cyan-300">c</code>, <code className="text-cyan-300">zprev</code>, <code className="text-cyan-300">p</code>, <code className="text-cyan-300">t</code>.
          Helpers: cmul, cdiv, cpow, cexp, clog, csin, ccos, csqrt, conj, abs.
        </p>
        <textarea
          value={p.formula}
          spellCheck={false}
          onChange={(e) => p.onFormula(e.target.value)}
          rows={3}
          className="w-full resize-none rounded-lg border border-white/12 bg-black/50 p-2 font-mono text-[12px] text-cyan-100 outline-none focus:border-cyan-400/70"
        />
        <div className="mt-2 flex gap-2">
          <Btn tone="primary" className="flex-1" onClick={p.onCompile}>Compile & Render</Btn>
          <Btn onClick={p.onResetFormula}>Reset</Btn>
        </div>
        {p.shaderErr && <p className="mt-2 rounded-lg bg-rose-500/15 p-2 font-mono text-[11px] text-rose-200">{p.shaderErr}</p>}
        <div className="mt-2 flex flex-wrap gap-1.5">
          {["cpow(z,3.0) + c", "cdiv(cmul(z,z), z + c) + c", "cexp(z) + c", "cmul(csin(z), c)", "cmul(z,z) + c + 0.3*zprev"].map((s) => (
            <button key={s} onClick={() => p.onFormula(s)} className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 font-mono text-[10px] text-white/50 hover:text-cyan-200">{s}</button>
          ))}
        </div>
      </Panel>

      <Panel title="Rendering">
        <div className="space-y-3">
          <Slider label="Iteration depth" value={p.iter} min={50} max={1500} onChange={p.onIter} />
          <Slider label="Parameter p" value={p.pParam} min={0} max={1} step={0.001} onChange={p.onP} format={(v) => v.toFixed(3)} />
          <Slider label="Inner glow" value={p.glow} min={0} max={1} step={0.01} onChange={p.onGlow} format={(v) => v.toFixed(2)} />
          <div>
            <div className="mb-1 text-[11px] text-white/55">Orbit trap</div>
            <div className="flex flex-wrap gap-1.5">
              {TRAPS.map((t, i) => <Btn key={t} active={p.trap === i} onClick={() => p.onTrap(i)}>{t}</Btn>)}
            </div>
          </div>
          <div>
            <div className="mb-1 text-[11px] text-white/55">Palette</div>
            <div className="flex flex-wrap gap-1.5">
              {PALETTES.map((t, i) => <Btn key={t} active={p.palette === i} onClick={() => p.onPalette(i)}>{t}</Btn>)}
            </div>
          </div>
        </div>
      </Panel>
    </>
  );
}

// ---------------- Attractor ----------------
export function AttractorPanel(p: {
  aPreset: string;
  onPick: (id: string) => void;
  dx: string; dy: string; dz: string;
  onDx: (s: string) => void; onDy: (s: string) => void; onDz: (s: string) => void;
  dt: number; onDt: (n: number) => void;
  steps: number; onSteps: (n: number) => void;
  hue: number; onHue: (n: number) => void;
  onSimulate: () => void;
  onNewSeed: () => void;
  err: string | null;
}) {
  return (
    <>
      <Panel title="Strange Attractors">
        <div className="grid grid-cols-2 gap-2">
          {(["lorenz", "aizawa", "chen", "chenlee", "rossler", "thomas", "halvorsen", "dadras", "rabinovich", "lorenz83", "sprott", "threescroll", "fourwing", "nose", "burkeshaw", "lu"] as const).map((id) => {
            const name = ({
              lorenz: "Lorenz", aizawa: "Aizawa", chen: "Chen", chenlee: "Chen–Lee",
              rossler: "Rössler", thomas: "Thomas", halvorsen: "Halvorsen", dadras: "Dadras",
              rabinovich: "Rabinovich", lorenz83: "Lorenz '83", sprott: "Sprott", threescroll: "3-Scroll",
              fourwing: "Four-Wing", nose: "Nosé–Hoover", burkeshaw: "Burke–Shaw", lu: "Lü System"
            } as Record<string, string>)[id] || id;
            return <Btn key={id} active={p.aPreset === id} onClick={() => p.onPick(id)}>{name}</Btn>;
          })}
        </div>
      </Panel>

      <Panel title="Your own dynamical system">
        <p className="mb-2 text-[11px] leading-relaxed text-white/45">
          Write the derivatives. Variables <code className="text-cyan-300">x, y, z, t</code>; functions sin, cos, exp, log, sqrt, abs, tanh, pow, <code className="text-cyan-300">^</code> for powers.
        </p>
        <div className="space-y-2">
          <Field label="dx/dt" value={p.dx} onChange={p.onDx} />
          <Field label="dy/dt" value={p.dy} onChange={p.onDy} />
          <Field label="dz/dt" value={p.dz} onChange={p.onDz} />
        </div>
        <div className="mt-3 space-y-3">
          <Slider label="Time step" value={p.dt} min={0.0005} max={0.03} step={0.0005} onChange={p.onDt} format={(v) => v.toFixed(4)} />
          <Slider label="Particles" value={p.steps} min={20000} max={400000} step={10000} onChange={p.onSteps} format={(v) => `${v / 1000}k`} />
          <Slider label="Hue" value={p.hue} min={0} max={359} onChange={p.onHue} />
        </div>
        <div className="mt-3 flex gap-2">
          <Btn tone="primary" className="flex-1" onClick={p.onSimulate}>Simulate</Btn>
          <Btn onClick={p.onNewSeed} title="New initial condition">New seed</Btn>
        </div>
        {p.err && <p className="mt-2 rounded-lg bg-rose-500/15 p-2 font-mono text-[11px] text-rose-200">{p.err}</p>}
      </Panel>
    </>
  );
}

// ---------------- Cosmic Nebula (2D/3D Iterated Map) ----------------
export function NebulaPanel(p: {
  nebPreset: string;
  onPick: (id: string) => void;
  fx: string; fy: string; fz: string;
  onFx: (s: string) => void; onFy: (s: string) => void; onFz: (s: string) => void;
  a: number; b: number; c: number; d: number;
  onA: (n: number) => void; onB: (n: number) => void; onC: (n: number) => void; onD: (n: number) => void;
  steps: number; onSteps: (n: number) => void;
  hue: number; onHue: (n: number) => void;
  onSimulate: () => void;
  err: string | null;
}) {
  return (
    <>
      <Panel title="Cosmic Nebulae & Maps">
        <div className="grid grid-cols-2 gap-2">
          {(["clifford", "dejong", "gumowski", "svensson", "bedhead", "hopalong", "tinkerbell"] as const).map((id) => {
            const name = ({
              clifford: "Clifford Pickover", dejong: "Peter de Jong", gumowski: "Gumowski–Mira",
              svensson: "Svensson Flame", bedhead: "Bedhead Swirl", hopalong: "Hopalong / Martin",
              tinkerbell: "Tinkerbell"
            } as Record<string, string>)[id] || id;
            return <Btn key={id} active={p.nebPreset === id} onClick={() => p.onPick(id)}>{name}</Btn>;
          })}
        </div>
      </Panel>

      <Panel title="Your Cosmic Map Equation">
        <p className="mb-2 text-[11px] leading-relaxed text-white/45">
          Iterated discrete maps yielding dense celestial silk. Variables <code className="text-cyan-300">x, y, z, a, b, c, d, i</code>.
        </p>
        <div className="space-y-2">
          <Field label="xₙ₊₁" value={p.fx} onChange={p.onFx} />
          <Field label="yₙ₊₁" value={p.fy} onChange={p.onFy} />
          <Field label="zₙ₊₁ (depth/height)" value={p.fz} onChange={p.onFz} />
        </div>
        <div className="mt-3 space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <Slider label="Param a" value={p.a} min={-4} max={4} step={0.01} onChange={p.onA} format={(v) => v.toFixed(2)} />
            <Slider label="Param b" value={p.b} min={-4} max={4} step={0.01} onChange={p.onB} format={(v) => v.toFixed(2)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Slider label="Param c" value={p.c} min={-4} max={4} step={0.01} onChange={p.onC} format={(v) => v.toFixed(2)} />
            <Slider label="Param d" value={p.d} min={-4} max={4} step={0.01} onChange={p.onD} format={(v) => v.toFixed(2)} />
          </div>
          <Slider label="Density" value={p.steps} min={50000} max={500000} step={20000} onChange={p.onSteps} format={(v) => `${v / 1000}k pts`} />
          <Slider label="Cosmic Hue" value={p.hue} min={0} max={359} onChange={p.onHue} />
        </div>
        <div className="mt-3 flex gap-2">
          <Btn tone="primary" className="w-full" onClick={p.onSimulate}>Simulate Nebula</Btn>
        </div>
        {p.err && <p className="mt-2 rounded-lg bg-rose-500/15 p-2 font-mono text-[11px] text-rose-200">{p.err}</p>}
      </Panel>
    </>
  );
}

// ---------------- Cymatics & Quantum Waves ----------------
export function CymaticsPanel(p: {
  cymPreset: string;
  onPick: (id: string) => void;
  fx: string; fy: string; fz: string;
  onFx: (s: string) => void; onFy: (s: string) => void; onFz: (s: string) => void;
  points: number; onPoints: (n: number) => void;
  pParam: number; onP: (n: number) => void;
  hue: number; onHue: (n: number) => void;
  onSimulate: () => void;
  err: string | null;
}) {
  return (
    <>
      <Panel title="Cymatics & Quantum Orbitals">
        <div className="grid grid-cols-2 gap-2">
          {(["chladnisquare", "chladnibessel", "orbital", "torusknot", "harmonograph", "cinquefoil"] as const).map((id) => {
            const name = ({
              chladnisquare: "Chladni Plate", chladnibessel: "Circular Drum",
              orbital: "Hydrogen Ψ₃₂₀", torusknot: "Torus Knot (3,5)",
              harmonograph: "3D Harmonograph", cinquefoil: "Cinquefoil (2,5)"
            } as Record<string, string>)[id] || id;
            return <Btn key={id} active={p.cymPreset === id} onClick={() => p.onPick(id)}>{name}</Btn>;
          })}
        </div>
      </Panel>

      <Panel title="Acoustic Wave & Geometry Formula">
        <p className="mb-2 text-[11px] leading-relaxed text-white/45">
          Parametric coordinates <code className="text-cyan-300">u, v ∈ [-1,1]</code>, morph <code className="text-cyan-300">p</code>, index <code className="text-cyan-300">i</code>.
        </p>
        <div className="space-y-2">
          <Field label="X(u,v,p)" value={p.fx} onChange={p.onFx} />
          <Field label="Y(u,v,p) (Displacement / Nodal Lines)" value={p.fy} onChange={p.onFy} />
          <Field label="Z(u,v,p)" value={p.fz} onChange={p.onFz} />
        </div>
        <div className="mt-3 space-y-3">
          <Slider label="Frequency / Morph p" value={p.pParam} min={0} max={4} step={0.01} onChange={p.onP} format={(v) => v.toFixed(2)} />
          <Slider label="Resolution" value={p.points} min={20000} max={250000} step={10000} onChange={p.onPoints} format={(v) => `${v / 1000}k`} />
          <Slider label="Resonance Hue" value={p.hue} min={0} max={359} onChange={p.onHue} />
        </div>
        <div className="mt-3 flex gap-2">
          <Btn tone="primary" className="w-full" onClick={p.onSimulate}>Simulate Acoustic Wave</Btn>
        </div>
        {p.err && <p className="mt-2 rounded-lg bg-rose-500/15 p-2 font-mono text-[11px] text-rose-200">{p.err}</p>}
      </Panel>
    </>
  );
}

// ---------------- Density (2D strange-attractor field) ----------------
export function DensityPanel(p: {
  densityPreset: string;
  onPick: (id: string) => void;
  fx: string; fy: string;
  onFx: (s: string) => void; onFy: (s: string) => void;
  a: number; b: number; c: number; d: number;
  onA: (n: number) => void; onB: (n: number) => void; onC: (n: number) => void; onD: (n: number) => void;
  steps: number; onSteps: (n: number) => void;
  hue: number; onHue: (n: number) => void;
  onSimulate: () => void;
  err: string | null;
}) {
  return (
    <>
      <Panel title="2D Strange-Attractor Fields">
        <p className="mb-2 text-[11px] leading-relaxed text-white/45">
          Iterated maps rendered flat & auto-framed as additive smoke — silk-like clouds, poster view.
        </p>
        <div className="grid grid-cols-2 gap-2">
          {(["clifford", "dejong", "svensson", "bedhead", "fractaldream", "hopalong", "tinkerbell", "gumowski"] as const).map((id) => {
            const name = ({
              clifford: "Clifford", dejong: "de Jong", svensson: "Svensson", bedhead: "Bedhead",
              fractaldream: "Fractal Dream", hopalong: "Hopalong", tinkerbell: "Tinkerbell", gumowski: "Gumowski–Mira"
            } as Record<string, string>)[id] || id;
            return <Btn key={id} active={p.densityPreset === id} onClick={() => p.onPick(id)}>{name}</Btn>;
          })}
        </div>
      </Panel>

      <Panel title="Write your own field">
        <p className="mb-2 text-[11px] leading-relaxed text-white/45">
          Iterated 2D map. Variables <code className="text-cyan-300">x, y, a, b, c, d, i</code>. Rewriting xₙ₊₁ / yₙ₊₁ reshapes the whole smoke live.
        </p>
        <div className="space-y-2">
          <Field label="xₙ₊₁" value={p.fx} onChange={p.onFx} />
          <Field label="yₙ₊₁" value={p.fy} onChange={p.onFy} />
        </div>
        <div className="mt-3 space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <Slider label="a" value={p.a} min={-4} max={4} step={0.01} onChange={p.onA} format={(v) => v.toFixed(2)} />
            <Slider label="b" value={p.b} min={-4} max={4} step={0.01} onChange={p.onB} format={(v) => v.toFixed(2)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Slider label="c" value={p.c} min={-4} max={4} step={0.01} onChange={p.onC} format={(v) => v.toFixed(2)} />
            <Slider label="d" value={p.d} min={-4} max={4} step={0.01} onChange={p.onD} format={(v) => v.toFixed(2)} />
          </div>
          <Slider label="Density" value={p.steps} min={100000} max={800000} step={50000} onChange={p.onSteps} format={(v) => `${v / 1000}k pts`} />
          <Slider label="Field Hue" value={p.hue} min={0} max={359} onChange={p.onHue} />
        </div>
        <div className="mt-3 flex gap-2">
          <Btn tone="primary" className="w-full" onClick={p.onSimulate}>Breathe Smoke</Btn>
        </div>
        {p.err && <p className="mt-2 rounded-lg bg-rose-500/15 p-2 font-mono text-[11px] text-rose-200">{p.err}</p>}
      </Panel>
    </>
  );
}

// ---------------- Curve (parametric line art) ----------------
export function CurvePanel(p: {
  curvePreset: string;
  onPick: (id: string) => void;
  fx: string; fy: string; fz: string;
  onFx: (s: string) => void; onFy: (s: string) => void; onFz: (s: string) => void;
  a: number; b: number;
  onA: (n: number) => void; onB: (n: number) => void;
  hue: number; onHue: (n: number) => void;
  flat: boolean;
  onSimulate: () => void;
  err: string | null;
}) {
  return (
    <>
      <Panel title="Parametric Line Art">
        <p className="mb-2 text-[11px] leading-relaxed text-white/45">
          A single {p.flat ? "flat" : "3D"} luminous thread with a hue gradient. For the {p.flat ? "2D curves use drag to pan & scroll/pinch to zoom. " : "3D knots, drag to orbit and reveal the braid. "}
          Parameter <code className="text-cyan-300">t ∈ [0,1]</code>.
        </p>
        <div className="grid grid-cols-2 gap-2">
          {(["rose", "maurer", "gielis", "butterfly", "spirograph", "harmonograph", "lissajous3d", "torusknot"] as const).map((id) => {
            const name = ({
              rose: "Rose", maurer: "Maurer Rose", gielis: "Superformula", butterfly: "Butterfly",
              spirograph: "Spirograph", harmonograph: "Harmonograph", lissajous3d: "Lissajous 3D", torusknot: "Torus Knot"
            } as Record<string, string>)[id] || id;
            return <Btn key={id} active={p.curvePreset === id} onClick={() => p.onPick(id)}>{name}</Btn>;
          })}
        </div>
      </Panel>

      <Panel title="Write your own curve">
        <p className="mb-2 text-[11px] leading-relaxed text-white/45">
          Parametric <code className="text-cyan-300">x(t)</code>, <code className="text-cyan-300">y(t)</code>, <code className="text-cyan-300">z(t)</code> with shape sliders <code className="text-cyan-300">a</code> & <code className="text-cyan-300">b</code>.
        </p>
        <div className="space-y-2">
          <Field label="x(t)" value={p.fx} onChange={p.onFx} />
          <Field label="y(t)" value={p.fy} onChange={p.onFy} />
          <Field label="z(t)" value={p.fz} onChange={p.onFz} />
        </div>
        <div className="mt-3 space-y-3">
          <Slider label="Shape a" value={p.a} min={0.1} max={20} step={0.1} onChange={p.onA} format={(v) => v.toFixed(2)} />
          <Slider label="Shape b" value={p.b} min={0.1} max={20} step={0.1} onChange={p.onB} format={(v) => v.toFixed(2)} />
          <Slider label="Thread Hue" value={p.hue} min={0} max={359} onChange={p.onHue} />
        </div>
        <div className="mt-3 flex gap-2">
          <Btn tone="primary" className="w-full" onClick={p.onSimulate}>Draw the Thread</Btn>
        </div>
        {p.err && <p className="mt-2 rounded-lg bg-rose-500/15 p-2 font-mono text-[11px] text-rose-200">{p.err}</p>}
      </Panel>
    </>
  );
}

// ---------------- Number field ----------------
export function FieldPanel(p: {
  nPreset: string;
  onPick: (id: string) => void;
  rExpr: string; tExpr: string; wExpr: string;
  onR: (s: string) => void; onT: (s: string) => void; onW: (s: string) => void;
  count: number; onCount: (n: number) => void;
  nP: number; onNP: (n: number) => void;
  hue: number; onHue: (n: number) => void;
  primesOnly: boolean; onPrimes: () => void;
  onPlot: () => void;
  err: string | null;
}) {
  return (
    <>
      <Panel title="Number Fields">
        <div className="grid grid-cols-2 gap-2">
          {(["primespiral", "sacks", "sackstwist", "sunflower", "logspiral", "rose", "primewave"] as const).map((id) => {
            const name = ({
              primespiral: "Prime Spiral", sacks: "Sacks", sackstwist: "Sacks Twist",
              sunflower: "Sunflower", logspiral: "Log Spiral", rose: "Rose", primewave: "Prime Wave"
            } as Record<string, string>)[id] || id;
            return <Btn key={id} active={p.nPreset === id} onClick={() => p.onPick(id)}>{name}</Btn>;
          })}
        </div>
      </Panel>

      <Panel title="Plot your own number art">
        <p className="mb-2 text-[11px] leading-relaxed text-white/45">
          Each number <code className="text-cyan-300">n</code> becomes a point at radius r(n), angle θ(n), height h(n). <code className="text-cyan-300">p</code> is the morph slider.
        </p>
        <div className="space-y-2">
          <Field label="radius r(n)" value={p.rExpr} onChange={p.onR} />
          <Field label="angle θ(n)" value={p.tExpr} onChange={p.onT} />
          <Field label="height h(n)" value={p.wExpr} onChange={p.onW} />
        </div>
        <div className="mt-3 space-y-3">
          <Slider label="Numbers up to" value={p.count} min={2000} max={200000} step={1000} onChange={p.onCount} format={(v) => `${v / 1000}k`} />
          <Slider label="Morph p" value={p.nP} min={0} max={2} step={0.01} onChange={p.onNP} format={(v) => v.toFixed(2)} />
          <Slider label="Hue" value={p.hue} min={0} max={359} onChange={p.onHue} />
        </div>
        <div className="mt-3 flex gap-2">
          <Btn tone="primary" className="flex-1" onClick={p.onPlot}>Plot</Btn>
          <Btn active={p.primesOnly} onClick={p.onPrimes}>{p.primesOnly ? "Primes only" : "All integers"}</Btn>
        </div>
        {p.err && <p className="mt-2 rounded-lg bg-rose-500/15 p-2 font-mono text-[11px] text-rose-200">{p.err}</p>}
      </Panel>
    </>
  );
}

// ---------------- Capture ----------------
export function CapturePanel(p: {
  snapshot: () => void;
  recording: boolean;
  recTime: number;
  onRecord: () => void;
  shots: Shot[];
}) {
  return (
    <Panel title="Capture the moment">
      <div className="space-y-2">
        <Btn tone="primary" className="w-full" onClick={p.snapshot}>◎ Capture frame (PNG)</Btn>
        <Btn tone={p.recording ? "danger" : "ghost"} className={`w-full ${p.recording ? "animate-pulse" : ""}`} onClick={p.onRecord}>
          {p.recording
            ? `■ Stop & save · ${String(Math.floor(p.recTime / 60)).padStart(2, "0")}:${String(p.recTime % 60).padStart(2, "0")}`
            : "● Record performance"}
        </Btn>
      </div>
      {p.shots.length > 0 && (
        <div className="mt-3 space-y-1.5">
          <div className="text-[10px] uppercase tracking-[0.18em] text-white/35">Recent captures</div>
          {p.shots.map((s) => (
            <a key={s.id} href={s.url} download={s.label} className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] p-1.5 text-[10px] text-white/60 hover:text-cyan-200">
              {s.kind === "png"
                ? <img src={s.url} alt="" className="h-8 w-12 rounded object-cover" />
                : <span className="flex h-8 w-12 items-center justify-center rounded bg-rose-500/20 text-rose-200">▶</span>}
              <span className="truncate">{s.kind === "png" ? "Still frame" : "Video clip"}</span>
            </a>
          ))}
        </div>
      )}
    </Panel>
  );
}

// ---------------- Sound ----------------
const SCALES = ["pentatonic", "lydian", "phrygian", "whole"];
export function SoundPanel(p: {
  muted: boolean;
  onMuted: () => void;
  scale: string;
  onScale: (s: string) => void;
  granularEnabled: boolean;
  onGranular: () => void;
  jamMode: boolean;
  onJam: () => void;
}) {
  return (
    <Panel title="Generative sound">
      <div className="space-y-2">
        <Btn className="w-full" active={!p.muted} onClick={p.onMuted}>
          {p.muted ? "🔇 Sound off" : "🔊 Sound on"}
        </Btn>
        <div className="flex flex-wrap gap-1.5">
          {SCALES.map((s) => (
            <Btn key={s} active={p.scale === s} onClick={() => p.onScale(s)}>{s}</Btn>
          ))}
        </div>
        <Btn className="w-full" active={p.granularEnabled} onClick={p.onGranular}>
          {p.granularEnabled ? "✨ Granular fractal synth ON" : "✨ Enable granular synth"}
        </Btn>
        <Btn className="w-full" active={p.jamMode} onClick={p.onJam}>
          {p.jamMode ? " Jam mode ON" : "🎵 Enable jam mode"}
        </Btn>
        <p className="text-[11px] leading-relaxed text-white/40">
          Every gesture is quantised into the chosen scale. Granular synth turns the fractal's escape-time field into a shimmering audio texture. Jam mode lets the instrument compose itself.
        </p>
      </div>
    </Panel>
  );
}

// ---------------- Session ----------------
export function SessionPanel(p: {
  onRandom: () => void;
  onReset: () => void;
  onHelp: () => void;
  onShare?: () => void;
  shareUrl?: string;
}) {
  return (
    <Panel title="Session">
      <div className="space-y-2">
        <Btn className="w-full" tone="primary" onClick={p.onRandom}>🎲 Surprise me</Btn>
        {p.onShare && (
          <Btn className="w-full" onClick={p.onShare}>
            🔗 {p.shareUrl ? "Link copied!" : "Share this moment"}
          </Btn>
        )}
        <Btn className="w-full" onClick={p.onReset}>↺ Reset view</Btn>
        <Btn className="w-full" onClick={p.onHelp}>? How to play</Btn>
      </div>
    </Panel>
  );
}
