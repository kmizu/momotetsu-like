import {
  Action,
  Battle,
  CardId,
  Fighter,
  GameOptions,
  GameState,
  Monster,
  Move,
  Player,
  Popup,
  SettlementRow,
  SpoilsChoice,
} from './types';
import { PROPERTY_INDEX, START_STATION, STATIONS, distance, neighbors, stationById } from './board';
import { CARDS, HAND_MAX, SHOP_ITEMS, ShopItem, pickCard } from './cards';
import { bossMonster, expToNext, monsterMove, resolveRound, wildMonster } from './battle';
import { JOBS, jobs, canSpecial, prepare } from './tactics';
import { rngNext } from './rng';

export const PLAYER_COLORS = ['#e8413c', '#2f7de1', '#f2b01e', '#2fae5a'];
const NICKNAMES = ['へっぽこ', '万年補欠', 'からっけつ', 'ねぼすけ', 'おさがり', 'うっかり', 'すっとこ'];
export const MAX_ROUNDS = 10;

// ---- 参照用の関数（state を変えない） ----
export const currentPlayer = (s: GameState): Player => s.players[s.turn];
export const yearOf = (s: GameState) => Math.floor(s.month / 12) + 1;
export const monthOf = (s: GameState) => ((s.month + 3) % 12) + 1;
export const season = (s: GameState) => ['冬', '春', '夏', '秋'][Math.floor((monthOf(s) % 12) / 3)];
export const displayName = (p: Player) => (p.nickname ? `${p.nickname}${p.name}` : p.name);

export const ownedProperties = (s: GameState, playerId: number): string[] =>
  Object.keys(s.owners).filter((id) => s.owners[id] === playerId);

export const totalAssets = (s: GameState, playerId: number): number =>
  s.players[playerId].money +
  ownedProperties(s, playerId).reduce((sum, id) => sum + PROPERTY_INDEX[id].def.price, 0);

export const fighterOf = (p: Player): Fighter => ({
  name: p.name,
  level: p.level,
  hp: p.hp,
  maxHp: p.maxHp,
  atk: p.atk + p.weapon,
  def: p.def + p.armor,
  spd: p.spd,
});

/** いま操作すべきプレイヤー */
export const actorId = (s: GameState): number => {
  if (s.phase === 'reaction' && s.threat) return s.threat.target;
  if (s.phase === 'battle' && s.battle) {
    const b = s.battle;
    if (!b.winner && b.kind === 'pvp' && b.moveA !== null && b.defender !== null) return b.defender;
    return b.attacker;
  }
  if (s.phase === 'battleSpoils' && s.spoils) return s.spoils.winner;
  return s.turn;
};

export const legalSteps = (s: GameState): string[] => {
  if (s.phase !== 'moving') return [];
  const ns = neighbors(currentPlayer(s).pos);
  const prev = s.path[s.path.length - 2];
  const forward = ns.filter((n) => n !== prev);
  return forward.length ? forward : ns; // 行き止まりなら引き返せる
};

export const itemPrice = (p: Player, item: ShopItem): number => {
  if (item.id === 'weapon') return item.basePrice * (p.weapon / 2 + 1);
  if (item.id === 'armor') return item.basePrice * (p.armor / 2 + 1);
  return item.basePrice;
};

export const availableSpoils = (s: GameState): SpoilsChoice[] => {
  if (!s.spoils) return [];
  const loser = s.players[s.spoils.loser];
  const out: SpoilsChoice[] = [];
  if (loser.money > 0) out.push('money');
  if (ownedProperties(s, loser.id).length) out.push('property');
  if (loser.cards.length && s.players[s.spoils.winner].cards.length < HAND_MAX) out.push('card');
  out.push('nickname');
  return out;
};

export const ranking = (s: GameState): Player[] =>
  [...s.players].sort((a, b) => totalAssets(s, b.id) - totalAssets(s, a.id));

