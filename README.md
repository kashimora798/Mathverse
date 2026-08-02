# Mathverse — The Uncomputable Instrument

> **Hack the Arts** — living mathematics, played like an instrument.

Mathverse turns famous equations — fractals, strange attractors, acoustic wave functions, prime-number spirals — into a real-time WebGL visual instrument with its own generative sound engine. Nothing is pre-rendered: every fractal, curve, and particle field is computed live on the GPU or CPU from the underlying math, and every interaction (dragging, zooming, pressing a key) reshapes the equation and plays a note at the same time.

## What it does

Seven mathematical "realms," each with its own control panel, color accent, and set of built-in presets pulled from real discovered systems (with the mathematician and year credited where known):

| Realm | Presets | What's rendering |
|---|---|---|
| ❋ **Fractal** | 19 | Mandelbrot, Burning Ship, Nova, Pickover Biomorph and more — complex-plane iteration compiled live into GLSL, with pan/zoom and Julia-set diving |
| ∞ **Attractor** | 16 | Lorenz, Aizawa, Chen, Halvorsen, Sprott, Lü and more — 3D strange attractors integrated step-by-step (RK2) into glowing velocity fields |
| ✨ **Cosmic Nebula** | 9 | Clifford Pickover, Peter de Jong, Gumowski–Mira, Svensson Flame, Hopalong, Ikeda — millions of iterated points forming cosmic silk |
| 〰 **Density Field** | 8 | 2D strange-attractor fields rendered flat as additive "smoke," up to 800k points, auto-framed and poster-ready |
| 🫧 **Cymatics** | 6 | Chladni vibrating plates, circular drum Bessel rings, hydrogen orbitals, 3D torus knots |
| ∿ **Curve** | 8 | Maurer rose, Gielis superformula, Fay's butterfly, spirograph, harmonograph, Lissajous — a single luminous parametric thread |
| # **Number Field** | 7 | Sacks spirals, golden sunflower phyllotaxis, prime-coordinate fields |

**73 presets total**, and every one of them has live-editable parameters — the math isn't just a picture, it's an equation you can retune in real time and hear change.

## How it works

- **Rendering** — [Three.js](https://threejs.org) drives a WebGL scene. Fractals run as a custom GLSL fragment shader compiled on the fly: the app takes the user's formula (e.g. `cmul(z,z) + c`), validates it, and injects it into a shader template (`src/engine/shader.ts`) that includes hand-written complex-number helper functions (`cmul`, `cdiv`, `cpow`, `csin`, `ccos`, …). Everything else (attractors, nebulae, density fields, curves) is computed as point geometry on the CPU each time parameters change.
- **Custom math parser** — user-typed expressions for number fields and curves (e.g. `sin(n*0.01)*20`) are parsed and compiled into real JS functions by a small hand-rolled expression compiler (`src/lib/expr.ts`) — no `eval`, just a tokenizer + recursive-descent parser supporting the usual functions, constants (`pi`, `e`, `tau`), and operators.
- **Audio** — a custom synth (`src/engine/audio.ts`) built directly on the Web Audio API, with four scales (pentatonic, lydian, phrygian, whole-tone). Every visual gesture — panning, morphing a parameter, striking a keyboard note — triggers a corresponding tone, so the visual and audio layers are always in sync rather than two separate systems layered together.
- **Granular fractal synthesis** — when enabled, the current fractal's escape-time values are sampled into a buffer and played back as grains, turning the fractal's own numeric texture into a sound texture.
- **Auto-Composing Jam Mode** — the instrument can play itself: it fires notes on a randomized interval, slowly modulates the active system's parameters, and rotates presets every 20–40 seconds, generating an unattended audiovisual performance.

## Playing it like an instrument

The whole thing is designed to be played from the keyboard, not just clicked:

| Keys | Action |
|---|---|
| `A S D F G H J K L` | Nine playable notes — each one also reshapes the active system (morphs the Julia constant, reseeds the attractor, retunes the wave) |
| `1`–`9` | Jump to a parameter-depth preset (iteration count, integration step, point density) |
| `Space` | 🎲 Surprise Me — roll a brand-new random universe across all seven realms |
| `↑ ↓ ← →` | Pan the fractal plane |
| `+` / `-` | Zoom in / out |
| `Z` | Capture a still frame (PNG) |
| `R` | Start/stop recording a video clip (WebM, with live audio) |
| `M` | Mute |
| `/` | Open the in-app help overlay |

## Capture & sharing

- **Snapshot** — exports the current canvas as a PNG.
- **Record** — captures a WebM video clip of the live visual *and* the live audio performance together via `MediaRecorder`.
- **Share via URL** — the entire current state (mode, preset, every slider value) is base64-encoded into the URL hash, so a link alone reproduces the exact scene someone was looking at, with no backend involved.

## Tech stack

- **React 19** + **TypeScript**, built with **Vite 7**
- **Three.js** for WebGL rendering, custom **GLSL** shaders for the fractal engine
- **Tailwind CSS 4** for the UI layer
- **Web Audio API** for the synth engine (no external audio libraries)
- `vite-plugin-singlefile` — the production build can be bundled into a single self-contained HTML file, useful for hackathon judging environments with no server
- No backend, no API keys, no database — the entire experience runs client-side

## Project structure

```
src/
├── App.tsx                 # Top-level state, keyboard bindings, layout
├── engine/
│   ├── Engine.ts            # Three.js scene setup, per-mode builders (attractor/nebula/density/curve/cymatics/field), recording, snapshot
│   ├── shader.ts            # GLSL fragment shader template + complex-number helper functions
│   └── audio.ts             # Web Audio synth: scales, granular synthesis, tone generation
├── lib/
│   ├── expr.ts               # Safe math expression tokenizer/parser/compiler (no eval)
│   └── presets.ts            # All 73 presets across the 7 realms, with provenance (discoverer, year, story)
├── components/
│   ├── panels.tsx            # Per-mode control panels (Fractal, Attractor, Nebula, Density, Curve, Cymatics, Field, Capture, Sound, Session)
│   └── ui.tsx                # Shared UI primitives (buttons, etc.)
└── utils/
    └── cn.ts                 # Tailwind class-merging helper
```

## Getting started

```bash
# Install dependencies
npm install

# Start the dev server
npm run dev

# Production build (bundles to a single HTML file via vite-plugin-singlefile)
npm run build

# Preview the production build locally
npm run preview
```

No environment variables, no database, no API keys required — it's a fully client-side app.

## Credits

Every preset in `src/lib/presets.ts` that has a known discoverer is credited in place — Benoît Mandelbrot, Edward Lorenz, Ernst Chladni, Clifford Pickover, and others whose equations this instrument is built on top of. All implementations here are original code; the underlying mathematics belongs to its discoverers.
