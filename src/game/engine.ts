import {
  ADJACENCY,
  CARD_IDS,
  CARDS,
  COLORS,
  PROPERTIES,
  PROPERTY,
  STATION,
  STATIONS,
} from "./data";
import type {
  CardId,
  GameAction,
  GameConfig,
  GameState,
  Player,
} from "./types";

export function random(s: GameState): number {
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
  return s.seed / 4294967296;
}
const integer = (s: GameState, max: number) => Math.floor(random(s) * max);
const clone = (s: GameState): GameState => structuredClone(s);
export function addLog(
  s: GameState,
  text: string,
  tone: "normal" | "good" | "bad" = "normal",
) {
  s.log.unshift({ id: ++s.sequence, year: s.year, month: s.month, text, tone });
  s.log = s.log.slice(0, 70);
  s.message = text;
}
export function createGame(
  config: GameConfig,
  seed = Date.now() >>> 0,
): GameState {
  if (
    ![1, 3, 5, 10].includes(config.years) ||
    config.players.length < 2 ||
    config.players.length > 4
  )
    throw new Error("Invalid game configuration");
  const players: Player[] = config.players.map((p, i) => ({
    name: p.name.trim().slice(0, 12) || `社長${i + 1}`,
    cpu: p.cpu,
    color: COLORS[i],
    station: "tokyo",
    cash: 1000,
    cards: ["express", "sleep", "shield"],
    rest: 0,
    shield: false,
    goals: 0,
  }));
  const s: GameState = {
    version: 1,
    years: config.years,
    year: 1,
    month: 4,
    current: 0,
    seed: seed >>> 0,
    phase: "action",
    players,
    owners: {},
    destination: "osaka",
    poverty: null,
    dice: [],
    remaining: 0,
    path: [],
    moveHistory: [],
    log: [],
    sequence: 0,
    message: "",
    settlement: null,
  };
  addLog(s, "東京を出発！ 最初の目的地は大阪。総資産日本一を目指そう。");
  return s;
}

const distanceCache = new Map<string, Record<string, number>>();
export function distance(from: string, to: string): number {
  if (!STATION[from] || !STATION[to]) return Infinity;
  if (!distanceCache.has(from)) {
    const d: Record<string, number> = { [from]: 0 };
    const queue = [from];
    for (let i = 0; i < queue.length; i++)
      for (const n of ADJACENCY[queue[i]])
        if (d[n] === undefined) {
          d[n] = d[queue[i]] + 1;
          queue.push(n);
        }
    distanceCache.set(from, d);
  }
  return distanceCache.get(from)![to] ?? Infinity;
}
export const totalAssets = (s: GameState, player: number) =>
  s.players[player].cash +
  PROPERTIES.reduce((n, p) => n + (s.owners[p.id] === player ? p.price : 0), 0);
export function isMonopoly(
  s: GameState,
  station: string,
  player: number,
): boolean {
  const props = PROPERTIES.filter((p) => p.station === station);
  return props.length > 0 && props.every((p) => s.owners[p.id] === player);
}
export function annualIncome(s: GameState, player: number): number {
  return PROPERTIES.reduce(
    (n, p) =>
      n +
      (s.owners[p.id] === player
        ? Math.floor((p.price * p.rate) / 100) *
          (isMonopoly(s, p.station, player) ? 2 : 1)
        : 0),
    0,
  );
}
export function settleDebt(s: GameState, player: number) {
  const p = s.players[player];
  const properties = PROPERTIES.filter(
    (prop) => s.owners[prop.id] === player,
  ).sort((a, b) => b.price - a.price);
  for (const prop of properties) {
    if (p.cash >= 0) break;
    p.cash += Math.floor(prop.price / 2);
    delete s.owners[prop.id];
    addLog(
      s,
      `${p.name}の「${prop.name}」を半額の${Math.floor(prop.price / 2).toLocaleString()}万円で売却。`,
      "bad",
    );
  }
}
export function legalMoves(s: GameState): string[] {
  if (s.phase !== "move" || s.remaining <= 0) return [];
  const adjacent = ADJACENCY[s.players[s.current].station];
  const previous = s.path.at(-2);
  return adjacent.length === 1
    ? adjacent
    : adjacent.filter((id) => id !== previous);
}

