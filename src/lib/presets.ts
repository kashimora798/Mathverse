export type FractalPreset = {
  id: string;
  name: string;
  formula: string; // GLSL expression producing next z (vec2), given z, c, p, t
  math: string;
  center: [number, number];
  zoom: number;
  iter: number;
  discoveredBy?: string;
  year?: number;
  story?: string;
};

export const FRACTALS: FractalPreset[] = [
  {
    id: "mandelbrot",
    name: "Mandelbrot",
    formula: "cmul(z,z) + c",
    math: "zₙ₊₁ = zₙ² + c",
    center: [-0.6, 0],
    zoom: 0.6,
    iter: 300,
    discoveredBy: "Benoît Mandelbrot",
    year: 1980,
    story: "IBM's fractal pioneer discovered this infinite complexity in the simplest of equations. The set's boundary has dimension 2 — more than a line, less than a plane.",
  },
  {
    id: "burningship",
    name: "Burning Ship",
    formula: "cmul(abs(z),abs(z)) + c",
    math: "zₙ₊₁ = (|Re z| + i|Im z|)² + c",
    center: [-0.5, -0.5],
    zoom: 0.9,
    iter: 300,
  },
  {
    id: "tricorn",
    name: "Tricorn / Mandelbar",
    formula: "cmul(conj(z),conj(z)) + c",
    math: "zₙ₊₁ = z̄ₙ² + c",
    center: [-0.2, 0],
    zoom: 0.7,
    iter: 250,
  },
  {
    id: "multibrot",
    name: "Multibrot",
    formula: "cpow(z, 2.0 + p*4.0) + c",
    math: "zₙ₊₁ = zₙᵖ + c",
    center: [0, 0],
    zoom: 0.7,
    iter: 260,
  },
  {
    id: "cubic",
    name: "Cubic",
    formula: "cpow(z, 3.0) + c",
    math: "zₙ₊₁ = zₙ³ + c",
    center: [0, 0],
    zoom: 0.7,
    iter: 240,
  },
  {
    id: "quartic",
    name: "Quartic",
    formula: "cpow(z, 4.0) + c",
    math: "zₙ₊₁ = zₙ⁴ + c",
    center: [0, 0],
    zoom: 0.6,
    iter: 240,
  },
  {
    id: "quintic",
    name: "Quintic Star",
    formula: "cpow(z, 5.0) + c",
    math: "zₙ₊₁ = zₙ⁵ + c",
    center: [0, 0],
    zoom: 0.55,
    iter: 240,
  },
  {
    id: "lambda",
    name: "Lambda",
    formula: "cmul(c, cmul(z, vec2(1.0, 0.0) - z))",
    math: "zₙ₊₁ = λ·zₙ(1 − zₙ)",
    center: [0.3, 0],
    zoom: 1.4,
    iter: 220,
  },
  {
    id: "celtic",
    name: "Celtic",
    formula: "vec2(abs(z.x*z.x - z.y*z.y), 2.0*z.x*z.y) + c",
    math: "zₙ₊₁ = |Re zₙ²| + i·Im zₙ² + c",
    center: [-0.4, 0],
    zoom: 0.8,
    iter: 300,
  },
  {
    id: "perpendicular",
    name: "Perp. Ship",
    formula: "cmul(vec2(abs(z.x), -z.y), vec2(abs(z.x), -z.y)) + c",
    math: "zₙ₊₁ = (|Re zₙ| − i·Im zₙ)² + c",
    center: [-0.5, -0.5],
    zoom: 0.9,
    iter: 300,
  },
  {
    id: "buffalo",
    name: "Buffalo",
    formula: "cmul(vec2(abs(z.x), -abs(z.y)), vec2(abs(z.x), -abs(z.y))) + c",
    math: "zₙ₊₁ = (|Re zₙ| − i|Im zₙ|)² + c",
    center: [-0.5, -0.5],
    zoom: 0.9,
    iter: 300,
  },
  {
    id: "bird",
    name: "Bird of Prey",
    formula: "cmul(vec2(-abs(z.x), abs(z.y)), vec2(-abs(z.x), abs(z.y))) + c",
    math: "zₙ₊₁ = (−|Re z| + i|Im z|)² + c",
    center: [-0.4, 0],
    zoom: 0.75,
    iter: 260,
  },
  {
    id: "phoenix",
    name: "Phoenix",
    formula: "cmul(z,z) + c + p * 0.6 * zprev",
    math: "zₙ₊₁ = zₙ² + c + p·zₙ₋₁",
    center: [0, 0],
    zoom: 0.7,
    iter: 260,
  },
  {
    id: "nova",
    name: "Nova (Newton)",
    formula: "z - cdiv(cmul(cmul(z,z),z) - vec2(1.0,0.0), 3.0*cmul(z,z)) + c",
    math: "zₙ₊₁ = zₙ − (zₙ³−1)/(3zₙ²) + c",
    center: [0, 0],
    zoom: 1.2,
    iter: 200,
  },
  {
    id: "magnet",
    name: "Magnet I",
    formula: "cmul(cdiv(cmul(z,z) + c - vec2(1.0,0.0), 2.0*z + c - vec2(2.0,0.0)), cdiv(cmul(z,z) + c - vec2(1.0,0.0), 2.0*z + c - vec2(2.0,0.0)))",
    math: "zₙ₊₁ = ((z²+c−1)/(2z+c−2))²",
    center: [0.5, 0],
    zoom: 0.5,
    iter: 180,
  },
  {
    id: "sine",
    name: "Complex Sine",
    formula: "cmul(c, csin(z))",
    math: "zₙ₊₁ = c·sin(zₙ)",
    center: [0, 0],
    zoom: 0.25,
    iter: 120,
  },
  {
    id: "spider",
    name: "Spider",
    formula: "cmul(z,z) + c",
    math: "zₙ₊₁ = zₙ² + cₙ,  cₙ₊₁ = cₙ/2 + zₙ₊₁",
    center: [0, 0],
    zoom: 0.6,
    iter: 260,
  },
  {
    id: "biomorph",
    name: "Pickover Biomorph",
    formula: "csin(z) + cexp(z) + c",
    math: "zₙ₊₁ = sin(zₙ) + eᶻⁿ + c",
    center: [0, 0],
    zoom: 0.4,
    iter: 100,
  },
  {
    id: "feather",
    name: "Feather",
    formula: "cdiv(z, cmul(z,z) + c)",
    math: "zₙ₊₁ = zₙ / (zₙ² + c)",
    center: [0, 0],
    zoom: 0.5,
    iter: 180,
  },
];