// ---- 内部ヘルパー（複製した state を書き換える） ----
const rand = (s: GameState): number => {
  const [v, next] = rngNext(s.seed);
  s.seed = next;
  return v;
};
const ri = (s: GameState, n: number) => Math.floor(rand(s) * n);
const pick = <T>(s: GameState, arr: T[]): T => arr[ri(s, arr.length)];
const say = (s: GameState, line: string) => {
  s.log.push(line);
  if (s.log.length > 60) s.log.splice(0, s.log.length - 60);
};
const popup = (s: GameState, p: Popup) => {
  s.popup = p;
  s.phase = 'event';
  say(s, `${p.title} ${p.lines.join(' ')}`);
};
const others = (s: GameState, p: Player) => s.players.filter((o) => o.id !== p.id);
const yen = (n: number) => `${n.toLocaleString()}万円`;

const isUnderdog = (s: GameState, p: Player) =>
  s.players.length > 1 && others(s, p).every((o) => totalAssets(s, o.id) > totalAssets(s, p.id));

const settleDebt = (s: GameState, p: Player) => {
  while (p.money < 0) {
    const mine = ownedProperties(s, p.id).sort(
      (a, b) => PROPERTY_INDEX[a].def.price - PROPERTY_INDEX[b].def.price,
    );
    if (!mine.length) return;
    const def = PROPERTY_INDEX[mine[0]].def;
    delete s.owners[mine[0]];
    p.money += Math.floor(def.price / 2);
    say(s, `${p.name}は「${def.name}」を${yen(Math.floor(def.price / 2))}で手放した`);
  }
};

const gainExp = (s: GameState, p: Player, amount: number): string[] => {
  const lines = [`${p.name}は経験値${amount}を手に入れた`];
  p.exp += amount;
  while (p.exp >= expToNext(p.level)) {
    p.exp -= expToNext(p.level);
    p.level++;
    const hpUp = 4 + ri(s, 4);
    p.maxHp += hpUp;
    p.hp += hpUp;
    p.atk += 1 + ri(s, 2);
    p.def += 1 + ri(s, 2);
    p.spd += ri(s, 2);
    lines.push(`★ ${p.name}はレベル${p.level}に上がった！`);
  }
  return lines;
};

const pickDestination = (s: GameState, from: string): string => {
  const cands = STATIONS.filter(
    (st) => st.kind === 'property' && st.id !== s.destination && distance(from, st.id) >= 4,
  );
  return pick(s, cands).id;
};

const startBattle = (
  s: GameState,
  kind: Battle['kind'],
  defender: number | null,
  monster: Monster | null,
  remote = false,
) => {
  const p = currentPlayer(s);
  s.battle = {
    kind,
    attacker: p.id,
    defender,
    monster,
    stationId: p.pos,
    remote,
    charge: [
      p.job === 'driver' ? 2 : 1,
      monster ? 2 : defender !== null && s.players[defender].job === 'driver' ? 2 : 1,
    ],
    intent: monster ? monsterMove(monster, () => rand(s)) : null,
    round: 1,
    moveA: null,
    last: null,
    log: [],
    winner: null,
  };
  s.phase = 'battle';
  const foe = monster ? monster.name : s.players[defender!].name;
  say(s, `${p.name} と ${foe} の戦いがはじまった！`);
};

/** 勝敗が決まった瞬間に報酬・ペナルティを反映する */
const settleBattle = (s: GameState) => {
  const b = s.battle!;
  const a = s.players[b.attacker];
  const out = (line: string) => {
    b.log.push(line);
    say(s, line);
  };
  const knockOut = (loser: Player) => {
    loser.skip = Math.max(1, loser.skip);
    if (loser.cards.length < HAND_MAX) loser.cards.push('guard');
    loser.hp = loser.maxHp;
    out(`${loser.name}は目を回した… 1回休み`);
  };
  if (b.kind === 'pvp') {
    const d = s.players[b.defender!];
    const [w, l] = b.winner === 'a' ? [a, d] : [d, a];
    w.wins++;
    out(`${w.name}の勝ち！`);
    gainExp(s, w, 10 + l.level * 8).forEach(out);
    knockOut(l);
    s.spoils = { winner: w.id, loser: l.id };
    return;
  }
  const m = b.monster!;
  if (b.winner === 'a') {
    out(`${m.name}をやっつけた！ ${yen(m.gold)}を手に入れた`);
    a.wins++;
    a.money += m.gold;
    const loot = drawCard(s, a);
    if (loot) out('「' + CARDS[loot].name + '」を拾った！');
    gainExp(s, a, m.exp).forEach(out);
    if (b.kind === 'boss') {
      delete s.occupied[b.stationId];
      out(`${stationById(b.stationId).name}駅に平和が戻った！`);
    }
  } else {
    const lost = a.money > 0 ? Math.floor(a.money * 0.2) : 0;
    a.money -= lost;
    out(`${a.name}は負けてしまった… ${yen(lost)}を落とした`);
    knockOut(a);
    if (b.kind === 'boss') s.occupied[b.stationId] = { ...m, hp: m.maxHp };
  }
};

