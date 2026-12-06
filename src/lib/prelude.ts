// Pure scoring logic + local persistence for Prelude.
export type Habit = { id: string; name: string; min: number; max: number };
export type Reward = { id: string; name: string; cost: number };
export type EventKind = "start" | "finish" | "habit" | "redeem";
export type LogEvent = {
  id: string;
  ts: number;
  kind: EventKind;
  label: string;
  value: number;
  crit: boolean;
};
export type Session = { startTs: number };
export type State = {
  events: LogEvent[];
  habits: Habit[];
  rewards: Reward[];
  session: Session | null;
};

export const SESSION_MIN = 1;
export const SESSION_MAX = 50;
export const CRIT_CHANCE = 0.05;

export type Roll = { base: number; value: number; crit: boolean };

/** Integer in [min,max]. Positive rolls have a CRIT_CHANCE to double; negative rolls never crit. */
export function roll(min: number, max: number, rng: () => number = Math.random): Roll {
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  const base = lo + Math.floor(rng() * (hi - lo + 1));
  const crit = base > 0 && rng() < CRIT_CHANCE;
  return { base, value: crit ? base * 2 : base, crit };
}

export function balance(events: LogEvent[]): number {
  return events.reduce((s, e) => s + e.value, 0);
}

export function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Points earned on a day (redemptions excluded). */
export function dayScore(events: LogEvent[], key: string): number {
  return events.filter((e) => e.kind !== "redeem" && dayKey(e.ts) === key).reduce((s, e) => s + e.value, 0);
}

/** Consecutive days, ending today (or yesterday), with at least one started session. */
export function streak(events: LogEvent[], now: number = Date.now()): number {
  const days = new Set(events.filter((e) => e.kind === "start").map((e) => dayKey(e.ts)));
  const d = new Date(now);
  if (!days.has(dayKey(d.getTime()))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(dayKey(d.getTime()))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export const defaultState = (): State => ({
  events: [],
  session: null,
  habits: [
    { id: "h-sleep", name: "早睡", min: 100, max: 300 },
    { id: "h-rise", name: "早起", min: 100, max: 300 },
    { id: "h-move", name: "运动", min: 30, max: 80 },
    { id: "h-late", name: "晚睡", min: -150, max: -50 },
    { id: "h-scroll", name: "刷短视频", min: -80, max: -20 },
  ],
  rewards: [
    { id: "r-coffee", name: "一杯好咖啡", cost: 300 },
    { id: "r-movie", name: "看一场电影", cost: 1200 },
    { id: "r-dinner", name: "一顿大餐", cost: 3000 },
  ],
});

const KEY = "prelude.v1";
export function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState();
    return { ...defaultState(), ...(JSON.parse(raw) as Partial<State>) };
  } catch {
    return defaultState();
  }
}
export function save(s: State) {
  localStorage.setItem(KEY, JSON.stringify(s));
}
export const uid = () => Math.random().toString(36).slice(2, 10);