function gainCard(s: GameState) {
  const p = s.players[s.current];
  const card = CARD_IDS[integer(s, CARD_IDS.length)];
  if (p.cards.length >= 8) {
    addLog(s, `${p.name}の手札は8枚。カードは受け取れなかった。`);
    return;
  }
  p.cards.push(card);
  addLog(s, `${p.name}が「${CARDS[card].name}」を手に入れた。`, "good");
}
function changeDestination(s: GameState, reached: string) {
  // Determine farthest from the reached destination BEFORE selecting the next.
  let farthest = -1;
  let holder = -1;
  s.players.forEach((p, i) => {
    if (i === s.current) return;
    const d = distance(p.station, reached);
    if (d > farthest) {
      farthest = d;
      holder = i;
    }
  });
  s.poverty = { player: holder, turns: 0, king: 0 };
  const choices = STATIONS.filter(
    (st) =>
      st.kind === "property" &&
      !s.players.some((p) => p.station === st.id) &&
      st.id !== reached,
  );
  s.destination = choices[integer(s, choices.length)].id;
  addLog(
    s,
    `次の目的地は${STATION[s.destination].name}！ ${s.players[holder].name}に貧乏神がとりついた。`,
    "bad",
  );
}
function land(s: GameState) {
  s.phase = "landed";
  s.remaining = 0;
  s.moveHistory = [];
  const p = s.players[s.current],
    st = STATION[p.station];
  if (st.id === s.destination) {
    const reward = 1500 * s.year + integer(s, 6) * 100 * s.year;
    p.cash += reward;
    p.goals++;
    addLog(
      s,
      `${p.name}が${st.name}に一番乗り！ 援助金${reward.toLocaleString()}万円。`,
      "good",
    );
    changeDestination(s, st.id);
    settleDebt(s, s.current);
    return;
  }
  if (st.kind === "plus") {
    const summer = [6, 7, 8].includes(s.month);
    const amount = (summer ? 300 : 100) * (1 + integer(s, 4)) * s.year;
    p.cash += amount;
    addLog(
      s,
      `${p.name}は${st.name}の青駅で${amount.toLocaleString()}万円の収入${summer ? "。夏の増額！" : "。"}`,
      "good",
    );
  } else if (st.kind === "minus") {
    const winter = [12, 1, 2].includes(s.month);
    const amount = (winter ? 300 : 100) * (1 + integer(s, 4)) * s.year;
    p.cash -= amount;
    addLog(
      s,
      `${p.name}は${st.name}の赤駅で${amount.toLocaleString()}万円の出費${winter ? "。冬は出費増！" : "。"}`,
      "bad",
    );
  } else if (st.kind === "card") gainCard(s);
  else
    addLog(
      s,
      `${p.name}が${st.name}に到着。${st.kind === "shop" ? "カードを購入できる。" : "物件を購入できる。"}`,
    );
  settleDebt(s, s.current);
}
function transferPoverty(s: GameState, station: string) {
  const other = s.players.findIndex(
    (p, i) => i !== s.current && p.station === station,
  );
  if (other < 0 || !s.poverty) return;
  if (s.poverty.player === s.current) s.poverty.player = other;
  else if (s.players[s.poverty.player].station === station)
    s.poverty.player = s.current;
}
function startMovement(s: GameState, dice: number[]) {
  s.dice = dice;
  s.remaining = dice.reduce((n, d) => n + d, 0);
  s.path = [s.players[s.current].station];
  s.moveHistory = [];
  s.phase = "move";
  addLog(
    s,
    `${s.players[s.current].name}の出目は${s.remaining}。線路に沿って進もう。`,
  );
}
function povertyEffect(s: GameState) {
  if (!s.poverty || s.poverty.player !== s.current) return;
  const b = s.poverty;
  const p = s.players[s.current];
  b.turns++;
  if (b.king > 0) {
    const loss = (1200 + integer(s, 10) * 300) * s.year;
    p.cash -= loss;
    b.king--;
    addLog(
      s,
      `大貧乏神！ ${p.name}に${loss.toLocaleString()}万円の大出費。`,
      "bad",
    );
  } else {
    const loss = (100 + integer(s, 5) * 100) * s.year;
    p.cash -= loss;
    addLog(
      s,
      `貧乏神のおせっかいで${p.name}に${loss.toLocaleString()}万円の出費。`,
      "bad",
    );
    if (b.turns >= 2 && random(s) < 0.2) {
      b.king = 2;
      addLog(s, "貧乏神が大貧乏神に変身！ これから2回の手番は大損害。", "bad");
    }
  }
  settleDebt(s, s.current);
}
function endTurn(s: GameState) {
  const p = s.players[s.current];
  if (s.phase === "rest") p.rest = Math.max(0, p.rest - 1);
  povertyEffect(s);
  s.current++;
  if (s.current >= s.players.length) {
    s.current = 0;
    if (s.month === 3) {
      const incomes = s.players.map((_, i) => annualIncome(s, i));
      incomes.forEach((income, i) => {
        s.players[i].cash += income;
        settleDebt(s, i);
      });
      s.settlement = { year: s.year, incomes };
      addLog(
        s,
        `${s.year}年目の決算！ ${s.players.map((p, i) => `${p.name}：収益${incomes[i].toLocaleString()}万円`).join(" ／ ")}`,
        "good",
      );
      if (s.year === s.years) {
        s.phase = "finished";
        s.dice = [];
        s.path = [];
        s.remaining = 0;
        s.moveHistory = [];
        return;
      }
      s.year++;
      s.month = 4;
    } else {
      s.month = s.month === 12 ? 1 : s.month + 1;
    }
    // A small, explicitly logged local event; never stops a turn or prevents play.
    if (random(s) < 0.15) {
      const who = integer(s, s.players.length);
      const amount = (100 + integer(s, 4) * 100) * s.year;
      s.players[who].cash += amount;
      addLog(
        s,
        `地域振興キャンペーン！ ${s.players[who].name}に${amount.toLocaleString()}万円の臨時収入。`,
        "good",
      );
      settleDebt(s, who);
    }
  }
  s.phase = s.players[s.current].rest > 0 ? "rest" : "action";
  s.dice = [];
  s.path = [];
  s.remaining = 0;
  s.moveHistory = [];
}
function validCard(s: GameState, index: number, target?: number): boolean {
  if (s.phase !== "action" || !Number.isInteger(index)) return false;
  const id = s.players[s.current].cards[index];
  if (!id || !CARDS[id]) return false;
  if (
    CARDS[id].target &&
    (target === undefined ||
      !Number.isInteger(target) ||
      target < 0 ||
      target >= s.players.length ||
      target === s.current)
  )
    return false;
  if (id === "sleep" && s.players[target!].rest > 0) return false;
  if (id === "shield" && s.players[s.current].shield) return false;
  if (id === "exorcism" && s.poverty?.player !== s.current) return false;
  return true;
}
export function canUseCard(s: GameState, index: number, target?: number) {
  return validCard(s, index, target);
}
function useCard(s: GameState, index: number, target?: number) {
  const p = s.players[s.current],
    id = p.cards.splice(index, 1)[0],
    card = CARDS[id];
  addLog(s, `${p.name}が「${card.name}」を使った。`);
  if (card.target) {
    const t = s.players[target!];
    if (t.shield) {
      t.shield = false;
      s.phase = "landed";
      addLog(s, `${t.name}のお守りが妨害を防いだ！`, "good");
      return;
    }
    if (id === "sleep") {
      t.rest = 1;
      addLog(s, `${t.name}は次の手番を1回お休み。`, "bad");
    }
    if (id === "steal") {
      const amount = Math.floor(Math.max(0, t.cash) * 0.2);
      t.cash -= amount;
      p.cash += amount;
      addLog(
        s,
        `${t.name}から${amount.toLocaleString()}万円をいただき！`,
        "bad",
      );
      settleDebt(s, s.current);
    }
    if (id === "tax") {
      const amount = 300 * s.year;
      t.cash -= amount;
      addLog(s, `${t.name}に${amount.toLocaleString()}万円の臨時徴収。`, "bad");
      settleDebt(s, target!);
    }
    if (id === "swap") {
      const here = p.station;
      p.station = t.station;
      t.station = here;
      addLog(s, `${p.name}と${t.name}の位置を交換した。`);
    }
    if (id === "break") {
      let count = 0;
      while (t.cards.length && count < 2) {
        t.cards.splice(integer(s, t.cards.length), 1);
        count++;
      }
      addLog(s, `${t.name}のカードを${count}枚捨てた。`, "bad");
    }
    s.phase = "landed";
    return;
  }
  if (id === "express" || id === "limited" || id === "bullet" || id === "six") {
    const dice =
      id === "six"
        ? [6]
        : Array.from(
            { length: { express: 2, limited: 3, bullet: 4 }[id] },
            () => 1 + integer(s, 6),
          );
    startMovement(s, dice);
    return;
  }
  if (id === "fly" || id === "near") {
    const options =
      id === "near"
        ? ADJACENCY[s.destination]
        : STATIONS.filter(
            (st) => st.kind === "property" && st.id !== p.station,
          ).map((st) => st.id);
    p.station = options[integer(s, options.length)];
    transferPoverty(s, p.station);
    s.path = [p.station];
    land(s);
    return;
  }
  if (id === "shield") {
    p.shield = true;
    addLog(s, `${p.name}はお守りで妨害を1回防げる。`, "good");
  }
  if (id === "exorcism") {
    s.poverty = null;
    addLog(s, `${p.name}の貧乏神がいなくなった！`, "good");
  }
  if (id === "grant") {
    p.cash += 500 * s.year;
    addLog(
      s,
      `${p.name}が${(500 * s.year).toLocaleString()}万円の臨時収入。`,
      "good",
    );
    settleDebt(s, s.current);
  }
  s.phase = "landed";
}