const doBattleRound = (s: GameState, ma: Move, mb: Move, cardA?: number, cardB?: number) => {
  const b = s.battle!;
  const a = s.players[b.attacker];
  const d = b.defender !== null ? s.players[b.defender] : null;
  const fa = fighterOf(a),
    fb: Fighter = d ? fighterOf(d) : { ...b.monster! };
  const boost = (p: Player, index?: number) => {
    if (index === undefined) return;
    const [card] = p.cards.splice(index, 1);
    b.log.push(p.name + 'の「' + CARDS[card].name + '」！');
    return card;
  };
  const leftCard = boost(a, cardA),
    rightCard = d ? boost(d, cardB) : undefined;
  b.played = [leftCard ?? null, rightCard ?? null];
  // Monster overdrive is visible before the player commits. Draining
  // charge this round breaks it before damage is calculated.
  prepare(b, a, ma, fa, fb, leftCard);
  if (d) prepare(b, d, mb, fb, fa, rightCard);
  else {
    if (b.charge[1] >= 3) {
      fb.atk += b.kind === 'boss' ? 5 : 3;
      b.log.push(fb.name + 'が暴走！');
    }
    b.charge[1] += mb === 'special' ? -2 : 1;
  }
  b.charge.forEach((v, i) => {
    b.charge[i] = Math.min(3, Math.max(0, v));
  });
  fa.def = Math.max(0, fa.def);
  fb.def = Math.max(0, fb.def);
  const res = resolveRound(fa, fb, ma, mb, () => rand(s));
  b.exchange = { hp: [fa.hp, fb.hp], strikes: res.strikes };
  b.damage = [fa.hp - res.a.hp, fb.hp - res.b.hp];
  b.cardA = undefined;
  a.hp = res.a.hp;
  if (d) d.hp = res.b.hp;
  else b.monster!.hp = res.b.hp;
  b.log.push(...res.log);
  b.last = { a: ma, b: mb };
  b.moveA = null;
  b.round++;
  const bHp = res.b.hp,
    bMax = fb.maxHp;
  if (a.hp <= 0) b.winner = 'b';
  else if (bHp <= 0) b.winner = 'a';
  else if (b.round > MAX_ROUNDS) {
    b.verdict = [a.hp, bHp];
    b.winner = a.hp / a.maxHp > bHp / bMax ? 'a' : 'b';
    b.log.push('残りHPの割合で判定！');
  }
  if (b.winner) settleBattle(s);
  else if (b.monster) {
    const intent = monsterMove(b.monster, () => rand(s));
    b.intent = b.charge[1] === 0 ? 'defend' : intent === 'special' && b.charge[1] < 2 ? 'attack' : intent;
  }
};

const drawCard = (s: GameState, p: Player): CardId | null => {
  if (p.cards.length >= HAND_MAX) return null;
  const id = pickCard(rand(s), isUnderdog(s, p));
  p.cards.push(id);
  return id;
};

const arriveAtDestination = (s: GameState) => {
  const p = currentPlayer(s);
  const st = stationById(p.pos);
  const prize = 500 + 300 * yearOf(s) + ri(s, 5) * 50;
  p.money += prize;
  p.goals++;
  const lines = [`${p.name}が${st.name}駅に一番乗り！`, `賞金${yen(prize)}を手に入れた`];
  lines.push(...gainExp(s, p, 8));
  const rivals = others(s, p);
  if (rivals.length) {
    const far = rivals.reduce((x, y) => (distance(y.pos, st.id) > distance(x.pos, st.id) ? y : x));
    s.jinx = far.id;
    lines.push(`いちばん遠かった${far.name}に、やくびょんが取り憑いた！`);
  }
  s.destination = pickDestination(s, p.pos);
  lines.push(`次の目的地は ${stationById(s.destination).name}駅！`);
  popup(s, { title: '目的地に到着！', lines, icon: 'flag', next: 'square' });
};

