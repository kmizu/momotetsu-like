import { describe, it, expect } from "vitest";
import {
  createGame,
  reduceGame,
  legalMoves,
  totalAssets,
  distance,
  settleDebt,
} from "./engine";
import { nextAIAction } from "./ai";
import { deserializeGame } from "./persistence";
import { STATIONS, PROPERTIES, CARDS, ADJACENCY } from "./data";
import type { GameState } from "./types";

const config = {
  years: 1,
  players: [
    { name: "あお", cpu: false },
    { name: "あか", cpu: true },
  ],
};
const fresh = () => createGame(config, 12345);
const moveState = (position = "tokyo", remaining = 2): GameState => ({
  ...fresh(),
  phase: "move",
  remaining,
  dice: [remaining],
  path: [position],
  players: fresh().players.map((p, i) => (i ? p : { ...p, station: position })),
});

describe("national board and exact movement", () => {
  it("uses real names and connects every station", () => {
    expect(STATIONS.length).toBeGreaterThan(60);
    expect(STATIONS.find((s) => s.id === "hakata")?.name).toBe("博多");
    for (const s of STATIONS)
      expect(distance("tokyo", s.id)).toBeLessThan(Infinity);
    for (const [from, neighbors] of Object.entries(ADJACENCY))
      for (const to of neighbors) expect(ADJACENCY[to]).toContain(from);
  });
  it("starts in April in Tokyo with 1,000万円 and deterministic randomness", () => {
    const s = fresh();
    expect(s.month).toBe(4);
    expect(s.year).toBe(1);
    expect(s.players[0].cash).toBe(1000);
    expect(s.players[0].station).toBe("tokyo");
    expect(reduceGame(s, { type: "ROLL" })).toEqual(
      reduceGame(s, { type: "ROLL" }),
    );
  });
  it("does not accept remote jumps, early finish, or a second roll", () => {
    const s = moveState();
    expect(reduceGame(s, { type: "MOVE", station: "hakata" })).toBe(s);
    expect(reduceGame(s, { type: "END_TURN" })).toBe(s);
    expect(reduceGame(s, { type: "ROLL" })).toBe(s);
    const next = reduceGame(s, { type: "MOVE", station: legalMoves(s)[0] });
    expect(next.remaining).toBe(1);
    expect(next.phase).toBe("move");
    expect(legalMoves(next)).not.toContain("tokyo");
    expect(reduceGame(next, { type: "UNDO_MOVE" }).players[0].station).toBe(
      "tokyo",
    );
  });
  it("permits reversal at a terminal so a turn cannot get stuck", () => {
    const terminal = STATIONS.find((s) => ADJACENCY[s.id].length === 1)!;
    const s = moveState(terminal.id);
    s.path = [ADJACENCY[terminal.id][0], terminal.id];
    expect(legalMoves(s)).toEqual(ADJACENCY[terminal.id]);
  });
  it("only grants goal reward when the final step lands on the destination", () => {
    const s = moveState();
    const goal = legalMoves(s)[0];
    s.destination = goal;
    const n = reduceGame(s, { type: "MOVE", station: goal });
    expect(n.players[0].goals).toBe(0);
    const atGoal = moveState("tokyo", 1);
    atGoal.destination = goal;
    atGoal.players[1].station = "kagoshima";
    const arrived = reduceGame(atGoal, { type: "MOVE", station: goal });
    expect(arrived.players[0].goals).toBe(1);
    expect(arrived.players[0].cash).toBeGreaterThan(1000);
    expect(arrived.destination).not.toBe(goal);
    expect(arrived.poverty?.player).toBe(1);
  });
  it("transfers poverty on passing another train and restores it on undo", () => {
    const s = moveState();
    s.poverty = { player: 0, turns: 0, king: 0 };
    s.players[1].station = legalMoves(s)[0];
    const next = reduceGame(s, { type: "MOVE", station: s.players[1].station });
    expect(next.poverty?.player).toBe(1);
    expect(reduceGame(next, { type: "UNDO_MOVE" }).poverty?.player).toBe(0);
  });
});