export function reduceGame(state: GameState, action: GameAction): GameState {
  if (state.phase === "finished") return state;
  const p = state.players[state.current];
  // Validate before cloning so invalid/repeated actions are true no-ops.
  switch (action.type) {
    case "ROLL":
      if (state.phase !== "action") return state;
      break;
    case "MOVE":
      if (!legalMoves(state).includes(action.station)) return state;
      break;
    case "UNDO_MOVE":
      if (state.phase !== "move" || !state.moveHistory.length) return state;
      break;
    case "END_TURN":
      if (!["landed", "rest"].includes(state.phase)) return state;
      break;
    case "USE_CARD":
      if (!validCard(state, action.index, action.target)) return state;
      break;
    case "BUY_PROPERTY": {
      const prop = PROPERTY[action.property];
      if (
        state.phase !== "landed" ||
        !prop ||
        prop.station !== p.station ||
        state.owners[prop.id] !== undefined ||
        p.cash < prop.price
      )
        return state;
      break;
    }
    case "BUY_CARD":
      if (
        state.phase !== "landed" ||
        STATION[p.station].kind !== "shop" ||
        !CARDS[action.card] ||
        p.cards.length >= 8 ||
        p.cash < CARDS[action.card].price
      )
        return state;
      break;
    case "DISCARD_CARD":
      if (
        !["action", "landed"].includes(state.phase) ||
        !Number.isInteger(action.index) ||
        !p.cards[action.index]
      )
        return state;
      break;
    default:
      return state;
  }
  const s = clone(state),
    player = s.players[s.current];
  switch (action.type) {
    case "ROLL":
      startMovement(s, [1 + integer(s, 6)]);
      break;
    case "MOVE":
      s.moveHistory.push({
        players: structuredClone(s.players),
        poverty: s.poverty ? { ...s.poverty } : null,
      });
      transferPoverty(s, action.station);
      player.station = action.station;
      s.path.push(action.station);
      s.remaining--;
      if (!s.remaining) land(s);
      break;
    case "UNDO_MOVE": {
      const snap = s.moveHistory.pop()!;
      s.players = snap.players;
      s.poverty = snap.poverty;
      s.path.pop();
      s.remaining++;
      break;
    }
    case "END_TURN":
      endTurn(s);
      break;
    case "USE_CARD":
      useCard(s, action.index, action.target);
      break;
    case "BUY_PROPERTY": {
      const prop = PROPERTY[action.property];
      player.cash -= prop.price;
      s.owners[prop.id] = s.current;
      addLog(
        s,
        `${player.name}が${STATION[prop.station].name}の「${prop.name}」を${prop.price.toLocaleString()}万円で購入。`,
        "good",
      );
      if (isMonopoly(s, prop.station, s.current))
        addLog(
          s,
          `${player.name}が${STATION[prop.station].name}を独占！ 決算収益2倍。`,
          "good",
        );
      break;
    }
    case "BUY_CARD":
      player.cash -= CARDS[action.card].price;
      player.cards.push(action.card);
      addLog(s, `${player.name}が「${CARDS[action.card].name}」を購入。`);
      break;
    case "DISCARD_CARD": {
      const id = player.cards.splice(action.index, 1)[0];
      addLog(s, `${player.name}が「${CARDS[id].name}」を捨てた。`);
      break;
    }
  }
  return s;
}