export function encounter(s: GameState, id: string) {
  const st = stationById(id);
  return (
    s.occupied[id] ||
    (st.kind === 'wild'
      ? wildMonster(st.region, yearOf(s), () => ((st.x + st.y + yearOf(s)) % 2) * 0.5)
      : null)
  );
}

const squareEffect = (s: GameState) => {
  const p = currentPlayer(s);
  const st = stationById(p.pos);
  const year = yearOf(s);
  if (p.pos === s.destination) return arriveAtDestination(s);
  switch (st.kind) {
    case 'property': {
      if (s.occupied[st.id]) return startBattle(s, 'boss', null, s.occupied[st.id]);
      if (st.properties.some((d) => s.owners[d.id] === undefined)) {
        s.phase = 'buy';
        return;
      }
      const owner = s.owners[st.properties[0].id];
      const monopoly = st.properties.every((d) => s.owners[d.id] === owner);
      if (monopoly && owner !== p.id) {
        const toll = Math.round(st.properties.reduce((sum, d) => sum + d.price, 0) * 0.1);
        p.money -= toll;
        s.players[owner].money += toll;
        return popup(s, {
          title: '独占駅の通行料',
          icon: 'loss',
          next: 'endTurn',
          lines: [`ここは${s.players[owner].name}の独占駅！`, `${p.name}は${yen(toll)}を支払った`],
        });
      }
      return endTurn(s);
    }
    case 'blue': {
      const amt = (60 + ri(s, 10) * 10) * year * (season(s) === '夏' ? 2 : 1);
      p.money += amt;
      return popup(s, {
        title: 'プラス駅',
        lines: [`${p.name}は${yen(amt)}を手に入れた`],
        icon: 'coin',
        next: 'endTurn',
      });
    }
    case 'red': {
      const amt = (40 + ri(s, 9) * 10) * year * (season(s) === '冬' ? 2 : 1);
      p.money -= amt;
      return popup(s, {
        title: 'マイナス駅',
        lines: [`${p.name}は${yen(amt)}を失った`],
        icon: 'loss',
        next: 'endTurn',
      });
    }
    case 'yellow': {
      const id = drawCard(s, p);
      return popup(s, {
        title: 'カード駅',
        icon: 'card',
        next: 'endTurn',
        lines: id
          ? [`${p.name}は「${CARDS[id].name}」を手に入れた`, CARDS[id].text]
          : ['カードがいっぱいで持てなかった…'],
      });
    }
    case 'shop':
      p.hp = p.maxHp;
      say(s, `${p.name}は駅前の店でひと休み。HPが全回復した`);
      s.phase = 'shop';
      return;
    case 'wild':
      return startBattle(s, 'wild', null, encounter(s, st.id));
  }
};

const land = (s: GameState) => {
  const p = currentPlayer(s);
  const here = others(s, p).filter((o) => o.pos === p.pos);
  if (here.length) {
    s.duelTargets = here.map((o) => o.id);
    s.phase = 'duelOffer';
    return;
  }
  squareEffect(s);
};

