import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { RollReveal } from "@/components/prelude/RollReveal";
import {
  SESSION_MAX, SESSION_MIN, balance, dayKey, dayScore, load, roll, save, streak, uid,
  type Habit, type LogEvent, type Roll, type State,
} from "@/lib/prelude";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "序章 Prelude — 只要开始，就有奖励" },
      { name: "description", content: "用随机数奖励每一次开始的反拖延小工具。" },
      { property: "og:title", content: "序章 Prelude" },
      { property: "og:description", content: "用随机数奖励每一次开始的反拖延小工具。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Tab = "today" | "habits" | "shop" | "log";
type Pending = { title: string; subtitle: string; min: number; max: number; result: Roll; event: Omit<LogEvent, "value" | "crit">; after?: (s: State) => State };

function Index() {
  const [state, setState] = useState<State | null>(null);
  const [tab, setTab] = useState<Tab>("today");
  const [pending, setPending] = useState<Pending | null>(null);

  useEffect(() => setState(load()), []);
  useEffect(() => { if (state) save(state); }, [state]);

  if (!state) return <div className="min-h-dvh" />;

  const commit = () => {
    if (!pending) return;
    const e: LogEvent = { ...pending.event, value: pending.result.value, crit: pending.result.crit };
    setState((s) => { if (!s) return s; const n = { ...s, events: [e, ...s.events] }; return pending.after ? pending.after(n) : n; });
    setPending(null);
  };

  const ask = (title: string, subtitle: string, min: number, max: number, kind: LogEvent["kind"], label: string, after?: Pending["after"]) =>
    setPending({ title, subtitle, min, max, result: roll(min, max), event: { id: uid(), ts: Date.now(), kind, label }, ...(after ? { after } : {}) });

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-28 pt-[max(env(safe-area-inset-top),1.25rem)]">
      {tab === "today" && <Today state={state} ask={ask} />}
      {tab === "habits" && <Habits state={state} setState={setState} ask={ask} />}
      {tab === "shop" && <Shop state={state} setState={setState} />}
      {tab === "log" && <Log state={state} />}
      <TabBar tab={tab} setTab={setTab} />
      {pending && <RollReveal {...pending} onDone={commit} />}
    </div>
  );
}

type Ask = (title: string, subtitle: string, min: number, max: number, kind: LogEvent["kind"], label: string, after?: (s: State) => State) => void;

function Header({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <header className="mb-6 animate-rise">
      <p className="font-mono text-[10px] tracking-[0.4em] text-muted-foreground uppercase">{eyebrow}</p>
      <h1 className="mt-1 font-display text-4xl text-foreground">{title}</h1>
    </header>
  );
}

function useClock(active: boolean) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (!active) return; setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [active]);
  return now;
}
const fmt = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const ss = s % 60; return `${h ? h + ":" : ""}${String(m).padStart(2, "0")}:${String(ss).padStart(2, "0")}`; };