describe("properties, debt and fiscal years", () => {
  it("allows affordable local purchases only, and duplicate purchases cost nothing", () => {
    const s = { ...fresh(), phase: "landed" as const };
    const prop = PROPERTIES.find(
      (p) => p.station === "tokyo" && p.price <= 1000,
    )!;
    const bought = reduceGame(s, { type: "BUY_PROPERTY", property: prop.id });
    expect(bought.owners[prop.id]).toBe(0);
    expect(totalAssets(bought, 0)).toBe(1000);
    expect(
      reduceGame(bought, { type: "BUY_PROPERTY", property: prop.id }),
    ).toBe(bought);
    const remote = PROPERTIES.find((p) => p.station === "hakata")!;
    expect(reduceGame(s, { type: "BUY_PROPERTY", property: remote.id })).toBe(
      s,
    );
  });
  it("liquidates property at half price to cover losses without manufacturing money", () => {
    const s = fresh();
    const p = PROPERTIES[0];
    s.owners[p.id] = 0;
    s.players[0].cash = -p.price / 4;
    settleDebt(s, 0);
    expect(s.owners[p.id]).toBeUndefined();
    expect(s.players[0].cash).toBe(p.price / 4);
  });
  it("pays double annual income for monopolies before declaring final rankings", () => {
    const s = fresh();
    s.month = 3;
    s.current = 1;
    s.phase = "landed";
    const city = PROPERTIES.filter((p) => p.station === "tokyo");
    city.forEach((p) => {
      s.owners[p.id] = 0;
    });
    const expected = city.reduce(
      (n, p) => n + Math.floor((p.price * p.rate) / 100) * 2,
      0,
    );
    const result = reduceGame(s, { type: "END_TURN" });
    expect(result.phase).toBe("finished");
    expect(result.players[0].cash).toBe(1000 + expected);
    expect(result.settlement?.incomes[0]).toBe(expected);
  });
  it("advances a month only after every player and rolls March into April", () => {
    let s = { ...fresh(), phase: "landed" as const } as GameState;
    s = reduceGame(s, { type: "END_TURN" });
    expect(s.month).toBe(4);
    expect(s.current).toBe(1);
    s.phase = "landed";
    s = reduceGame(s, { type: "END_TURN" });
    expect(s.month).toBe(5);
    s.month = 3;
    s.year = 1;
    s.years = 3;
    s.current = 1;
    s.phase = "landed";
    s = reduceGame(s, { type: "END_TURN" });
    expect(s.year).toBe(2);
    expect(s.month).toBe(4);
  });
});

describe("cards and saved games", () => {
  it("consumes an express card and replaces the regular roll", () => {
    const s = fresh();
    s.players[0].cards = ["express"];
    const n = reduceGame(s, { type: "USE_CARD", index: 0 });
    expect(n.dice).toHaveLength(2);
    expect(n.phase).toBe("move");
    expect(n.players[0].cards).toEqual([]);
    expect(reduceGame(n, { type: "ROLL" })).toBe(n);
  });
  it("invalid sabotage targets cannot consume a card or a turn", () => {
    const s = fresh();
    s.players[0].cards = ["steal"];
    for (const target of [undefined, 0, -1, 99])
      expect(reduceGame(s, { type: "USE_CARD", index: 0, target })).toBe(s);
  });
  it("shield blocks sabotage once; unshielded theft conserves cash", () => {
    const s = fresh();
    s.players[0].cards = ["steal"];
    s.players[1].shield = true;
    const blocked = reduceGame(s, { type: "USE_CARD", index: 0, target: 1 });
    expect(blocked.players[1].shield).toBe(false);
    expect(blocked.players[0].cash).toBe(1000);
    s.players[1].shield = false;
    const hit = reduceGame(s, { type: "USE_CARD", index: 0, target: 1 });
    expect(hit.players[0].cash).toBe(1200);
    expect(hit.players[1].cash).toBe(800);
    expect(hit.phase).toBe("landed");
  });
  it("rest cards skip exactly one target turn and do not stack into permanent lockout", () => {
    const s = fresh();
    s.players[0].cards = ["sleep"];
    let n = reduceGame(s, { type: "USE_CARD", index: 0, target: 1 });
    expect(n.players[1].rest).toBe(1);
    n = reduceGame(n, { type: "END_TURN" });
    expect(n.phase).toBe("rest");
    n = reduceGame(n, { type: "END_TURN" });
    expect(n.players[1].rest).toBe(0);
    expect(n.current).toBe(0);
  });
  it("enforces eight-card capacity and validates all card ids", () => {
    expect(Object.keys(CARDS).length).toBeGreaterThanOrEqual(12);
    const s = fresh();
    s.phase = "landed";
    s.players[0].station = STATIONS.find((s) => s.kind === "shop")!.id;
    s.players[0].cards = Array(8).fill("express");
    expect(reduceGame(s, { type: "BUY_CARD", card: "express" })).toBe(s);
  });
  it("round-trips valid state but rejects bad references, impossible phases and corrupt input", () => {
    const s = fresh();
    expect(deserializeGame(JSON.stringify(s))).toEqual(s);
    expect(deserializeGame("{broken")).toBeNull();
    expect(
      deserializeGame(JSON.stringify({ ...s, destination: "nonexistent" })),
    ).toBeNull();
    expect(
      deserializeGame(JSON.stringify({ ...s, phase: "move", remaining: 0 })),
    ).toBeNull();
    s.players[0].cards = ["invalid" as "express"];
    expect(deserializeGame(JSON.stringify(s))).toBeNull();
  });
});

it("CPU plays complete games for 50 seeds without stalling or corrupting state", () => {
  for (let seed = 1; seed <= 50; seed++) {
    let s = createGame(
      {
        years: seed % 3 === 0 ? 3 : 1,
        players: [0, 1, 2, 3].map((i) => ({ name: `CPU${i}`, cpu: true })),
      },
      seed,
    );
    let actions = 0;
    while (s.phase !== "finished" && actions++ < 12000) {
      const next = reduceGame(s, nextAIAction(s));
      expect(next).not.toBe(s);
      expect(deserializeGame(JSON.stringify(next))).not.toBeNull();
      s = next;
    }
    expect(s.phase).toBe("finished");
    expect(s.players.every((p) => Number.isFinite(p.cash))).toBe(true);
  }
}, 30000);