const jinxMischief = (s: GameState, p: Player) => {
  const year = yearOf(s);
  const kinds: string[] = [];
  if (p.money > 0) kinds.push('money');
  const mine = ownedProperties(s, p.id);
  if (mine.length) kinds.push('property');
  if (p.cards.length) kinds.push('card');
  const kind = kinds.length ? pick(s, kinds) : 'none';
  let line: string;
  if (kind === 'money') {
    const amt = Math.max(20 * year, Math.floor(p.money * (0.1 + rand(s) * 0.15)));
    p.money -= amt;
    line = `「落としちゃった！」 ${yen(amt)}がどこかへ消えた`;
  } else if (kind === 'property') {
    const id = pick(s, mine);
    const def = PROPERTY_INDEX[id].def;
    delete s.owners[id];
    p.money += Math.floor(def.price / 2);
    line = `「売っといたよ！」 「${def.name}」を半値で売り飛ばされた`;
  } else if (kind === 'card') {
    const i = ri(s, p.cards.length);
    const [id] = p.cards.splice(i, 1);
    line = `「これ、たべちゃった！」 「${CARDS[id].name}」がなくなった`;
  } else {
    const amt = 30 * year;
    p.money -= amt;
    line = `「ツケにしといたよ！」 ${yen(amt)}の借金がふえた`;
  }
  popup(s, {
    title: `やくびょんのいたずら`,
    lines: [`${p.name}に取り憑いたやくびょんが…`, line],
    icon: 'jinx',
    next: 'endTurn',
  });
};

const spawnBoss = (s: GameState) => {
  if (Object.keys(s.occupied).length >= 2 || rand(s) >= 0.2) return;
  const cands = STATIONS.filter(
    (st) =>
      st.kind === 'property' &&
      !s.occupied[st.id] &&
      st.id !== s.destination &&
      st.id !== START_STATION &&
      s.players.every((p) => p.pos !== st.id),
  );
  if (!cands.length) return;
  const st = pick(s, cands);
  const boss = bossMonster(yearOf(s), () => rand(s));
  s.occupied[st.id] = boss;
  say(s, `⚠ ${boss.name}が${st.name}駅を占拠した！ 収益が止まる…`);
};

export const stationIncome = (s: GameState, playerId: number, stationId: string): number => {
  if (s.occupied[stationId]) return 0;
  const st = stationById(stationId);
  const mine = st.properties.filter((d) => s.owners[d.id] === playerId);
  const base = mine.reduce((sum, d) => sum + (d.price * d.rate) / 100, 0);
  return Math.round(
    base *
      (s.players[playerId].job === 'trader' ? 1.25 : 1) *
      (mine.length && mine.length === st.properties.length ? 2 : 1),
  );
};

const doSettlement = (s: GameState) => {
  const rows: SettlementRow[] = s.players.map((p) => {
    const income = STATIONS.reduce((sum, st) => sum + stationIncome(s, p.id, st.id), 0);
    p.money += income;
    p.hp = p.maxHp;
    settleDebt(s, p);
    return { playerId: p.id, income, money: p.money, assets: totalAssets(s, p.id) };
  });
  s.settlement = rows;
  s.phase = 'settlement';
  say(s, `${yearOf(s) - 1}年目の決算！`);
};

/** 次の席へ。決算に入ったら true */
const nextSeat = (s: GameState): boolean => {
  s.turn = (s.turn + 1) % s.players.length;
  if (s.turn !== 0) return false;
  s.month++;
  if (s.month % 12 === 0) {
    doSettlement(s);
    return true;
  }
  spawnBoss(s);
  return false;
};

const startTurn = (s: GameState) => {
  while (currentPlayer(s).skip > 0) {
    const p = currentPlayer(s);
    p.skip--;
    say(s, `${p.name}は1回休み`);
    if (nextSeat(s)) return;
  }
  const p = currentPlayer(s);
  const id = s.month > 0 ? drawCard(s, p) : null;
  if (id) say(s, p.name + 'に「' + CARDS[id].name + '」が届いた');
  p.hp = Math.min(p.maxHp, p.hp + 2);
  s.phase = 'turnStart';
};

function endTurn(s: GameState) {
  const p = currentPlayer(s);
  if (s.jinx === p.id && !s.jinxDone) {
    s.jinxDone = true;
    return jinxMischief(s, p);
  }
  settleDebt(s, p);
  s.jinxDone = false;
  s.cardUsed = false;
  s.diceCount = 1;
  s.dice = [];
  s.stepsLeft = 0;
  s.path = [];
  s.battle = null;
  s.spoils = null;
  s.popup = null;
  s.duelTargets = [];
  if (nextSeat(s)) return;
  startTurn(s);
}

