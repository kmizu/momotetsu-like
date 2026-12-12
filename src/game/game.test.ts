import { EDGES, PROPERTY_INDEX, STATIONS, distance, neighbors, stationById } from './board';
import { resolveRound } from './battle';
import { pickCard } from './cards';
import { chooseAction } from './cpu';
import {
  actorId,
  createGame,
  currentPlayer,
  legalSteps,
  reduce,
  stationIncome,
  totalAssets,
  yearOf,
} from './reducer';
import { Action, Fighter, GameState } from './types';

const game = (n = 2, years = 1, seed = 1) =>
  createGame({
    seats: Array.from({ length: n }, (_, i) => ({ name: `P${i + 1}`, kind: 'cpu' as const })),
    years,
    seed,
  });

const tweak = (s: GameState, f: (d: GameState) => void): GameState => {
  const d: GameState = JSON.parse(JSON.stringify(s));
  f(d);
  return d;
};

const fighter = (over: Partial<Fighter> = {}): Fighter => ({
  name: 'F',
  level: 1,
  hp: 30,
  maxHp: 30,
  atk: 6,
  def: 4,
  spd: 5,
  ...over,
});

describe('盤面', () => {
  test('駅IDは一意で、路線の両端は実在する', () => {
    expect(new Set(STATIONS.map((s) => s.id)).size).toBe(STATIONS.length);
    EDGES.forEach(([a, b]) => {
      stationById(a);
      stationById(b);
    });
  });
  test('全駅が連結で、距離は対称', () => {
    STATIONS.forEach((s) => {
      expect(distance('tokyo', s.id)).toBeLessThan(Infinity);
      expect(distance('tokyo', s.id)).toBe(distance(s.id, 'tokyo'));
    });
    expect(distance('osaka', 'osaka')).toBe(0);
  });
  test('物件駅が20以上あり、駅同士は重ならない', () => {
    expect(STATIONS.filter((s) => s.kind === 'property').length).toBeGreaterThanOrEqual(20);
    STATIONS.forEach((a) =>
      STATIONS.forEach((b) => {
        if (a.id < b.id) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(38);
      }),
    );
  });
});

describe('手番', () => {
  test('サイコロを振ると移動に入り、隣の駅にしか進めない', () => {
    const s = reduce(game(), { type: 'roll' });
    expect(s.phase).toBe('moving');
    expect(s.stepsLeft).toBeGreaterThanOrEqual(1);
    expect(s.stepsLeft).toBeLessThanOrEqual(6);
    expect(reduce(s, { type: 'step', to: 'kagoshima' })).toBe(s);
    const to = neighbors('tokyo')[0];
    expect(currentPlayer(reduce(s, { type: 'step', to })).pos).toBe(to);
  });
  test('来た道へは戻れないが、行き止まりでは引き返せる', () => {
    const s = tweak(game(), (d) => {
      d.phase = 'moving';
      d.stepsLeft = 3;
      d.players[0].pos = 'chiba';
      d.path = ['tokyo', 'chiba'];
    });
    expect(legalSteps(s)).not.toContain('tokyo');
    const dead = tweak(s, (d) => {
      d.players[0].pos = 'tateyama';
      d.path = ['chiba', 'tateyama'];
    });
    expect(legalSteps(dead)).toEqual(['chiba']);
  });
  test('不正な操作は state を変えない', () => {
    const s = game();
    const bad: Action[] = [
      { type: 'ack' },
      { type: 'skipBuy' },
      { type: 'buy', propertyId: 'x' },
      { type: 'useCard', index: 3 },
      { type: 'battleMove', move: 'attack' },
      { type: 'spoils', choice: 'money' },
      { type: 'duel', targetId: 1 },
    ];
    bad.forEach((a) => expect(reduce(s, a)).toBe(s));
  });
});