export type AttractorPreset = {
  id: string;
  name: string;
  dx: string;
  dy: string;
  dz: string;
  start: [number, number, number];
  dt: number;
  note: string;
  discoveredBy?: string;
  year?: number;
  story?: string;
};

export const ATTRACTORS: AttractorPreset[] = [
  {
    id: "lorenz",
    name: "Lorenz",
    dx: "10*(y - x)",
    dy: "x*(28 - z) - y",
    dz: "x*y - (8/3)*z",
    start: [0.1, 0, 0],
    dt: 0.005,
    note: "The butterfly. Weather that never repeats.",
    discoveredBy: "Edward Lorenz",
    year: 1963,
    story: "MIT meteorologist discovered chaos while modeling weather. A rounding error in his simulation revealed that tiny changes produce wildly different outcomes — the butterfly effect.",
  },
  {
    id: "aizawa",
    name: "Aizawa",
    dx: "(z - 0.7)*x - 3.5*y",
    dy: "3.5*x + (z - 0.7)*y",
    dz: "0.6 + 0.95*z - (z^3)/3 - (x^2 + y^2)*(1 + 0.25*z) + 0.1*z*x^3",
    start: [0.1, 0, 0],
    dt: 0.01,
    note: "A torus that keeps turning itself inside out.",
    discoveredBy: "Toshio Aizawa",
    year: 1992,
    story: "Japanese physicist studying turbulent flows discovered this toroidal attractor — a surface that continuously folds through itself in three dimensions.",
  },
  {
    id: "chen",
    name: "Chen",
    dx: "35*(y - x)",
    dy: "-7*x - x*z + 28*y",
    dz: "x*y - 3*z",
    start: [-10, 0, 37],
    dt: 0.002,
    note: "Lorenz's wilder cousin.",
  },
  {
    id: "chenlee",
    name: "Chen–Lee",
    dx: "5*x - y*z",
    dy: "-10*y + x*z",
    dz: "-0.38*z + x*y/3",
    start: [1, 1, 1],
    dt: 0.005,
    note: "Hyperchaos from just three quadratic terms.",
  },
  {
    id: "rossler",
    name: "Rössler",
    dx: "-y - z",
    dy: "x + 0.2*y",
    dz: "0.2 + z*(x - 5.7)",
    start: [1, 1, 1],
    dt: 0.01,
    note: "A single spiralling band folding onto itself.",
  },
  {
    id: "thomas",
    name: "Thomas",
    dx: "sin(y) - 0.19*x",
    dy: "sin(z) - 0.19*y",
    dz: "sin(x) - 0.19*z",
    start: [1.1, 1.1, -0.01],
    dt: 0.02,
    note: "Cyclically symmetric — a knot with no beginning.",
    discoveredBy: "René Thomas",
    year: 1999,
    story: "Belgian physicist designed this as the simplest possible chaotic system with full rotational symmetry — every axis looks identical, yet the motion never repeats.",
  },
  {
    id: "halvorsen",
    name: "Halvorsen",
    dx: "-1.89*x - 4*y - 4*z - y^2",
    dy: "-1.89*y - 4*z - 4*x - z^2",
    dz: "-1.89*z - 4*x - 4*y - x^2",
    start: [-1.48, -1.51, 2.04],
    dt: 0.005,
    note: "Three-fold rotational symmetry.",
  },
  {
    id: "dadras",
    name: "Dadras",
    dx: "y - 3*x + 2.7*y*z",
    dy: "1.7*y - x*z + z",
    dz: "2*x*y - 9*z",
    start: [1.1, 2.1, -2],
    dt: 0.006,
    note: "Four-scroll chaos.",
  },
  {
    id: "rabinovich",
    name: "Rabinovich–Fabrikant",
    dx: "y*(z - 1 + x^2) + 0.1*x",
    dy: "x*(3*z + 1 - x^2) + 0.1*y",
    dz: "-2*z*(0.14 + x*y)",
    start: [1, 1, 1],
    dt: 0.002,
    note: "Modulation instability of waves — water that breaks chaotically.",
  },
  {
    id: "lorenz83",
    name: "Lorenz '83",
    dx: "-0.95*x - y^2 - z^2 + 4.5885",
    dy: "-y + x*y - 7.91*x*z + 4.66",
    dz: "-z + 7.91*x*y + x*z",
    start: [0.5, 0.5, 0.5],
    dt: 0.01,
    note: "Lorenz's 1983 atmosphere — slow weather in fast turbulence.",
  },
  {
    id: "sprott",
    name: "Sprott",
    dx: "y + 2.07*x*y + x*z",
    dy: "1 - 1.79*x^2 + y*z",
    dz: "x - x^2 - y^2",
    start: [1, 1, 1],
    dt: 0.005,
    note: "One of Sprott's simplest chaotic flows.",
  },
  {
    id: "threescroll",
    name: "Three-Scroll",
    dx: "32.48*(y - x) + 0.13*x*z",
    dy: "45.84*x - x*z + 14.7*y",
    dz: "1.18*z + x*y - 0.57*x^2",
    start: [1, 1, 1],
    dt: 0.001,
    note: "A unified system that folds three scrolls into one knot.",
  },
  {
    id: "fourwing",
    name: "Four-Wing",
    dx: "0.2*x + y*z",
    dy: "0.01*x - 0.4*y - x*z",
    dz: "-z - x*y",
    start: [1, 1, 1],
    dt: 0.02,
    note: "A butterfly with two extra wings.",
  },
  {
    id: "nose",
    name: "Nosé–Hoover",
    dx: "y",
    dy: "-x + y*z",
    dz: "1.5 - y^2",
    start: [1, 0, 0],
    dt: 0.01,
    note: "Thermostatted particle, forever unsettled.",
  },
  {
    id: "burkeshaw",
    name: "Burke–Shaw",
    dx: "-10*(x + y)",
    dy: "-y - 10*x*z",
    dz: "10*x*y + 4.272",
    start: [0.1, 0, 0],
    dt: 0.003,
    note: "Inverted flow with turbulent limit cycles.",
  },
  {
    id: "lu",
    name: "Lü System",
    dx: "36*(y - x)",
    dy: "-x*z + 20*y",
    dz: "x*y - 3*z",
    start: [1, 1, 1],
    dt: 0.002,
    note: "The bridge between Lorenz and Chen chaotic regimes.",
  },
];