const playCard = (s: GameState, index: number, targetId?: number): boolean => {
  const p = currentPlayer(s);
  const id = p.cards[index];
  if (s.cardUsed || id === undefined) return false;
  const def = CARDS[id];
  const t = def.needsTarget ? s.players.find((o) => o.id === targetId && o.id !== p.id) : undefined;
  if (def.needsTarget && !t) return false;
  if (id === 'guard' && s.jinx !== p.id) return false;
  p.cards.splice(index, 1);
  s.cardUsed = true;
  if (t && (t.cards.length >= 2 || t.cards.includes('guard'))) {
    s.threat = { id, target: t.id };
    s.phase = 'reaction';
    say(s, p.name + 'が' + t.name + 'に「' + def.name + '」！');
    return true;
  }
  return resolveCard(s, id, t);
};

function resolveCard(s: GameState, id: CardId, t?: Player) {
  const p = currentPlayer(s),
    def = CARDS[id];
  const year = yearOf(s);
  const lines: string[] = [];
  switch (id) {
    case 'challenge':
      startBattle(s, 'pvp', t!.id, null, true);
      return true;
    case 'guard':
      s.jinx = null;
      lines.push('やくびょんを追い払った！');
      break;
    case 'switch':
      [p.pos, t!.pos] = [t!.pos, p.pos];
      lines.push(
        p.name +
          'は' +
          stationById(p.pos).name +
          '駅、' +
          t!.name +
          'は' +
          stationById(t!.pos).name +
          '駅へ！',
      );
      break;
    case 'stop':
      s.diceCount = 0;
      lines.push('次の出目は必ず1！');
      break;
    case 'express':
      s.diceCount = 2;
      lines.push('サイコロが2個になった！');
      break;
    case 'limited':
      s.diceCount = 3;
      lines.push('サイコロが3個になった！');
      break;
    case 'bento':
      p.hp = p.maxHp;
      lines.push('HPが全回復した！');
      break;
    case 'warp': {
      const near = STATIONS.filter((st) => {
        const d = distance(st.id, s.destination);
        return d >= 1 && d <= 3;
      });
      p.pos = pick(s, near).id;
      lines.push(`${stationById(p.pos).name}駅までひとっとび！`);
      break;
    }
    case 'blow': {
      const far = STATIONS.filter((st) => distance(st.id, t!.pos) >= 6);
      t!.pos = pick(s, far).id;
      lines.push(`${t!.name}は${stationById(t!.pos).name}駅まで吹き飛ばされた！`);
      break;
    }
    case 'bind':
      t!.skip = 2;
      lines.push(`${t!.name}は2回休みになった！`);
      break;
    case 'debt': {
      const amt = 150 * year;
      t!.money -= amt;
      settleDebt(s, t!);
      lines.push(`${t!.name}は${yen(amt)}を支払わされた！`);
      break;
    }
    case 'steal': {
      const theirs = ownedProperties(s, t!.id);
      if (theirs.length) {
        const pid = pick(s, theirs);
        s.owners[pid] = p.id;
        lines.push(`${t!.name}の「${PROPERTY_INDEX[pid].def.name}」をうばった！`);
      } else lines.push(`${t!.name}は物件を持っていなかった…`);
      break;
    }
    case 'shred': {
      const n = Math.min(2, t!.cards.length);
      for (let i = 0; i < n; i++) t!.cards.splice(ri(s, t!.cards.length), 1);
      lines.push(`${t!.name}のカード${n}枚がこなごなになった！`);
      break;
    }
    case 'pass':
      s.jinx = t!.id;
      lines.push(`やくびょんが${t!.name}に取り憑いた！`);
      break;
  }
  popup(s, { title: `${p.name}は「${def.name}」を使った`, lines, icon: 'card', next: 'turnStart' });
  return true;
}

