import { ADJACENCY, CARDS, PROPERTIES, STATION } from "./data";
import { canUseCard, distance, legalMoves, totalAssets } from "./engine";
import type { GameAction, GameState } from "./types";

function bestEndpoint(
  s: GameState,
  from: string,
  previous: string | undefined,
  steps: number,
  memo = new Map<string, number>(),
): number {
  const key = `${from}:${previous}:${steps}`;
  if (memo.has(key)) return memo.get(key)!;
  if (steps === 0) {
    const st = STATION[from];
    const p = s.players[s.current];
    const propertyBonus = PROPERTIES.some(
      (pr) =>
        pr.station === from &&
        s.owners[pr.id] === undefined &&
        pr.price <= p.cash,
    )
      ? 0.5
      : 0;
    return from === s.destination
      ? 10000
      : -distance(from, s.destination) * 10 +
          (st.kind === "plus" ? 2 : st.kind === "minus" ? -4 : 0) +
          propertyBonus;
  }
  const neighbors = ADJACENCY[from];
  const score = Math.max(
    ...neighbors
      .filter((n) => neighbors.length === 1 || n !== previous)
      .map((n) => bestEndpoint(s, n, from, steps - 1, memo)),
  );
  memo.set(key, score);
  return score;
}
export function nextAIAction(s: GameState): GameAction {
  const p = s.players[s.current];
  if (s.phase === "rest" || s.phase === "finished") return { type: "END_TURN" };
  if (s.phase === "move") {
    const moves = legalMoves(s);
    const memo = new Map<string, number>();
    moves.sort(
      (a, b) =>
        bestEndpoint(s, b, p.station, s.remaining - 1, memo) -
        bestEndpoint(s, a, p.station, s.remaining - 1, memo),
    );
    return { type: "MOVE", station: moves[0] };
  }
  if (s.phase === "landed") {
    const props = PROPERTIES.filter(
      (pr) =>
        pr.station === p.station &&
        s.owners[pr.id] === undefined &&
        pr.price <= p.cash,
    ).sort((a, b) => b.rate - a.rate);
    if (props.length) return { type: "BUY_PROPERTY", property: props[0].id };
    if (
      STATION[p.station].kind === "shop" &&
      p.cards.length < 5 &&
      p.cash >= 1000
    ) {
      const card = p.cards.includes("limited") ? "shield" : "limited";
      if (!p.cards.includes(card)) return { type: "BUY_CARD", card };
    }
    return { type: "END_TURN" };
  }
  const find = (id: string) => p.cards.indexOf(id as (typeof p.cards)[number]);
  if (s.poverty?.player === s.current && find("exorcism") >= 0)
    return { type: "USE_CARD", index: find("exorcism") };
  if (find("grant") >= 0) return { type: "USE_CARD", index: find("grant") };
  const dist = distance(p.station, s.destination);
  if (find("near") >= 0 && dist > 4)
    return { type: "USE_CARD", index: find("near") };
  // Attack the current leader, or swap with a train substantially nearer the goal.
  const opponents = s.players
    .map((_, i) => i)
    .filter((i) => i !== s.current)
    .sort((a, b) => totalAssets(s, b) - totalAssets(s, a));
  for (const index of p.cards.keys()) {
    const id = p.cards[index],
      card = CARDS[id];
    if (!card.target) continue;
    for (const target of opponents) {
      if (!canUseCard(s, index, target) || s.players[target].shield) continue;
      if (
        id === "swap" &&
        distance(s.players[target].station, s.destination) + 3 < dist
      )
        return { type: "USE_CARD", index, target };
      if (id === "steal" && s.players[target].cash >= 1000)
        return { type: "USE_CARD", index, target };
      if (
        id === "sleep" &&
        distance(s.players[target].station, s.destination) <= 4
      )
        return { type: "USE_CARD", index, target };
      if (id === "break" && s.players[target].cards.length >= 4)
        return { type: "USE_CARD", index, target };
      if (id === "tax" && s.year >= 2)
        return { type: "USE_CARD", index, target };
    }
  }
  const movement = p.cards.findIndex(
    (id) =>
      (id === "bullet" && dist > 10) ||
      (id === "limited" && dist > 7) ||
      (id === "express" && dist > 4) ||
      (id === "six" && dist === 6),
  );
  if (movement >= 0) return { type: "USE_CARD", index: movement };
  if (find("shield") >= 0 && !p.shield && p.cards.length >= 6)
    return { type: "USE_CARD", index: find("shield") };
  return { type: "ROLL" };
}