export type NebulaPreset = {
  id: string;
  name: string;
  fx: string; // x_next as f(x, y, a, b, c, d, p, i)
  fy: string; // y_next as f(x, y, a, b, c, d, p, i)
  fz?: string;
  a: number;
  b: number;
  c: number;
  d: number;
  note: string;
};

export const NEBULAE: NebulaPreset[] = [
  {
    id: "clifford",
    name: "Clifford Pickover",
    fx: "sin(a*y) + c*cos(a*x)",
    fy: "sin(b*x) + d*cos(b*y)",
    fz: "sin(a*x + b*y)*1.5",
    a: -1.4,
    b: 1.6,
    c: 1.0,
    d: 0.7,
    note: "Clifford A. Pickover's smoky galactic silk.",
  },
  {
    id: "dejong",
    name: "Peter de Jong",
    fx: "sin(a*y) - cos(b*x)",
    fy: "sin(c*x) - cos(d*y)",
    fz: "cos(a*x - d*y)*1.2",
    a: 1.4,
    b: -2.3,
    c: 2.4,
    d: -2.1,
    note: "Woven cosmic lace discovered in 1987.",
  },
  {
    id: "gumowski",
    name: "Gumowski–Mira",
    fx: "b*y + a*x + (1-a)*2*x*x/(1+x*x)",
    fy: "(a*x + (1-a)*2*x*x/(1+x*x)) - x",
    fz: "sin(x*0.5)*cos(y*0.5)*3",
    a: 0.008,
    b: 0.999,
    c: 1.0,
    d: 1.0,
    note: "CERN sub-atomic particle collision trajectories.",
  },
  {
    id: "svensson",
    name: "Svensson Flame",
    fx: "d*sin(a*x) - sin(b*y)",
    fy: "c*cos(a*x) + cos(b*y)",
    fz: "sin(c*x)*1.4",
    a: 1.4,
    b: 1.56,
    c: 1.4,
    d: -6.56,
    note: "Curving energetic flames and filaments.",
  },
  {
    id: "bedhead",
    name: "Bedhead Swirl",
    fx: "sin(x/b) + c*sin(y/b)",
    fy: "cos(x/a) + d*cos(y/a)",
    fz: "sin(x*y*0.1)*2",
    a: -0.81,
    b: -0.92,
    c: -0.05,
    d: 0.74,
    note: "Pickover's turbulent tangled swirl.",
  },
  {
    id: "hopalong",
    name: "Hopalong / Martin",
    fx: "y - sign(x)*sqrt(abs(b*x - c))",
    fy: "a - x",
    fz: "sin(y*0.05)*10",
    a: 2.0,
    b: 1.0,
    c: 0.0,
    d: 0.0,
    note: "Barry Martin's chaotic hop-along attractor (1986).",
  },
  {
    id: "fractaldream",
    name: "Fractal Dream",
    fx: "sin(y*b) + c*sin(x*b)",
    fy: "sin(x*a) + d*sin(y*a)",
    fz: "cos(a*x + b*y)*1.2",
    a: 1.2,
    b: -1.3,
    c: 0.7,
    d: 1.0,
    note: "Pickover's Fractal Dream — layered luminous veils that never quite settle.",
  },
  {
    id: "tinkerbell",
    name: "Tinkerbell",
    fx: "x*x - y*y + a*x + b*y",
    fy: "2*x*y + c*x + d*y",
    fz: "(x*x + y*y)*0.5 - 2",
    a: 0.9,
    b: -0.6013,
    c: 2.0,
    d: 0.5,
    note: "A 2D polynomial mapping with ethereal wings.",
  },
  {
    id: "ikeda",
    name: "Ikeda Ring",
    fx: "1 + 0.9*(x*cos(0.4 - 6.0/(1+x*x+y*y)) - y*sin(0.4 - 6.0/(1+x*x+y*y)))",
    fy: "0.9*(x*sin(0.4 - 6.0/(1+x*x+y*y)) + y*cos(0.4 - 6.0/(1+x*x+y*y)))",
    fz: "sin(x*2)*cos(y*2)*1.2",
    a: 0.4,
    b: 0.9,
    c: 6.0,
    d: 1.0,
    note: "Ikeda's ring cavity — light looping through a nonlinear crystal, scattering into feathers.",
  },
];

