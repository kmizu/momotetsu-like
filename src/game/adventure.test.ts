import { chooseAction } from './cpu';
import { CARDS, CARD_IDS, HAND_MAX } from './cards';
import { BOOSTS, JOBS, jobs } from './tactics';
import { routes } from './routes';
import { actorId, createGame, encounter, legalSteps, reduce, stationIncome } from './reducer';
import { bossMonster } from './battle';
import { GameState, CardId, Move } from './types';
import { STATIONS, neighbors } from './board';

function fresh(seed = 27, years = 1) {
  return createGame({ seed, years, seats: jobs.map((job) => ({ job, name: job, kind: 'cpu' })) });
}
function cast(id: CardId) {
  const s = fresh();
  s.players[0].cards = [id];
  s.players[1].cards = ['guard', 'warp', 'express'];
  return reduce(s, { type: 'useCard', index: 0, targetId: 1 });
}
function duel() {
  const s = fresh();
  s.duelTargets = [1];
  s.phase = 'duelOffer';
  return reduce(s, { type: 'duel', targetId: 1 });
}
const move = (s: GameState, m: Move, card?: number) => reduce(s, { type: 'battleMove', move: m, card });

test('全職業は選択した初期能力を持ち、全カードに戦闘効果がある', () => {
  const s = fresh();
  for (const p of s.players) expect(p.hp).toBe(JOBS[p.job].hp);
  expect(CARD_IDS.length).toBe(14);
  for (const id of CARD_IDS) {
    expect(CARDS[id].text).toBeTruthy();
    expect(BOOSTS[id].text).toBeTruthy();
    const a = duel();
    a.players[0].cards = [id];
    a.players[0].hp = 7;
    const b = move(move(a, 'defend', 0), 'defend');
    expect(b.players[0].cards).toHaveLength(0);
    expect(b.battle?.log.join('')).toContain(CARDS[id].name);
    if (BOOSTS[id].heal) expect(b.players[0].hp).toBe(7 + BOOSTS[id].heal!);
  }
});

test('攻撃側の選択は同時解決まで伏せ、両者のカードを同時消費。補正は残さない', () => {
  const s = duel();
  const hidden = move(s, 'special', 0);
  expect(actorId(hidden)).toBe(1);
  expect(hidden.players).toEqual(s.players);
  expect(hidden.battle?.log).toHaveLength(0);
  expect(move(hidden, 'attack', 99)).toBe(hidden);
  const t = move(hidden, 'defend', 2);
  expect(t.players[0].cards).toEqual(['challenge', 'stop']);
  expect(t.players[1].cards).toEqual(['express', 'challenge']);
  expect(t.battle?.charge).toEqual([0, 3]);
  expect(t.players[0].atk).toBe(s.players[0].atk);
  expect(move(t, 'special')).toBe(t);
  expect(t.players[1].hp).toBeLessThan(s.players[1].hp);
  expect(t.players[1].hp).toBeGreaterThan(move(hidden, 'defend').players[1].hp);
});
test('職業の違いが必殺コスト・回復・配当に出る', () => {
  const s = duel();
  const after = move(move(s, 'attack'), 'special');
  expect(after.battle!.charge[1]).toBe(0);
  const a = fresh();
  a.owners['aomori-0'] = 2;
  expect(stationIncome(a, 2, 'aomori')).toBe(25);
  a.turn = 2;
  a.phase = 'duelOffer';
  a.duelTargets = [1];
  a.players[2].hp = 5;
  const trader = reduce(a, { type: 'duel', targetId: 1 });
  expect(move(move(trader, 'defend'), 'counter').players[2].hp).toBe(9);
});