function Today({ state, ask }: { state: State; ask: Ask }) {
  const today = dayKey(Date.now());
  const score = dayScore(state.events, today);
  const bal = balance(state.events);
  const st = streak(state.events);
  const sessions = state.events.filter((e) => e.kind === "start" && dayKey(e.ts) === today).length;
  const active = state.session;
  const now = useClock(!!active);
  const todays = state.events.filter((e) => dayKey(e.ts) === today);
  const date = new Date().toLocaleDateString("zh-CN", { month: "long", day: "numeric", weekday: "long" });

  return (
    <>
      <div className="flex items-start justify-between animate-rise">
        <div>
          <p className="font-mono text-[10px] tracking-[0.4em] text-muted-foreground uppercase">序章 · Prelude</p>
          <p className="mt-1 text-sm text-foreground/80">{date}</p>
        </div>
        <div className="rounded-full border border-border bg-surface px-3 py-1.5 text-right">
          <p className="font-mono text-[9px] tracking-[0.25em] text-muted-foreground">余额</p>
          <p className="font-display text-lg leading-none text-gold tabular">{bal}</p>
        </div>
      </div>

      <section className="mt-10 text-center animate-rise [animation-delay:80ms]">
        <p className="font-mono text-[10px] tracking-[0.4em] text-muted-foreground">今日得分</p>
        <p className={`mt-1 font-display text-[6.5rem] leading-none tabular ${score < 0 ? "text-destructive" : "text-gold"}`}>{score}</p>
        <div className="mt-4 flex justify-center gap-6 font-mono text-[11px] text-muted-foreground">
          <span>{sessions} 次开始</span><span className="text-border">|</span><span>连续 {st} 天</span>
        </div>
      </section>

      <section className="relative mx-auto mt-10 flex h-64 w-64 items-center justify-center animate-rise [animation-delay:160ms]">
        <div className="absolute inset-0 rounded-full border border-primary/20 animate-spin-slow [border-style:dashed]" />
        <div className={`absolute inset-6 rounded-full ${active ? "bg-primary/10" : "bg-primary/15"} animate-breathe blur-2xl`} />
        {active ? (
          <button
            onClick={() => ask("完成一段", "Session · End", SESSION_MIN, SESSION_MAX, "finish", "完成工作", (s) => ({ ...s, session: null }))}
            className="relative flex h-48 w-48 flex-col items-center justify-center rounded-full border border-primary/40 bg-surface shadow-deep transition active:scale-95"
          >
            <span className="font-mono text-[10px] tracking-[0.35em] text-primary">进行中</span>
            <span className="mt-2 font-display text-5xl tabular text-foreground">{fmt(now - active.startTs)}</span>
            <span className="mt-3 text-xs text-muted-foreground">轻点完成 · 再摇一次</span>
          </button>
        ) : (
          <button
            onClick={() => ask("开始了，就有分", "Session · Start", SESSION_MIN, SESSION_MAX, "start", "开始工作", (s) => ({ ...s, session: { startTs: Date.now() } }))}
            className="relative flex h-48 w-48 flex-col items-center justify-center rounded-full bg-gold text-primary-foreground shadow-glow transition active:scale-95"
          >
            <span className="font-display text-5xl">开始</span>
            <span className="mt-2 font-mono text-[10px] tracking-[0.3em] opacity-70">ROLL 1–50</span>
          </button>
        )}
      </section>
      <p className="mt-4 text-center text-xs text-muted-foreground">不问结果，只奖励开始。</p>

      <section className="mt-10">
        <h3 className="mb-3 font-mono text-[10px] tracking-[0.4em] text-muted-foreground">快速掷骰</h3>
        <div className="grid grid-cols-2 gap-2">
          {state.habits.slice(0, 4).map((h) => <HabitChip key={h.id} h={h} ask={ask} />)}
        </div>
      </section>

      {todays.length > 0 && (
        <section className="mt-10">
          <h3 className="mb-3 font-mono text-[10px] tracking-[0.4em] text-muted-foreground">今日流水</h3>
          <EventList events={todays} />
        </section>
      )}
    </>
  );
}

function HabitChip({ h, ask }: { h: Habit; ask: Ask }) {
  const neg = h.max < 0;
  return (
    <button
      onClick={() => ask(h.name, neg ? "Penalty" : "Reward", h.min, h.max, "habit", h.name)}
      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-2xl border border-border bg-surface px-4 py-3.5 text-left shadow-deep transition active:scale-[0.97]"
    >
      <span className="truncate text-sm text-foreground">{h.name}</span>
      <span className={`font-mono text-[10px] tabular ${neg ? "text-destructive" : "text-primary"}`}>{h.min}~{h.max}</span>
    </button>
  );
}

function EventList({ events }: { events: LogEvent[] }) {
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
      {events.map((e) => (
        <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm text-foreground">{e.label}{e.crit && <span className="ml-2 font-mono text-[10px] text-primary">暴击</span>}</p>
            <p className="font-mono text-[10px] text-muted-foreground">{new Date(e.ts).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}</p>
          </div>
          <span className={`font-display text-2xl tabular ${e.value < 0 ? "text-destructive" : "text-gold"}`}>{e.value > 0 ? "+" : ""}{e.value}</span>
        </li>
      ))}
    </ul>
  );
}