export type DensityPreset = {
  id: string;
  name: string;
  fx: string;
  fy: string;
  a: number;
  b: number;
  c: number;
  d: number;
  note: string;
};

// Reused iterated maps — Density mode renders these flat & auto-framed as smoke.
export const DENSITY_PRESETS: DensityPreset[] = [
  {
    id: "clifford", name: "Clifford",
    fx: "sin(a*y) + c*cos(a*x)", fy: "sin(b*x) + d*cos(b*y)",
    a: -1.4, b: 1.6, c: 1.0, d: 0.7,
    note: "Clifford A. Pickover's smoky galactic silk.",
  },
  {
    id: "dejong", name: "Peter de Jong",
    fx: "sin(a*y) - cos(b*x)", fy: "sin(c*x) - cos(d*y)",
    a: 1.4, b: -2.3, c: 2.4, d: -2.1,
    note: "Woven cosmic lace discovered in 1987.",
  },
  {
    id: "svensson", name: "Svensson",
    fx: "d*sin(a*x) - sin(b*y)", fy: "c*cos(a*x) + cos(b*y)",
    a: 1.4, b: 1.56, c: 1.4, d: -6.56,
    note: "Johnny Svensson's curving energetic flames.",
  },
  {
    id: "bedhead", name: "Bedhead",
    fx: "sin(x/b) + c*sin(y/b)", fy: "cos(x/a) + d*cos(y/a)",
    a: -0.81, b: -0.92, c: -0.05, d: 0.74,
    note: "Pickover's turbulent tangled swirl.",
  },
  {
    id: "fractaldream", name: "Fractal Dream",
    fx: "sin(y*b) + c*sin(x*b)", fy: "sin(x*a) + d*sin(y*a)",
    a: 1.2, b: -1.3, c: 0.7, d: 1.0,
    note: "Layered luminous veils from Chaos in Wonderland.",
  },
  {
    id: "hopalong", name: "Hopalong",
    fx: "y - sign(x)*sqrt(abs(b*x - c))", fy: "a - x",
    a: 2.0, b: 1.0, c: 0.0, d: 0.0,
    note: "Barry Martin's chaotic hop-along attractor (1986).",
  },
  {
    id: "tinkerbell", name: "Tinkerbell",
    fx: "x*x - y*y + a*x + b*y", fy: "2*x*y + c*x + d*y",
    a: 0.9, b: -0.6013, c: 2.0, d: 0.5,
    note: "Ethereal polynomial wings.",
  },
  {
    id: "gumowski", name: "Gumowski–Mira",
    fx: "b*y + a*x + (1-a)*2*x*x/(1+x*x)", fy: "(a*x + (1-a)*2*x*x/(1+x*x)) - x",
    a: 0.008, b: 0.999, c: 1.0, d: 1.0,
    note: "CERN sub-atomic particle collision trajectories.",
  },
];