describe('お金', () => {
  const atBuy = (pos: string, money = 1000) =>
    tweak(game(), (d) => {
      d.phase = 'buy';
      d.players[0].pos = pos;
      d.players[0].money = money;
      d.destination = 'kagoshima';
    });

  test('物件を買うと所持金が減り、足りなければ買えない', () => {
    const s = reduce(atBuy('aomori'), { type: 'buy', propertyId: 'aomori-0' });
    expect(s.owners['aomori-0']).toBe(0);
    expect(s.players[0].money).toBe(960);
    const poor = atBuy('aomori', 10);
    expect(reduce(poor, { type: 'buy', propertyId: 'aomori-0' })).toBe(poor);
  });
  test('独占すると収益が2倍、占拠されるとゼロ', () => {
    const one = tweak(game(), (d) => {
      d.owners['aomori-0'] = 0;
    });
    expect(stationIncome(one, 0, 'aomori')).toBe(20);
    const all = tweak(one, (d) => {
      d.owners['aomori-1'] = 0;
      d.owners['aomori-2'] = 0;
    });
    expect(stationIncome(all, 0, 'aomori')).toBe((20 + 32 + 40) * 2);
    const occ = tweak(all, (d) => {
      d.occupied.aomori = { ...fighter(), sprite: 'dragon', exp: 1, gold: 1, boss: true };
    });
    expect(stationIncome(occ, 0, 'aomori')).toBe(0);
  });
  test('目的地にぴったり止まると賞金が出て、遠い人にやくびょんが憑く', () => {
    const s = tweak(game(), (d) => {
      d.phase = 'moving';
      d.stepsLeft = 1;
      d.players[0].pos = 'takasaki';
      d.path = ['tokyo', 'takasaki'];
      d.destination = 'niigata';
      d.players[1].pos = 'kagoshima';
    });
    const after = reduce(s, { type: 'step', to: 'niigata' });
    expect(after.players[0].money).toBeGreaterThan(1000);
    expect(after.jinx).toBe(1);
    expect(after.destination).not.toBe('niigata');
    expect(after.phase).toBe('event');
    expect(reduce(after, { type: 'ack' }).phase).toBe('buy');
  });
  test('借金になると安い物件から半額で売られる', () => {
    const s = tweak(game(), (d) => {
      d.owners['aomori-0'] = 1;
      d.owners['aomori-2'] = 1;
      d.players[1].money = 0;
      d.players[0].cards = ['debt'];
      d.players[1].cards = [];
    });
    const after = reduce(s, { type: 'useCard', index: 0, targetId: 1 });
    expect(after.owners['aomori-0']).toBeUndefined();
    expect(after.owners['aomori-2']).toBeUndefined();
    expect(after.players[1].money).toBe(-150 + 20 + 250);
  });
  test('総資産は所持金と物件価格の合計', () => {
    const s = tweak(game(), (d) => {
      d.owners['tokyo-2'] = 0;
    });
    expect(totalAssets(s, 0)).toBe(1000 + PROPERTY_INDEX['tokyo-2'].def.price);
  });
});

describe('戦闘', () => {
  const fixed = () => 0.5;
  test('ひっさつ は ぼうぎょ を貫き、カウンター に跳ね返される', () => {
    const pierce = resolveRound(fighter(), fighter(), 'special', 'defend', fixed);
    expect(pierce.b.hp).toBeLessThan(30);
    expect(pierce.a.hp).toBe(30);
    const back = resolveRound(fighter(), fighter(), 'special', 'counter', fixed);
    expect(back.a.hp).toBeLessThan(30);
    expect(back.b.hp).toBe(30);
  });
  test('ぼうぎょ は こうげき を軽減し、カウンター は こうげき に弱い', () => {
    const plain = resolveRound(fighter(), fighter(), 'attack', 'attack', fixed);
    const guarded = resolveRound(fighter(), fighter(), 'attack', 'defend', fixed);
    expect(30 - guarded.b.hp).toBeLessThan(30 - plain.b.hp);
    const punish = resolveRound(fighter(), fighter(), 'attack', 'counter', fixed);
    expect(30 - punish.b.hp).toBeGreaterThan(30 - plain.b.hp);
    expect(punish.a.hp).toBe(30);
  });
  test('倒された側は反撃できない', () => {
    const r = resolveRound(fighter({ spd: 9, atk: 99 }), fighter(), 'attack', 'attack', fixed);
    expect(r.b.hp).toBe(0);
    expect(r.a.hp).toBe(30);
  });

  const duel = () =>
    tweak(game(3), (d) => {
      d.phase = 'duelOffer';
      d.players[0].pos = 'osaka';
      d.players[1].pos = 'osaka';
      d.players[2].pos = 'osaka';
      d.duelTargets = [1, 2];
      d.players[0].atk = 99;
      d.players[0].spd = 99;
    });
  test('決闘は相手を選べて、交互に手を入力する', () => {
    let s = reduce(duel(), { type: 'duel', targetId: 2 });
    expect(s.battle!.defender).toBe(2);
    expect(actorId(s)).toBe(0);
    s = reduce(s, { type: 'battleMove', move: 'attack' });
    expect(actorId(s)).toBe(2);
    s = reduce(s, { type: 'battleMove', move: 'attack' });
    expect(s.battle!.winner).toBe('a');
    expect(s.players[2].skip).toBe(1);
    expect(s.players[0].exp + s.players[0].level * 20).toBeGreaterThan(20);
  });
  test('何も持っていない相手からは あだ名 しか選べず、落ちない', () => {
    let s = reduce(duel(), { type: 'duel', targetId: 1 });
    s = tweak(s, (d) => {
      d.players[1].money = -50;
      d.players[1].cards = [];
    });
    s = reduce(s, { type: 'battleMove', move: 'attack' });
    s = reduce(s, { type: 'battleMove', move: 'attack' });
    s = reduce(s, { type: 'ack' });
    expect(s.phase).toBe('battleSpoils');
    expect(reduce(s, { type: 'spoils', choice: 'money' })).toBe(s);
    expect(reduce(s, { type: 'spoils', choice: 'property' })).toBe(s);
    const named = reduce(s, { type: 'spoils', choice: 'nickname' });
    expect(named.players[1].nickname).toBeTruthy();
  });
  test('魔物に勝つとお金と経験値、十分たまるとレベルが上がる', () => {
    let s = tweak(game(), (d) => {
      d.phase = 'moving';
      d.stepsLeft = 1;
      d.players[0].pos = 'chiba';
      d.path = ['tokyo', 'chiba'];
      d.players[0].atk = 99;
      d.players[0].spd = 99;
      d.players[0].exp = 19;
    });
    s = reduce(s, { type: 'step', to: 'tateyama' });
    expect(s.phase).toBe('battle');
    s = reduce(s, { type: 'battleMove', move: 'attack' });
    expect(s.battle!.winner).toBe('a');
    expect(s.players[0].level).toBeGreaterThan(1);
    expect(s.players[0].money).toBeGreaterThan(1000);
  });
});