const inputCls = "w-full rounded-xl border border-input bg-background/60 px-3 py-2.5 text-sm text-foreground outline-hidden focus:border-primary/60";

function Habits({ state, setState, ask }: { state: State; setState: (f: (s: State | null) => State | null) => void; ask: Ask }) {
  const [name, setName] = useState("");
  const [min, setMin] = useState("20");
  const [max, setMax] = useState("60");
  const add = () => {
    const a = Number(min), b = Number(max);
    if (!name.trim() || Number.isNaN(a) || Number.isNaN(b)) return;
    setState((s) => s && { ...s, habits: [...s.habits, { id: uid(), name: name.trim(), min: Math.min(a, b), max: Math.max(a, b) }] });
    setName("");
  };
  return (
    <>
      <Header eyebrow="Rituals" title="习惯与惩戒" />
      <p className="-mt-3 mb-6 text-sm text-muted-foreground">好习惯给正区间，想戒掉的给负区间。轻点即摇。</p>
      <div className="grid grid-cols-2 gap-2">
        {state.habits.map((h) => (
          <div key={h.id} className="relative">
            <HabitChip h={h} ask={ask} />
            <button aria-label={`删除${h.name}`} onClick={() => setState((s) => s && { ...s, habits: s.habits.filter((x) => x.id !== h.id) })}
              className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full border border-border bg-background text-[10px] text-muted-foreground">×</button>
          </div>
        ))}
      </div>
      <div className="mt-8 rounded-2xl border border-border bg-surface p-4 shadow-deep">
        <p className="mb-3 font-mono text-[10px] tracking-[0.4em] text-muted-foreground">新增</p>
        <input className={inputCls} placeholder="名称，如：冥想" value={name} onChange={(e) => setName(e.target.value)} />
        <div className="mt-2 grid grid-cols-2 gap-2">
          <input className={inputCls} inputMode="numeric" aria-label="最小值" value={min} onChange={(e) => setMin(e.target.value)} />
          <input className={inputCls} inputMode="numeric" aria-label="最大值" value={max} onChange={(e) => setMax(e.target.value)} />
        </div>
        <button onClick={add} className="mt-3 w-full rounded-xl bg-gold py-3 text-sm font-medium text-primary-foreground active:scale-[0.98]">添加</button>
      </div>
    </>
  );
}

function Shop({ state, setState }: { state: State; setState: (f: (s: State | null) => State | null) => void }) {
  const bal = balance(state.events);
  const [name, setName] = useState("");
  const [cost, setCost] = useState("500");
  const redeem = (r: { name: string; cost: number }) => {
    if (bal < r.cost) return;
    navigator.vibrate?.(30);
    setState((s) => s && { ...s, events: [{ id: uid(), ts: Date.now(), kind: "redeem", label: `兑换 · ${r.name}`, value: -r.cost, crit: false }, ...s.events] });
  };
  return (
    <>
      <Header eyebrow="Atelier" title="兑换" />
      <div className="mb-6 rounded-3xl bg-gold p-6 text-primary-foreground shadow-glow">
        <p className="font-mono text-[10px] tracking-[0.4em] opacity-70">可用余额</p>
        <p className="mt-1 font-display text-6xl tabular leading-none">{bal}</p>
      </div>
      <ul className="space-y-2">
        {state.rewards.map((r) => {
          const ok = bal >= r.cost;
          const pct = Math.max(0, Math.min(100, (bal / r.cost) * 100));
          return (
            <li key={r.id} className="rounded-2xl border border-border bg-surface p-4 shadow-deep">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                <div className="min-w-0">
                  <p className="truncate text-foreground">{r.name}</p>
                  <p className="font-mono text-[11px] text-primary tabular">{r.cost} 分</p>
                </div>
                <button onClick={() => redeem(r)} disabled={!ok}
                  className="rounded-full border border-primary/50 px-4 py-2 text-xs text-primary transition disabled:border-border disabled:text-muted-foreground active:scale-95">
                  {ok ? "兑换" : "未达成"}
                </button>
              </div>
              <div className="mt-3 h-1 overflow-hidden rounded-full bg-muted"><div className="h-full bg-gold" style={{ width: `${pct}%` }} /></div>
              <button onClick={() => setState((s) => s && { ...s, rewards: s.rewards.filter((x) => x.id !== r.id) })} className="mt-2 text-[10px] text-muted-foreground">移除</button>
            </li>
          );
        })}
      </ul>
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)_5.5rem_auto] gap-2">
        <input className={inputCls} placeholder="新奖励" value={name} onChange={(e) => setName(e.target.value)} />
        <input className={inputCls} inputMode="numeric" aria-label="所需分数" value={cost} onChange={(e) => setCost(e.target.value)} />
        <button onClick={() => { const c = Number(cost); if (!name.trim() || !(c > 0)) return; setState((s) => s && { ...s, rewards: [...s.rewards, { id: uid(), name: name.trim(), cost: c }] }); setName(""); }}
          className="rounded-xl bg-gold px-4 text-sm text-primary-foreground">添加</button>
      </div>
    </>
  );
}

