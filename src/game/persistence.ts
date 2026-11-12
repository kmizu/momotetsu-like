import { CARD_IDS, COLORS, PROPERTY, STATION } from "./data";
import type { GameState } from "./types";

export const SAVE_KEY = "nippon-railway-save-v1";
const isObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const integer = (v: unknown, min: number, max: number) =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;
const station = (v: unknown) =>
  typeof v === "string" && Object.hasOwn(STATION, v);
const money = (v: unknown) =>
  typeof v === "number" && Number.isSafeInteger(v) && Math.abs(v) <= 1e12;
function player(v: unknown, i: number): boolean {
  if (!isObject(v)) return false;
  return (
    typeof v.name === "string" &&
    v.name.length > 0 &&
    v.name.length <= 12 &&
    typeof v.cpu === "boolean" &&
    v.color === COLORS[i] &&
    station(v.station) &&
    money(v.cash) &&
    Array.isArray(v.cards) &&
    v.cards.length <= 8 &&
    v.cards.every((c) => CARD_IDS.includes(c)) &&
    integer(v.rest, 0, 1) &&
    typeof v.shield === "boolean" &&
    integer(v.goals, 0, 10000)
  );
}
export function deserializeGame(raw: string | null): GameState | null {
  if (!raw || raw.length > 2_000_000) return null;
  try {
    const v: unknown = JSON.parse(raw);
    if (!isObject(v)) return null;
    if (
      v.version !== 1 ||
      ![1, 3, 5, 10].includes(v.years as number) ||
      !integer(v.year, 1, v.years as number) ||
      !integer(v.month, 1, 12) ||
      !integer(v.seed, 0, 0xffffffff)
    )
      return null;
    if (
      !Array.isArray(v.players) ||
      v.players.length < 2 ||
      v.players.length > 4 ||
      !v.players.every(player) ||
      !integer(v.current, 0, v.players.length - 1)
    )
      return null;
    const count = v.players.length;
    if (
      !isObject(v.owners) ||
      Object.entries(v.owners).some(
        ([id, owner]) =>
          !Object.hasOwn(PROPERTY, id) || !integer(owner, 0, count - 1),
      )
    )
      return null;
    if (
      !station(v.destination) ||
      STATION[v.destination as string].kind !== "property"
    )
      return null;
    const poverty = (p: unknown) =>
      p === null ||
      (isObject(p) &&
        integer(p.player, 0, count - 1) &&
        integer(p.turns, 0, 10000) &&
        integer(p.king, 0, 2));
    if (
      !poverty(v.poverty) ||
      !["action", "move", "landed", "rest", "finished"].includes(
        v.phase as string,
      )
    )
      return null;
    if (
      !Array.isArray(v.dice) ||
      v.dice.length > 4 ||
      !v.dice.every((d) => integer(d, 1, 6)) ||
      !integer(v.remaining, 0, 24)
    )
      return null;
    if (
      !Array.isArray(v.path) ||
      v.path.length > 25 ||
      !v.path.every(station) ||
      !Array.isArray(v.moveHistory) ||
      v.moveHistory.length > 24
    )
      return null;
    if (
      v.moveHistory.some(
        (h) =>
          !isObject(h) ||
          !Array.isArray(h.players) ||
          h.players.length !== count ||
          !h.players.every(player) ||
          !poverty(h.poverty),
      )
    )
      return null;
    if (v.phase === "move") {
      if (
        (v.remaining as number) < 1 ||
        !v.dice.length ||
        !v.path.length ||
        v.path.at(-1) !==
          (v.players[v.current as number] as { station: string }).station ||
        v.moveHistory.length !== v.path.length - 1
      )
        return null;
      if (
        v.dice.reduce((n: number, d: number) => n + d, 0) !==
        (v.remaining as number) + v.path.length - 1
      )
        return null;
    } else if (v.remaining !== 0 || v.moveHistory.length !== 0) return null;
    if (
      v.phase === "rest" &&
      (v.players[v.current as number] as { rest: number }).rest !== 1
    )
      return null;
    if (v.phase === "finished" && (v.year !== v.years || v.month !== 3))
      return null;
    if (
      !Array.isArray(v.log) ||
      v.log.length > 70 ||
      !integer(v.sequence, 0, 1e7) ||
      typeof v.message !== "string" ||
      v.message.length > 2000
    )
      return null;
    if (
      v.log.some(
        (l) =>
          !isObject(l) ||
          !integer(l.id, 1, v.sequence as number) ||
          !integer(l.year, 1, 10) ||
          !integer(l.month, 1, 12) ||
          typeof l.text !== "string" ||
          l.text.length > 2000 ||
          !["normal", "good", "bad"].includes(l.tone as string),
      )
    )
      return null;
    if (
      v.settlement !== null &&
      (!isObject(v.settlement) ||
        !integer(v.settlement.year, 1, v.year as number) ||
        !Array.isArray(v.settlement.incomes) ||
        v.settlement.incomes.length !== count ||
        !v.settlement.incomes.every(money))
    )
      return null;
    return v as unknown as GameState;
  } catch {
    return null;
  }
}

export function readSave(): GameState | null {
  try {
    return deserializeGame(localStorage.getItem(SAVE_KEY));
  } catch {
    return null;
  }
}
export function saveGame(s: GameState): boolean {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}
