// Tiny safe math expression compiler -> JS function
// Supports + - * / ^ % , parentheses, unary minus, function calls, constants.

const FUNCS: Record<string, string> = {
  sin: "Math.sin",
  cos: "Math.cos",
  tan: "Math.tan",
  asin: "Math.asin",
  acos: "Math.acos",
  atan: "Math.atan",
  atan2: "Math.atan2",
  sinh: "Math.sinh",
  cosh: "Math.cosh",
  tanh: "Math.tanh",
  exp: "Math.exp",
  log: "Math.log",
  sqrt: "Math.sqrt",
  abs: "Math.abs",
  sign: "Math.sign",
  min: "Math.min",
  max: "Math.max",
  pow: "Math.pow",
  floor: "Math.floor",
  ceil: "Math.ceil",
  round: "Math.round",
};

const CONSTS: Record<string, string> = { pi: "Math.PI", e: "Math.E", tau: "(2*Math.PI)" };

type Tok = { t: "num" | "id" | "op" | "("| ")" | ","; v: string };

function tokenize(src: string): Tok[] {
  const toks: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (/[0-9.]/.test(ch)) {
      let j = i;
      while (j < src.length && /[0-9.]/.test(src[j])) j++;
      toks.push({ t: "num", v: src.slice(i, j) });
      i = j;
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let j = i;
      while (j < src.length && /[a-zA-Z_0-9]/.test(src[j])) j++;
      toks.push({ t: "id", v: src.slice(i, j) });
      i = j;
      continue;
    }
    if ("+-*/^%".includes(ch)) { toks.push({ t: "op", v: ch }); i++; continue; }
    if (ch === "(") { toks.push({ t: "(", v: ch }); i++; continue; }
    if (ch === ")") { toks.push({ t: ")", v: ch }); i++; continue; }
    if (ch === ",") { toks.push({ t: ",", v: ch }); i++; continue; }
    throw new Error(`Unexpected character "${ch}"`);
  }
  return toks;
}

const PREC: Record<string, number> = { "+": 1, "-": 1, "*": 2, "/": 2, "%": 2, "^": 3 };

export function compileExpr(src: string, vars: string[]): (scope: Record<string, number>) => number {
  const toks = tokenize(src);
  let p = 0;
  const peek = () => toks[p];
  const next = () => toks[p++];

  function parseExpr(minPrec = 0): string {
    let left = parseUnary();
    while (peek() && peek().t === "op" && PREC[peek().v] >= minPrec && PREC[peek().v] > 0) {
      const op = next().v;
      const prec = PREC[op];
      const right = parseExpr(op === "^" ? prec : prec + 1);
      left = op === "^" ? `Math.pow(${left},${right})` : `(${left}${op}${right})`;
    }
    return left;
  }

  function parseUnary(): string {
    if (peek() && peek().t === "op" && (peek().v === "-" || peek().v === "+")) {
      const op = next().v;
      return `(${op}${parseUnary()})`;
    }
    return parseAtom();
  }

  function parseAtom(): string {
    const tk = next();
    if (!tk) throw new Error("Unexpected end of expression");
    if (tk.t === "num") return tk.v;
    if (tk.t === "(") {
      const inner = parseExpr();
      const close = next();
      if (!close || close.t !== ")") throw new Error("Missing )");
      return `(${inner})`;
    }
    if (tk.t === "id") {
      const name = tk.v;
      if (peek() && peek().t === "(") {
        next();
        const args: string[] = [];
        if (peek() && peek().t !== ")") {
          args.push(parseExpr());
          while (peek() && peek().t === ",") { next(); args.push(parseExpr()); }
        }
        const close = next();
        if (!close || close.t !== ")") throw new Error("Missing ) in call to " + name);
        const fn = FUNCS[name.toLowerCase()];
        if (!fn) throw new Error(`Unknown function "${name}"`);
        return `${fn}(${args.join(",")})`;
      }
      if (CONSTS[name.toLowerCase()] && !vars.includes(name)) return CONSTS[name.toLowerCase()];
      if (vars.includes(name)) return `s.${name}`;
      throw new Error(`Unknown variable "${name}"`);
    }
    throw new Error(`Unexpected token "${tk.v}"`);
  }

  const body = parseExpr();
  if (p < toks.length) throw new Error(`Unexpected token "${toks[p].v}"`);
  // eslint-disable-next-line no-new-func
  const fn = new Function("s", `"use strict";return (${body});`) as (s: Record<string, number>) => number;
  // smoke test
  const probe: Record<string, number> = {};
  vars.forEach((v) => (probe[v] = 0.1));
  const out = fn(probe);
  if (typeof out !== "number" || Number.isNaN(out)) {
    // NaN at probe point is tolerable but flag non-numbers
    if (typeof out !== "number") throw new Error("Expression did not evaluate to a number");
  }
  return fn;
}
