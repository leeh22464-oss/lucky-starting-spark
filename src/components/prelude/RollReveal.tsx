import { useEffect, useState } from "react";
import type { Roll } from "@/lib/prelude";

type Props = { title: string; subtitle: string; min: number; max: number; result: Roll; onDone: () => void };

/** Full-screen slot-style reveal: numbers race, decelerate, then lock. */
export function RollReveal({ title, subtitle, min, max, result, onDone }: Props) {
  const [shown, setShown] = useState(min);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setShown(result.value);
      setLocked(true);
      return;
    }
    let delay = 30;
    let t: ReturnType<typeof setTimeout>;
    const tick = () => {
      if (delay > 260) {
        setShown(result.value);
        setLocked(true);
        navigator.vibrate?.(result.crit ? [40, 60, 120] : 60);
        return;
      }
      setShown(min + Math.floor(Math.random() * (max - min + 1)));
      navigator.vibrate?.(4);
      delay *= 1.13;
      t = setTimeout(tick, delay);
    };
    t = setTimeout(tick, delay);
    return () => clearTimeout(t);
  }, [min, max, result]);

  const negative = result.value < 0;
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background/95 px-8 backdrop-blur-xl"
      onClick={() => locked && onDone()}
    >
      <p className="font-mono text-[11px] tracking-[0.4em] text-muted-foreground uppercase">{subtitle}</p>
      <h2 className="mt-3 font-display text-3xl text-foreground">{title}</h2>

      <div className="relative my-14 flex h-56 w-56 items-center justify-center">
        <div className="absolute inset-0 rounded-full border border-primary/25 animate-spin-slow [border-style:dashed]" />
        <div className="absolute inset-4 rounded-full bg-surface shadow-deep" />
        {locked && <div className={`absolute inset-0 rounded-full animate-burst ${negative ? "bg-destructive/30" : "bg-primary/30"}`} />}
        <span
          className={`relative font-display text-8xl tabular leading-none transition-all duration-500 ${
            locked ? (negative ? "text-destructive" : "text-gold scale-110") : "text-foreground/70"
          }`}
        >
          {locked && !negative ? "+" : ""}
          {shown}
        </span>
      </div>

      <div className="h-16 text-center">
        {locked && result.crit && (
          <p className="animate-rise font-mono text-xs tracking-[0.35em] text-primary">暴击 · ×2 · 原始 {result.base}</p>
        )}
        {locked && (
          <p className="mt-3 animate-rise text-sm text-muted-foreground">
            {negative ? "记下了。明天换个方向。" : "按下开始，本身就值得。"}
          </p>
        )}
      </div>

      <button
        disabled={!locked}
        onClick={(e) => { e.stopPropagation(); onDone(); }}
        className="mt-6 rounded-full border border-border px-8 py-3 text-sm text-foreground transition disabled:opacity-0"
      >
        收下
      </button>
    </div>
  );
}
