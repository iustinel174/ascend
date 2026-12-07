import { useEffect, useId, useRef, type ReactNode } from 'react';
import {
  Activity, BookOpen, Check, ChevronLeft, ChevronRight, Dumbbell, Flame, HeartHandshake, Home, Info, LineChart as LineIcon,
  MessageSquareQuote, Mic, Moon, ScanFace, Shield, Shirt, Smile, Sparkles, Utensils, X, Layers, StretchHorizontal,
} from 'lucide-react';
import type { Category } from '../domain/types';
import { back, go } from '../router';

export const CAT_COLOR: Record<Category, string> = {
  training: '#6b8cff', skin: '#c9a7ff', dental: '#9fd8ff', sleep: '#8a93ff', posture: '#7fd1a8', voice: '#f0b860',
  confidence: '#ff9f8a', nutrition: '#b8d98a', martial: '#f07a7a', grooming: '#d0d4dc', review: '#a3abb8',
};
export const CAT_ICON: Record<Category, typeof Home> = {
  training: Dumbbell, skin: Sparkles, dental: Smile, sleep: Moon, posture: StretchHorizontal, voice: Mic,
  confidence: HeartHandshake, nutrition: Utensils, martial: Shield, grooming: Shirt, review: BookOpen,
};
export const CAT_LABEL: Record<Category, string> = {
  training: 'Training', skin: 'Skin', dental: 'Dental', sleep: 'Sleep', posture: 'Posture', voice: 'Voice',
  confidence: 'Confidence', nutrition: 'Nutrition', martial: 'Martial arts', grooming: 'Grooming', review: 'Review',
};

export function Screen({ children, full }: { children: ReactNode; full?: boolean }) {
  return <main className={`screen${full ? ' full' : ''}`}>{children}</main>;
}

export function TopBar({ title, backTo, right, large }: { title: string; backTo?: string; right?: ReactNode; large?: boolean }) {
  if (large) {
    return (
      <header className="topbar left">
        <h1>{title}</h1>
        {right}
      </header>
    );
  }
  return (
    <header className="topbar">
      <button className="icon-btn" aria-label="Back" onClick={() => (backTo ? go(backTo) : back())}><ChevronLeft size={24} /></button>
      <h1 style={right ? { marginRight: 0 } : undefined}>{title}</h1>
      {right}
    </header>
  );
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <div className="section-title"><h3>{title}</h3>{action}</div>
      {children}
    </section>
  );
}

export function CheckBox({ on, onToggle, label }: { on: boolean; onToggle: () => void; label: string }) {
  return (
    <button className="check-hit" onClick={onToggle} aria-label={label} aria-pressed={on}>
      <span className={`check${on ? ' on' : ''}`}>{on && <Check size={17} strokeWidth={3} />}</span>
    </button>
  );
}

export function Seg<T extends string | number>({ value, options, onChange, ariaLabel }: { value: T; options: { v: T; l: string }[]; onChange: (v: T) => void; ariaLabel?: string }) {
  return (
    <div className="seg" role="radiogroup" aria-label={ariaLabel}>
      {options.map((o) => (
        <button key={String(o.v)} role="radio" aria-checked={value === o.v} className={value === o.v ? 'on' : ''} onClick={() => onChange(o.v)}>{o.l}</button>
      ))}
    </div>
  );
}

export function Options<T extends string>({ value, options, onToggle, multi }: { value: T[]; options: { v: T; l: string }[]; onToggle: (v: T) => void; multi?: boolean }) {
  return (
    <div className="options" role={multi ? 'group' : 'radiogroup'}>
      {options.map((o) => (
        <button key={o.v} className={`opt${value.includes(o.v) ? ' on' : ''}`} aria-pressed={value.includes(o.v)} onClick={() => onToggle(o.v)}>{o.l}</button>
      ))}
    </div>
  );
}

export function Stepper({ value, onChange, min = 0, max = 999, step = 1, suffix, label, compact }: { value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number; suffix?: string; label: string; compact?: boolean }) {
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n * 100) / 100));
  return (
    <div className={`stepper${compact ? ' compact' : ''}`} role="group" aria-label={label}>
      <button aria-label={`Decrease ${label}`} onClick={() => onChange(clamp(value - step))}>−</button>
      <div className="val" aria-live="polite">{value}{suffix && <span className="faint small"> {suffix}</span>}</div>
      <button aria-label={`Increase ${label}`} onClick={() => onChange(clamp(value + step))}>+</button>
    </div>
  );
}