describe('カードとやくびょん', () => {
  test('対象が必要なカードは、自分や存在しない相手には使えない', () => {
    const s = tweak(game(), (d) => {
      d.players[0].cards = ['bind'];
      d.players[1].cards = [];
    });
    expect(reduce(s, { type: 'useCard', index: 0 })).toBe(s);
    expect(reduce(s, { type: 'useCard', index: 0, targetId: 0 })).toBe(s);
    expect(reduce(s, { type: 'useCard', index: 0, targetId: 9 })).toBe(s);
    expect(reduce(s, { type: 'useCard', index: 0, targetId: 1 }).players[1].skip).toBe(2);
  });
  test('物件のない相手への乗っ取りは空振りで済む', () => {
    const s = tweak(game(), (d) => {
      d.players[0].cards = ['steal'];
      d.players[1].cards = [];
    });
    const after = reduce(s, { type: 'useCard', index: 0, targetId: 1 });
    expect(after.players[0].cards).toEqual([]);
    expect(after.phase).toBe('event');
  });
  test('最下位はレアカードが出やすい', () => {
    const rare = (underdog: boolean) =>
      Array.from({ length: 1000 }, (_, i) => pickCard(i / 1000, underdog)).filter(
        (c) => c === 'warp' || c === 'steal',
      ).length;
    expect(rare(true)).toBeGreaterThan(rare(false) * 2);
  });
  test('やくびょんは、すれ違った相手に乗り移る', () => {
    const s = tweak(game(), (d) => {
      d.phase = 'moving';
      d.stepsLeft = 2;
      d.path = ['tokyo'];
      d.jinx = 0;
      d.players[1].pos = 'chiba';
    });
    expect(reduce(s, { type: 'step', to: 'chiba' }).jinx).toBe(1);
  });
  test('取り憑かれていると、手番の終わりにいたずらされる', () => {
    const s = tweak(game(), (d) => {
      d.phase = 'shop';
      d.jinx = 0;
      d.players[0].cards = [];
      d.players[0].pos = 'takasaki';
    });
    const after = reduce(s, { type: 'leaveShop' });
    expect(after.phase).toBe('event');
    expect(after.popup!.icon).toBe('jinx');
    expect(after.players[0].money).toBeLessThan(1000);
    expect(reduce(after, { type: 'ack' }).turn).toBe(1);
  });
});

describe('CPU', () => {
  test.each([1, 2, 3])('全席CPUで最後まで進む（seed %i）', (seed) => {
    let s = game(4, 3, seed);
    let n = 0;
    while (s.phase !== 'gameOver') {
      const next = reduce(s, chooseAction(s));
      if (next === s)
        throw new Error(`CPUが不正な手を出した: phase=${s.phase} ${JSON.stringify(chooseAction(s))}`);
      s = next;
      if (++n > 8000) throw new Error(`終わらない: phase=${s.phase}`);
    }
    expect(yearOf(s)).toBe(4);
    expect(Object.keys(s.owners).length).toBeGreaterThan(5);
    expect(Math.max(...s.players.map((p) => p.level))).toBeGreaterThan(1);
  });
  test('休みの人がいても月と決算が進む', () => {
    let s = tweak(game(2, 1, 5), (d) => {
      d.players[1].skip = 30;
      d.jinx = 1;
    });
    let n = 0;
    while (s.phase !== 'gameOver' && n++ < 3000) s = reduce(s, chooseAction(s));
    expect(s.phase).toBe('gameOver');
  });
});