function Log({ state }: { state: State }) {
  const days = useMemo(() => {
    const out: { key: string; label: string; score: number }[] = [];
    for (let i = 27; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const key = dayKey(d.getTime());
      out.push({ key, label: String(d.getDate()), score: dayScore(state.events, key) });
    }
    return out;
  }, [state.events]);
  const week = days.slice(-7);
  const maxAbs = Math.max(50, ...week.map((d) => Math.abs(d.score)));
  const best = Math.max(0, ...days.map((d) => d.score));
  return (
    <>
      <Header eyebrow="Archive" title="记录" />
      <section className="rounded-3xl border border-border bg-surface p-5 shadow-deep">
        <p className="font-mono text-[10px] tracking-[0.4em] text-muted-foreground">近七日</p>
        <div className="mt-4 flex h-36 items-end gap-2">
          {week.map((d) => (
            <div key={d.key} className="flex flex-1 flex-col items-center gap-2">
              <span className="font-mono text-[9px] text-muted-foreground tabular">{d.score}</span>
              <div className={`w-full rounded-full ${d.score < 0 ? "bg-destructive/70" : "bg-gold"}`} style={{ height: `${Math.max(4, (Math.abs(d.score) / maxAbs) * 90)}px` }} />
              <span className="font-mono text-[10px] text-muted-foreground">{d.label}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="mt-4 rounded-3xl border border-border bg-surface p-5 shadow-deep">
        <p className="font-mono text-[10px] tracking-[0.4em] text-muted-foreground">四周热力</p>
        <div className="mt-4 grid grid-cols-7 gap-1.5">
          {days.map((d) => {
            const a = best ? Math.max(0, d.score) / best : 0;
            return <div key={d.key} title={`${d.key}: ${d.score}`} className={`aspect-square rounded-md ${d.score < 0 ? "bg-destructive/40" : d.score === 0 ? "bg-muted" : "bg-primary"}`} style={d.score > 0 ? { opacity: 0.25 + a * 0.75 } : undefined} />;
          })}
        </div>
      </section>
      <section className="mt-6">
        <h3 className="mb-3 font-mono text-[10px] tracking-[0.4em] text-muted-foreground">全部流水</h3>
        {state.events.length ? <EventList events={state.events.slice(0, 60)} /> : <p className="text-sm text-muted-foreground">还没有记录。去按下第一个“开始”。</p>}
      </section>
    </>
  );
}

const TABS: { id: Tab; label: string }[] = [
  { id: "today", label: "今日" }, { id: "habits", label: "习惯" }, { id: "shop", label: "兑换" }, { id: "log", label: "记录" },
];
function TabBar({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md px-5 pb-[max(env(safe-area-inset-bottom),1rem)]">
      <div className="grid grid-cols-4 rounded-full border border-border bg-card/80 p-1.5 shadow-deep backdrop-blur-xl">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`rounded-full py-2.5 text-sm transition ${tab === t.id ? "bg-gold text-primary-foreground" : "text-muted-foreground"}`}>
            {t.label}
          </button>
        ))}
      </div>
    </nav>
  );
}