export function Sheet({ open, onClose, children, title }: { open: boolean; onClose: () => void; children: ReactNode; title?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" ref={ref} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="grabber" />
        {title && (
          <div className="row-between" style={{ marginBottom: 12 }}>
            <h2 className="title-md">{title}</h2>
            <button className="icon-btn" aria-label="Close" onClick={onClose} style={{ marginRight: -10 }}><X size={20} /></button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

export function Ring({ value, size = 76, stroke = 7, children, color = 'var(--accent)' }: { value: number; size?: number; stroke?: number; children?: ReactNode; color?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--surface-3)" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v)} style={{ transition: 'stroke-dashoffset 0.5s ease' }} />
      </svg>
      <div className="ring-label">{children}</div>
    </div>
  );
}

export function Bar({ value, good }: { value: number; good?: boolean }) {
  return <div className={`bar${good ? ' good' : ''}`} role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}><div style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} /></div>;
}

export function Empty({ children, icon }: { children: ReactNode; icon?: ReactNode }) {
  return <div className="empty">{icon && <div style={{ marginBottom: 8, opacity: 0.6 }}>{icon}</div>}{children}</div>;
}

export function NavRow({ icon, title, sub, to, right, tone }: { icon: ReactNode; title: string; sub?: string; to?: string; right?: ReactNode; tone?: 'navy' }) {
  return (
    <div className="list-item" role="link" tabIndex={0} onClick={() => to && go(to)} onKeyDown={(e) => e.key === 'Enter' && to && go(to)}>
      <div className={`icon-tile${tone ? ' ' + tone : ''}`}>{icon}</div>
      <div className="grow">
        <div className="title-sm">{title}</div>
        {sub && <div className="small faint" style={{ marginTop: 1 }}>{sub}</div>}
      </div>
      {right}
      {to && <ChevronRight size={18} color="var(--text-3)" />}
    </div>
  );
}

export function Note({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' }) {
  return (
    <div className={`card tight${tone === 'warn' ? ' warnbox' : ''}`} style={{ display: 'flex', gap: 10 }}>
      <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} color={tone === 'warn' ? 'var(--warn)' : 'var(--text-3)'} />
      <div className="small muted">{children}</div>
    </div>
  );
}

export function Field({ label, children, error, hint }: { label: string; children: ReactNode; error?: string | null; hint?: string }) {
  const id = useId();
  return (
    <div className="field" role="group" aria-labelledby={id}>
      <label id={id}>{label}</label>
      {children}
      {hint && !error && <div className="tiny faint">{hint}</div>}
      {error && <div className="err-text">{error}</div>}
    </div>
  );
}

// ---------- charts (dependency-free SVG) ----------

export function LineChart({ points, height = 140, yLabel, invert, goal, fmt }: { points: { x: string; y: number }[]; height?: number; yLabel?: string; invert?: boolean; goal?: number; fmt?: (n: number) => string }) {
  if (points.length < 2) return <Empty>{points.length === 1 ? 'One data point so far. The trend appears after the next one.' : 'No data yet.'}</Empty>;
  const W = 340, H = height, P = { l: 34, r: 10, t: 10, b: 22 };
  const ys = points.map((p) => p.y).concat(goal !== undefined ? [goal] : []);
  let min = Math.min(...ys), max = Math.max(...ys);
  if (min === max) { min -= 1; max += 1; }
  const pad = (max - min) * 0.12; min -= pad; max += pad;
  const sx = (i: number) => P.l + (i / (points.length - 1)) * (W - P.l - P.r);
  const sy = (v: number) => { const t = (v - min) / (max - min); return invert ? P.t + t * (H - P.t - P.b) : H - P.b - t * (H - P.t - P.b); };
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${sx(i).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ');
  const f = fmt ?? ((n: number) => String(Math.round(n * 10) / 10));
  const ticks = [min + pad, (min + max) / 2, max - pad];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={yLabel ?? 'chart'}>
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={P.l} x2={W - P.r} y1={sy(t)} y2={sy(t)} stroke="rgba(255,255,255,0.06)" />
          <text x={P.l - 6} y={sy(t) + 4} fontSize="10" fill="var(--text-3)" textAnchor="end">{f(t)}</text>
        </g>
      ))}
      {goal !== undefined && <line x1={P.l} x2={W - P.r} y1={sy(goal)} y2={sy(goal)} stroke="var(--good)" strokeDasharray="4 4" opacity={0.6} />}
      <path d={d} fill="none" stroke="var(--accent)" strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => <circle key={i} cx={sx(i)} cy={sy(p.y)} r={points.length > 20 ? 1.8 : 3} fill="var(--bg)" stroke="var(--accent)" strokeWidth={1.6} />)}
      <text x={P.l} y={H - 6} fontSize="10" fill="var(--text-3)">{points[0].x}</text>
      <text x={W - P.r} y={H - 6} fontSize="10" fill="var(--text-3)" textAnchor="end">{points.at(-1)!.x}</text>
    </svg>
  );
}

export function BarChart({ bars, height = 120, max, goal }: { bars: { label: string; value: number }[]; height?: number; max?: number; goal?: number }) {
  if (!bars.length) return <Empty>No data yet.</Empty>;
  const W = 340, H = height, P = { l: 6, r: 6, t: 14, b: 20 };
  const m = Math.max(max ?? 0, goal ?? 0, ...bars.map((b) => b.value), 1);
  const bw = (W - P.l - P.r) / bars.length;
  const sy = (v: number) => H - P.b - (v / m) * (H - P.t - P.b);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="bar chart">
      {goal !== undefined && <line x1={P.l} x2={W - P.r} y1={sy(goal)} y2={sy(goal)} stroke="var(--good)" strokeDasharray="4 4" opacity={0.5} />}
      {bars.map((b, i) => {
        const x = P.l + i * bw + bw * 0.18, w = bw * 0.64, y = sy(b.value);
        return (
          <g key={i}>
            <rect x={x} y={y} width={w} height={Math.max(0, H - P.b - y)} rx={4} fill={goal !== undefined && b.value >= goal ? 'var(--accent)' : 'var(--navy-2)'} />
            {b.value > 0 && <text x={x + w / 2} y={y - 4} fontSize="10" fill="var(--text-2)" textAnchor="middle">{Math.round(b.value * 10) / 10}</text>}
            <text x={x + w / 2} y={H - 6} fontSize="9.5" fill="var(--text-3)" textAnchor="middle">{b.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

export const Icons = { Activity, Flame, LineIcon, MessageSquareQuote, ScanFace, Layers };
