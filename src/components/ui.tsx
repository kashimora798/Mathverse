import type { ReactNode } from "react";

export function Panel({ title, children, right }: { title?: string; children: ReactNode; right?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/40 p-4 shadow-[0_18px_48px_-12px_rgba(0,0,0,0.8)] backdrop-blur-xl">
      {title && (
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45">{title}</h2>
          {right}
        </div>
      )}
      {children}
    </div>
  );
}

export function Slider({
  label, value, min, max, step = 1, onChange, format,
}: {
  label: string; value: number; min: number; max: number; step?: number;
  onChange: (v: number) => void; format?: (v: number) => string;
}) {
  return (
    <label className="block">
      <div className="mb-1 flex items-center justify-between text-[11px] text-white/55">
        <span>{label}</span>
        <span className="font-mono text-cyan-300/80">{format ? format(value) : value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="h-1 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-cyan-400"
      />
    </label>
  );
}

export function Field({ label, value, onChange, mono = true, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; mono?: boolean; placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] text-white/55">{label}</span>
      <input
        value={value}
        placeholder={placeholder}
        spellCheck={false}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-lg border border-white/12 bg-black/50 px-2.5 py-2 text-[12px] text-cyan-100 outline-none transition focus:border-cyan-400/70 focus:ring-1 focus:ring-cyan-400/30 ${mono ? "font-mono" : ""}`}
      />
    </label>
  );
}

export function Btn({ children, onClick, active, tone = "ghost", className = "", title }: {
  children: ReactNode; onClick?: () => void; active?: boolean;
  tone?: "ghost" | "primary" | "danger"; className?: string; title?: string;
}) {
  const base = "rounded-xl px-3 py-2 text-[12px] font-medium transition active:scale-[0.97] border";
  const tones = {
    ghost: active
      ? "border-cyan-400/60 bg-cyan-400/15 text-cyan-100"
      : "border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/10 hover:text-white",
    primary: "border-cyan-400/50 bg-cyan-400/20 text-cyan-50 hover:bg-cyan-400/30",
    danger: "border-rose-400/60 bg-rose-500/20 text-rose-100 hover:bg-rose-500/30",
  } as const;
  return (
    <button title={title} onClick={onClick} className={`${base} ${tones[tone]} ${className}`}>
      {children}
    </button>
  );
}