test('防御は同じカードの二重指定を拒否。結界1枚か任意の2枚で防げる', () => {
  const s = cast('bind');
  expect(s.phase).toBe('reaction');
  expect(actorId(s)).toBe(1);
  for (const discard of [[1, 1], [1], [2, 8], [0, 1, 2]])
    expect(reduce(s, { type: 'react', discard })).toBe(s);
  for (const discard of [[0], [1, 2]]) {
    const t = reduce(s, { type: 'react', discard });
    expect(t.players[1].cards).toHaveLength(3 - discard.length);
    expect(t.players[1].skip).toBe(0);
    expect(reduce(t, { type: 'ack' }).phase).toBe('turnStart');
  }
  const hit = reduce(s, { type: 'react', discard: [] });
  expect(hit.players[1].skip).toBe(2);
});
test('果たし状で勝った後は戦利品を受け取り、カード再利用なしで旅に戻る', () => {
  const t = reduce(cast('challenge'), { type: 'react', discard: [] });
  t.players[0].spd = 30;
  t.players[0].atk = 99;
  const done = move(move(t, 'attack'), 'attack');
  const next = reduce(reduce(reduce(done, { type: 'ack' }), { type: 'spoils', choice: 'money' }), {
    type: 'ack',
  });
  expect(next.phase).toBe('turnStart');
  expect(next.cardUsed).toBe(true);
  expect(next.players[0].money).toBe(1300);
});
test('占拠ボスと予兆が一致し、奪還した駅で買い物できる', () => {
  let s = fresh();
  s.occupied.chiba = bossMonster(1, () => 0.1);
  s.players[0].atk = 120;
  s.players[0].spd = 40;
  s.phase = 'moving';
  s.stepsLeft = 1;
  s.path = ['tokyo'];
  s = reduce(s, { type: 'step', to: 'chiba' });
  expect(s.battle?.monster).toEqual(encounter(s, 'chiba'));
  const intent = s.battle!.intent;
  s = move(s, 'attack');
  expect(s.battle?.last?.b).toBe(intent);
  expect(s.occupied.chiba).toBeUndefined();
  expect(reduce(s, { type: 'ack' }).phase).toBe('buy');
});
test('各駅停車と自動経路。全駅から最大18歩まで合法な到達先だけを案内', () => {
  const one = reduce(reduce(cast('stop'), { type: 'ack' }), { type: 'roll' });
  expect(one.stepsLeft).toBe(1);
  for (const st of STATIONS) {
    for (const length of [1, 6, 12, 18]) {
      const s = fresh();
      s.phase = 'moving';
      s.players[0].pos = st.id;
      s.path = [st.id];
      s.stepsLeft = length;
      const paths = routes(s);
      expect(paths.length).toBeGreaterThan(0);
      expect(new Set(paths.map((p) => p[length - 1])).size).toBe(paths.length);
      if (length === 1) expect(paths.map((p) => p[0]).sort()).toEqual([...neighbors(st.id)].sort());
      for (const path of paths) {
        if (path.length !== length) throw Error('length');
        const travel = { ...s, players: s.players.map((p) => ({ ...p })), path: [st.id] };
        for (const to of path) {
          if (!legalSteps(travel).includes(to)) throw Error(path.join());
          travel.path.push(to);
          travel.players[0].pos = to;
        }
      }
    }
  }
});
test.each([1, 3, 5, 10])('%i年を完走し、全員のHP・手札・所有者・決算が正常', (years) => {
  let s = fresh(years * 733, years),
    count = 0,
    balances = 0;
  while (s.phase !== 'gameOver' && count++ < 20000) {
    if (s.phase === 'settlement') balances++;
    const t = reduce(s, chooseAction(s));
    if (
      t === s ||
      t.players.some(
        (p) => !Number.isFinite(p.money) || p.hp <= 0 || p.hp > p.maxHp || p.cards.length > HAND_MAX,
      )
    )
      throw Error(s.phase);
    s = t;
  }
  expect(s.phase).toBe('gameOver');
  expect(balances).toBe(years);
  expect(s.month).toBe(years * 12);
  expect(Object.values(s.owners).every((id) => s.players[id])).toBeTruthy();
});
test('初月は全員同じ枚数で、翌月から1枚ずつ補充', () => {
  const s = fresh();
  s.phase = 'buy';
  const next = reduce(s, { type: 'skipBuy' });
  expect(next.players.map((p) => p.cards.length)).toEqual([3, 3, 3, 3]);
  s.turn = 3;
  expect(reduce(s, { type: 'skipBuy' }).players[0].cards).toHaveLength(4);
});
test('暴走したドラゴンから気力を奪うと強化が消え、次の技も変わる', () => {
  let s = fresh();
  s.occupied.chiba = bossMonster(1, () => 0.1);
  s.phase = 'moving';
  s.stepsLeft = 1;
  s.path = ['tokyo'];
  s = reduce(s, { type: 'step', to: 'chiba' });
  s.players[0].cards = ['bind'];
  s.battle!.charge[1] = 3;
  s.battle!.intent = 'special';
  const boosted = move(s, 'defend');
  const stopped = move(s, 'defend', 0);
  expect(boosted.battle!.damage![0]).toBeGreaterThan(stopped.battle!.damage![0]);
  expect(stopped.battle!.charge[1]).toBe(0);
  expect(stopped.battle!.intent).toBe('defend');
  expect(stopped.battle!.played![0]).toBe('bind');
});
test('同率の判定は守備側の勝利。判定前のHPを表示用に保持', () => {
  let s = duel();
  for (let i = 0; i < 10; i++) s = move(move(s, 'defend'), 'defend');
  expect(s.battle!.winner).toBe('b');
  expect(s.battle!.verdict).toEqual([34, 30]);
});