const applySpoils = (s: GameState, choice: SpoilsChoice): boolean => {
  if (!s.spoils || !availableSpoils(s).includes(choice)) return false;
  const w = s.players[s.spoils.winner],
    l = s.players[s.spoils.loser];
  let line: string;
  if (choice === 'money') {
    const amt = Math.floor(l.money * 0.3);
    l.money -= amt;
    w.money += amt;
    line = `${l.name}から${yen(amt)}をうばった！`;
  } else if (choice === 'property') {
    const best = ownedProperties(s, l.id).sort(
      (a, b) => PROPERTY_INDEX[b].def.price - PROPERTY_INDEX[a].def.price,
    )[0];
    s.owners[best] = w.id;
    line = `${l.name}の「${PROPERTY_INDEX[best].def.name}」をうばった！`;
  } else if (choice === 'card') {
    const [id] = l.cards.splice(ri(s, l.cards.length), 1);
    if (w.cards.length < HAND_MAX) w.cards.push(id);
    line = `${l.name}の「${CARDS[id].name}」をうばった！`;
  } else {
    l.nickname = pick(
      s,
      NICKNAMES.filter((n) => n !== l.nickname),
    );
    line = `${l.name}は今日から「${displayName(l)}」だ！`;
  }
  const next = w.id === s.turn ? (s.battle?.remote ? 'turnStart' : 'square') : 'endTurn';
  s.battle = null;
  s.spoils = null;
  popup(s, { title: `${w.name}の戦利品`, lines: [line], icon: 'skull', next });
  return true;
};

const apply = (s: GameState, a: Action): boolean => {
  const p = currentPlayer(s);
  switch (a.type) {
    case 'roll': {
      if (s.phase !== 'turnStart') return false;
      s.dice = !s.diceCount ? [1] : Array.from({ length: s.diceCount }, () => 1 + ri(s, 6));
      s.stepsLeft = s.dice.reduce((x, y) => x + y, 0);
      s.path = [p.pos];
      s.phase = 'moving';
      say(s, `${p.name}のサイコロ: ${s.dice.join(' + ')}`);
      return true;
    }
    case 'step': {
      if (!legalSteps(s).includes(a.to)) return false;
      p.pos = a.to;
      s.path.push(a.to);
      s.stepsLeft--;
      if (s.jinx === p.id) {
        const victim = others(s, p).find((o) => o.pos === a.to);
        if (victim) {
          s.jinx = victim.id;
          s.jinxDone = false;
          say(s, `すれ違いざまに、やくびょんが${victim.name}へ乗り移った！`);
        }
      }
      if (s.stepsLeft === 0) land(s);
      return true;
    }
    case 'duel':
      if (s.phase !== 'duelOffer' || !s.duelTargets.includes(a.targetId)) return false;
      startBattle(s, 'pvp', a.targetId, null);
      return true;
    case 'skipDuel':
      if (s.phase !== 'duelOffer') return false;
      squareEffect(s);
      return true;
    case 'buy': {
      const info = PROPERTY_INDEX[a.propertyId];
      if (s.phase !== 'buy' || !info || info.stationId !== p.pos) return false;
      if (s.owners[a.propertyId] !== undefined || p.money < info.def.price) return false;
      p.money -= info.def.price;
      s.owners[a.propertyId] = p.id;
      say(s, `${p.name}は「${info.def.name}」を${yen(info.def.price)}で買った`);
      if (stationById(p.pos).properties.every((d) => s.owners[d.id] !== undefined)) endTurn(s);
      return true;
    }
    case 'skipBuy':
      if (s.phase !== 'buy') return false;
      endTurn(s);
      return true;
    case 'shopBuy': {
      const item = SHOP_ITEMS.find((i) => i.id === a.itemId);
      if (s.phase !== 'shop' || !item) return false;
      const price = itemPrice(p, item);
      if (p.money < price || (item.card && p.cards.length >= HAND_MAX)) return false;
      p.money -= price;
      if (item.card) p.cards.push(item.card);
      else if (item.id === 'weapon') p.weapon += 2;
      else p.armor += 2;
      say(s, `${p.name}は「${item.name}」を買った`);
      return true;
    }
    case 'leaveShop':
      if (s.phase !== 'shop') return false;
      endTurn(s);
      return true;
    case 'useCard':
      if (s.phase !== 'turnStart') return false;
      return playCard(s, a.index, a.targetId);
    case 'react': {
      if (s.phase !== 'reaction' || !s.threat) return false;
      const { id, target } = s.threat,
        t = s.players[target];
      const indices = Array.from(new Set(a.discard));
      if (indices.length !== a.discard.length || indices.some((i) => !Number.isInteger(i) || !t.cards[i]))
        return false;
      s.threat = null;
      if (!indices.length) return resolveCard(s, id, t);
      if (indices.length !== 2 && !(indices.length === 1 && t.cards[indices[0]] === 'guard')) return false;
      indices.sort((x, y) => y - x).forEach((i) => t.cards.splice(i, 1));
      popup(s, {
        title: '妨害を防いだ！',
        lines: [t.name + 'は手札を' + indices.length + '枚使って「' + CARDS[id].name + '」を無効にした！'],
        icon: 'card',
        next: 'turnStart',
      });
      return true;
    }
    case 'battleMove': {
      const b = s.battle;
      if (s.phase !== 'battle' || !b || b.winner) return false;
      const acting = s.players[actorId(s)];
      if (a.card !== undefined && (!Number.isInteger(a.card) || !acting.cards[a.card])) return false;
      if (a.move === 'special' && !canSpecial(b, acting)) return false;
      if (b.kind === 'pvp') {
        if (b.moveA === null) {
          b.moveA = a.move;
          b.cardA = a.card;
          return true;
        }
        doBattleRound(s, b.moveA, a.move, b.cardA, a.card);
      } else {
        doBattleRound(s, a.move, b.intent!, a.card);
      }
      return true;
    }
    case 'spoils':
      if (s.phase !== 'battleSpoils') return false;
      return applySpoils(s, a.choice);
    case 'ack': {
      if (s.phase === 'event' && s.popup) {
        const next = s.popup.next;
        s.popup = null;
        if (next === 'endTurn') endTurn(s);
        else if (next === 'square') squareEffect(s);
        else s.phase = 'turnStart';
        return true;
      }
      if (s.phase === 'settlement') {
        s.settlement = null;
        if (s.month / 12 >= s.years) {
          s.phase = 'gameOver';
          say(s, 'ゲーム終了！');
        } else startTurn(s);
        return true;
      }
      if (s.phase === 'battle' && s.battle && s.battle.winner) {
        if (s.battle.kind === 'pvp') s.phase = 'battleSpoils';
        else if (s.battle.kind === 'boss' && s.battle.winner === 'a') {
          s.battle = null;
          squareEffect(s);
        } else endTurn(s);
        return true;
      }
      return false;
    }
  }
};