export type CurvePreset = {
  id: string;
  name: string;
  fx: string; // as f(t, a, b, c, d, i), t ∈ [0,1]
  fy: string;
  fz: string;
  a: number;
  b: number;
  segments: number;
  flat: boolean; // 2D flat poster vs orbitable 3D knot
  note: string;
};

export const CURVES: CurvePreset[] = [
  {
    id: "rose",
    name: "Rose Curve",
    fx: "cos(t*6.28318*b)*sin(a*t*6.28318*b)*60",
    fy: "sin(t*6.28318*b)*sin(a*t*6.28318*b)*60",
    fz: "0",
    a: 5, b: 1, segments: 9000, flat: true,
    note: "The classical rhodonea r = sin(a·θ), traced by a single thread.",
  },
  {
    id: "maurer",
    name: "Maurer Rose",
    fx: "sin(a*floor(t*360)*b*0.0174533)*cos(floor(t*360)*b*0.0174533)*60",
    fy: "sin(a*floor(t*360)*b*0.0174533)*sin(floor(t*360)*b*0.0174533)*60",
    fz: "0",
    a: 6, b: 71, segments: 9000, flat: true,
    note: "A rose sampled in regular angle jumps — the webbing IS the art (Maurer, 1987).",
  },
  {
    id: "gielis",
    name: "Gielis Superformula",
    fx: "cos(t*6.28318)*pow(pow(abs(cos(b*t*6.28318/4)),a)+pow(abs(sin(b*t*6.28318/4)),a), -1/a)*70",
    fy: "sin(t*6.28318)*pow(pow(abs(cos(b*t*6.28318/4)),a)+pow(abs(sin(b*t*6.28318/4)),a), -1/a)*70",
    fz: "0",
    a: 3, b: 5, segments: 9000, flat: true,
    note: "One formula that grows every flower and starfish shell (Johan Gielis, 2003).",
  },
  {
    id: "butterfly",
    name: "Butterfly Curve",
    fx: "sin(t*12*3.14159)*(exp(cos(t*12*3.14159))-2*cos(4*t*12*3.14159)-pow(sin(t*12*3.14159/12),5))*16",
    fy: "cos(t*12*3.14159)*(exp(cos(t*12*3.14159))-2*cos(4*t*12*3.14159)-pow(sin(t*12*3.14159/12),5))*16",
    fz: "0",
    a: 1, b: 1, segments: 12000, flat: true,
    note: "Temple Fay's transcendental butterfly (1989).",
  },
  {
    id: "spirograph",
    name: "Spirograph (Hypotrochoid)",
    fx: "(a-3)*cos(t*6.28318) + b*cos(((a-3)/3)*t*6.28318)",
    fy: "(a-3)*sin(t*6.28318) - b*sin(((a-3)/3)*t*6.28318)",
    fz: "0",
    a: 27, b: 12, segments: 12000, flat: true,
    note: "A pen rolling a small circle inside a big one — gear teeth in disguise.",
  },
  {
    id: "harmonograph",
    name: "3D Harmonograph",
    fx: "sin(a*t*6.28318 + 0.5)*exp(-t*2.2)*60*0.6",
    fy: "sin((a+0.011)*t*6.28318)*exp(-t*1.9)*0.6",
    fz: "sin(b*t*6.28318 + 1.2)*exp(-t*2.2)*60*0.6",
    a: 2.01, b: 2.53, segments: 12000, flat: false,
    note: "Three swinging pendulums drawing a dying, fading knot.",
  },
  {
    id: "lissajous3d",
    name: "3D Lissajous Knot",
    fx: "cos(a*t*6.28318)*70",
    fy: "sin(b*t*6.28318)*70",
    fz: "sin((a*0.7 + b*0.3)*t*6.28318)*30",
    a: 2.0, b: 3.0, segments: 14000, flat: false,
    note: "Two crossed vibrations in 3D — a braid of sound.",
  },
  {
    id: "torusknot",
    name: "Torus Knot (p,q)",
    fx: "cos(a*t*6.28318)*(3+cos(b*t*6.28318))*8",
    fy: "sin(a*t*6.28318)*(3+cos(b*t*6.28318))*8",
    fz: "sin(b*t*6.28318)*8",
    a: 3.0, b: 5.0, segments: 14000, flat: false,
    note: "A single thread wound p times around, q times through a torus.",
  },
];

