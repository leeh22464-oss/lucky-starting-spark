import { describe, expect, it } from "vitest";
import { balance, dayScore, roll, streak, type LogEvent } from "@/lib/prelude";

const seq = (...xs: number[]) => () => xs.shift() ?? 0;
const ev = (ts: number, kind: LogEvent["kind"], value: number): LogEvent => ({ id: String(ts), ts, kind, label: "", value, crit: false });

describe("roll", () => {
  it("stays within 1-50 for a session", () => {
    expect(roll(1, 50, seq(0, 0.9)).value).toBe(1);
    expect(roll(1, 50, seq(0.9999, 0.9)).value).toBe(50);
  });
  it("early-sleep range is 100-300", () => {
    expect(roll(100, 300, seq(0, 0.9)).value).toBe(100);
    expect(roll(100, 300, seq(0.9999, 0.9)).value).toBe(300);
  });
  it("crit doubles a positive roll", () => {
    const r = roll(1, 50, seq(0.5, 0.01));
    expect(r.crit).toBe(true);
    expect(r.value).toBe(r.base * 2);
  });
  it("negative rolls never crit and stay negative", () => {
    const r = roll(-150, -50, seq(0, 0));
    expect(r.crit).toBe(false);
    expect(r.value).toBe(-150);
  });
});

describe("totals", () => {
  const day = new Date(2026, 11, 6, 10).getTime();
  const events = [ev(day, "start", 20), ev(day + 1, "finish", 30), ev(day + 2, "redeem", -40)];
  it("balance subtracts redemptions", () => expect(balance(events)).toBe(10));
  it("day score ignores redemptions", () => expect(dayScore(events, "2026-12-06")).toBe(50));
  it("streak counts consecutive days with a started session", () => {
    const y = day - 86400000;
    expect(streak([ev(day, "start", 1), ev(y, "start", 1)], day)).toBe(2);
    expect(streak([ev(y - 86400000, "start", 1)], day)).toBe(0);
  });
});
