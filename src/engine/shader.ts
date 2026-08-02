export const VERT = `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position,1.0); }
`;

export const HELPERS = `
vec2 cmul(vec2 a, vec2 b){ return vec2(a.x*b.x - a.y*b.y, a.x*b.y + a.y*b.x); }
vec2 cdiv(vec2 a, vec2 b){ float d = dot(b,b) + 1e-12; return vec2(a.x*b.x + a.y*b.y, a.y*b.x - a.x*b.y)/d; }
vec2 conj(vec2 a){ return vec2(a.x, -a.y); }
float carg(vec2 a){ return atan(a.y, a.x); }
vec2 cexp(vec2 a){ return exp(a.x)*vec2(cos(a.y), sin(a.y)); }
vec2 clog(vec2 a){ return vec2(log(length(a)+1e-12), carg(a)); }
vec2 cpow(vec2 a, float n){ float r = pow(length(a)+1e-12, n); float t = carg(a)*n; return r*vec2(cos(t), sin(t)); }
vec2 csin(vec2 a){ return vec2(sin(a.x)*cosh(a.y), cos(a.x)*sinh(a.y)); }
vec2 ccos(vec2 a){ return vec2(cos(a.x)*cosh(a.y), -sin(a.x)*sinh(a.y)); }
vec2 csqrt(vec2 a){ return cpow(a, 0.5); }
`;

export function buildFragment(formula: string, spider = false): string {
  return `precision highp float;
varying vec2 vUv;
uniform float u_time;
uniform float u_zoom;
uniform vec2 u_center;
uniform vec2 u_resolution;
uniform float u_maxIter;
uniform int u_trapType;
uniform vec2 u_julia;
uniform float u_mode;
uniform float u_p;
uniform float u_paletteShift;
uniform float u_paletteId;
uniform float u_glow;
${HELPERS}

vec3 palette(float t){
  t = fract(t + u_paletteShift);
  vec3 a,b,c,d;
  if(u_paletteId < 0.5){ a=vec3(0.5); b=vec3(0.5); c=vec3(1.0); d=vec3(0.0,0.33,0.67); }
  else if(u_paletteId < 1.5){ a=vec3(0.6,0.5,0.4); b=vec3(0.4,0.5,0.6); c=vec3(1.0,1.0,0.6); d=vec3(0.1,0.25,0.55); }
  else if(u_paletteId < 2.5){ a=vec3(0.2,0.15,0.35); b=vec3(0.75,0.55,0.6); c=vec3(1.0,0.9,0.8); d=vec3(0.0,0.15,0.3); }
  else { a=vec3(0.8,0.5,0.4); b=vec3(0.2,0.4,0.2); c=vec3(2.0,1.0,1.0); d=vec3(0.0,0.25,0.25); }
  return a + b*cos(6.28318*(c*t + d));
}

void main(){
  vec2 uv = (vUv - 0.5) * 2.0;
  uv.x *= u_resolution.x / u_resolution.y;
  vec2 c, z, zprev = vec2(0.0);
  float p = u_p;
  float t = u_time;
  if(u_mode < 0.5){ c = u_center + uv/u_zoom; z = vec2(0.0); }
  else { c = u_julia; z = u_center + uv/u_zoom; }

  float iter = 0.0;
  float minDist = 1e6;
  float sumDist = 0.0;
  for(int i = 0; i < 2000; i++){
    if(float(i) >= u_maxIter) break;
    vec2 zn = ${formula};
    zprev = z;
    z = zn;
    ${spider ? "c = c*0.5 + z;" : ""}
    if(u_trapType == 1) minDist = min(minDist, abs(z.y));
    else if(u_trapType == 2) minDist = min(minDist, length(z - vec2(0.4, 0.3)));
    else if(u_trapType == 3) minDist = min(minDist, min(abs(z.x), abs(z.y)));
    else if(u_trapType == 4) minDist = min(minDist, abs(length(z) - 1.0));
    sumDist += exp(-length(z));
    if(dot(z,z) > 256.0) break;
    iter += 1.0;
  }

  vec3 col;
  if(iter >= u_maxIter){
    col = (u_trapType > 0) ? palette(minDist*1.6)*0.85 : vec3(0.02,0.02,0.06);
  } else {
    float sn = iter - log2(max(log2(dot(z,z)), 1.0001)) + 4.0;
    col = palette(sn/60.0);
    if(u_trapType > 0) col = mix(col, palette(minDist), 0.5);
  }
  col += u_glow * vec3(0.25,0.45,0.9) * (sumDist / max(u_maxIter,1.0)) * 6.0;
  col = pow(clamp(col, 0.0, 1.0), vec3(0.85));
  gl_FragColor = vec4(col, 1.0);
}`;
}

let testCanvas: HTMLCanvasElement | null = null;
export function validateFragment(src: string): string | null {
  try {
    if (!testCanvas) testCanvas = document.createElement("canvas");
    const gl = testCanvas.getContext("webgl");
    if (!gl) return null;
    const sh = gl.createShader(gl.FRAGMENT_SHADER)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    const ok = gl.getShaderParameter(sh, gl.COMPILE_STATUS);
    const log = ok ? null : (gl.getShaderInfoLog(sh) || "Shader compile error");
    gl.deleteShader(sh);
    if (!log) return null;
    const line = log.split("\n").find((l) => l.includes("ERROR")) || log;
    return line.replace(/ERROR:\s*\d+:\d+:\s*/, "").trim();
  } catch {
    return null;
  }
}