export type CymaticsPreset = {
  id: string;
  name: string;
  fx: string; // x as f(u, v, p, t)
  fy: string; // y as f(u, v, p, t)
  fz: string; // z as f(u, v, p, t)
  note: string;
};

export const CYMATICS: CymaticsPreset[] = [
  {
    id: "chladnisquare",
    name: "Chladni Plate",
    fx: "u*35",
    fy: "(sin(3*pi*u)*sin(5*pi*v) - sin(5*pi*u)*sin(3*pi*v)*(1+p))*14",
    fz: "v*35",
    note: "Nodal lines on a vibrating square plate (Ernst Chladni, 1787).",
  },
  {
    id: "chladnibessel",
    name: "Circular Drum Modes",
    fx: "u*cos(v*2*pi)*35",
    fy: "(cos(3*v*2*pi) * sin(u*12*(1+p)))*12",
    fz: "u*sin(v*2*pi)*35",
    note: "Bessel standing waves on a circular acoustic membrane.",
  },
  {
    id: "orbital",
    name: "Hydrogen Orbital Ψ₃₂₀",
    fx: "u*cos(v*2*pi)*30",
    fy: "((3*cos(u*pi)^2 - 1) * exp(-u*1.8*(1+p)) * 40)",
    fz: "u*sin(v*2*pi)*30",
    note: "Quantum probability density of the electron around a proton.",
  },
  {
    id: "torusknot",
    name: "Torus Knot (3,5)",
    fx: "(25 + 10*cos(5*u*2*pi))*cos(3*u*2*pi)",
    fy: "10*sin(5*u*2*pi)*(1 + 0.5*p)",
    fz: "(25 + 10*cos(5*u*2*pi))*sin(3*u*2*pi)",
    note: "A continuous loop wound 3 times long. and 5 times merid.",
  },
  {
    id: "harmonograph",
    name: "3D Harmonograph",
    fx: "sin(2.01*u*20 + p)*exp(-u*0.1)*35",
    fy: "sin(3.00*u*20 + 0.5)*exp(-u*0.1)*35",
    fz: "sin(4.02*u*20 + 1.2)*exp(-u*0.1)*35",
    note: "Triple compound pendulum mechanical drawing.",
  },
  {
    id: "cinquefoil",
    name: "Cinquefoil Knot (2,5)",
    fx: "(28 + 12*cos(5*u*2*pi))*cos(2*u*2*pi)",
    fy: "14*sin(5*u*2*pi)",
    fz: "(28 + 12*cos(5*u*2*pi))*sin(2*u*2*pi)",
    note: "Solomon's seal knot in 3D Euclidean space.",
  },
];