export const createGame = (opts: GameOptions): GameState => {
  const s: GameState = {
    seed: opts.seed | 0,
    players: opts.seats.slice(0, 4).map((seat, i): Player => {
      const job = seat.job || jobs[i],
        j = JOBS[job];
      return {
        job,
        goals: 0,
        wins: 0,
        id: i,
        name: seat.name,
        nickname: null,
        kind: seat.kind,
        color: PLAYER_COLORS[i],
        pos: START_STATION,
        money: 1000,
        level: 1,
        exp: 0,
        hp: j.hp,
        maxHp: j.hp,
        atk: j.atk,
        def: j.def,
        spd: j.spd,
        weapon: 0,
        armor: 0,
        cards: [
          'express',
          'challenge',
          job === 'mage' ? 'bind' : job === 'trader' ? 'debt' : job === 'ninja' ? 'switch' : 'stop',
        ],
        skip: 0,
      };
    }),
    threat: null,
    turn: 0,
    month: 0,
    years: Math.max(1, opts.years),
    phase: 'turnStart',
    dice: [],
    diceCount: 1,
    stepsLeft: 0,
    path: [],
    destination: '',
    owners: {},
    occupied: {},
    jinx: null,
    jinxDone: false,
    cardUsed: false,
    duelTargets: [],
    battle: null,
    spoils: null,
    popup: null,
    settlement: null,
    log: [],
  };
  s.destination = pickDestination(s, START_STATION);
  say(s, `最初の目的地は ${stationById(s.destination).name}駅！`);
  return s;
};

/** 不正な action は元の state をそのまま返す */
export const reduce = (state: GameState, action: Action): GameState => {
  const s: GameState = JSON.parse(JSON.stringify(state));
  return apply(s, action) ? s : state;
};