export type NumberFieldPreset = {
  id: string;
  name: string;
  expr: string; // r as f(n, p, t)
  angle: string; // theta as f(n, p, t)
  note: string;
};

export const NUMBER_FIELDS: NumberFieldPreset[] = [
  {
    id: "primespiral",
    name: "Prime Polar Spiral",
    expr: "n",
    angle: "n",
    note: "Primes in polar coordinates (r=p, θ=p) — Galactic spokes from nothing but division.",
  },
  {
    id: "sacks",
    name: "Sacks Spiral",
    expr: "sqrt(n)*14",
    angle: "2*pi*sqrt(n)",
    note: "Euler's polynomials become curving rays.",
  },
  {
    id: "sackstwist",
    name: "Sacks Twist",
    expr: "sqrt(n)*14",
    angle: "2*pi*sqrt(n) + 2*p",
    note: "The Sacks spiral, slowly unwound by the morph parameter p.",
  },
  {
    id: "sunflower",
    name: "Golden Sunflower",
    expr: "sqrt(n)*11",
    angle: "n*2.399963229728653",
    note: "Phyllotaxis: the golden angle packs seeds perfectly.",
  },
  {
    id: "logspiral",
    name: "Log Spiral",
    expr: "exp(n*0.0015)",
    angle: "n*0.02",
    note: "Primes on a logarithmic spiral — growth by constant ratio.",
  },
  {
    id: "rose",
    name: "Polar Rose",
    expr: "240*sin(n*0.004*(1 + 2*p))",
    angle: "n*0.017",
    note: "A rhodonea curve; p morphs the petal count.",
  },
  {
    id: "primewave",
    name: "Prime Wave",
    expr: "n*0.02*(1 + 0.5*sin(n*0.01))",
    angle: "n*0.017 + p",
    note: "A spiral whose radius breathes like a sine wave.",
  },
];
