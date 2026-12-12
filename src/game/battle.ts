import { Fighter, Monster, Move, Region, SpriteName, Strike } from './types';
import { REGION_TIER } from './board';

export const MOVE_NAME: Record<Move, string> = {
  attack: 'こうげき', defend: 'ぼうぎょ', special: 'ひっさつ', counter: 'カウンター',
};

type Rand = () => number;

const damage = (from: Fighter, to: Fighter, mult: number, rand: Rand) =>
  Math.max(1, Math.round((from.atk * 1.5 - to.def * 0.75) * mult * (0.85 + rand() * 0.3)));

/**
 * 相性: ひっさつ ＞ こうげき ＞ カウンター ＞ ひっさつ。
 * ぼうぎょ は こうげき を受け流して反撃するが、ひっさつ には貫かれる。
 * 戻り値の [toB, toA] は「それぞれが受ける倍率」。
 */
const MATRIX: Record<Move, Record<Move, [toB: number, toA: number, selfA: number, selfB: number]>> = {
  // a の手 → b の手 → [a が b に与える倍率, b が a に与える倍率, a の自爆倍率, b の自爆倍率]
  attack: { attack: [1, 1, 0, 0], defend: [0.3, 0.5, 0, 0], special: [1, 2, 0, 0], counter: [1.5, 0, 0, 0] },
  defend: { attack: [0.5, 0.3, 0, 0], defend: [0, 0, 0, 0], special: [0, 2, 0, 0], counter: [0, 0, 0, 0] },
  special: { attack: [2, 1, 0, 0], defend: [2, 0, 0, 0], special: [2, 2, 0, 0], counter: [0, 0, 2.5, 0] },
  counter: { attack: [0, 1.5, 0, 0], defend: [0, 0, 0, 0], special: [0, 0, 0, 2.5], counter: [0, 0, 0, 0] },
};

export interface RoundResult { a: Fighter; b: Fighter; log: string[]; strikes: Strike[] }

export const resolveRound = (a0: Fighter, b0: Fighter, ma: Move, mb: Move, rand: Rand): RoundResult => {
  const a = { ...a0 }, b = { ...b0 };
  const log: string[] = [`${a.name}の${MOVE_NAME[ma]}！ ${b.name}の${MOVE_NAME[mb]}！`];
  const [toB, toA, selfA, selfB] = MATRIX[ma][mb];

  const strikes: Strike[] = [];
  const hit = (from: Fighter, to: Fighter, mult: number, reflected: boolean) => {
    if (mult <= 0 || from.hp <= 0) return;
    const target = reflected ? from : to;
    const d = Math.min(target.hp, damage(from, target, mult, rand));
    target.hp -= d;
    strikes.push({ from: from === a ? 0 : 1, reflected, damage: d });
    log.push(reflected ? `${from.name}のひっさつが跳ね返った！ ${d}のダメージ` : `${to.name}に${d}のダメージ`);
  };

  const aFirst = a.spd === b.spd ? rand() < 0.5 : a.spd > b.spd;
  const order: (() => void)[] = [
    () => { hit(a, b, toB, false); hit(a, b, selfA, true); },
    () => { hit(b, a, toA, false); hit(b, a, selfB, true); },
  ];
  // A successful block earns a riposte only if the defender survives the incoming hit.
  if (ma === 'defend' || (mb !== 'defend' && !aFirst)) order.reverse();
  order.forEach(f => { if (a.hp > 0 && b.hp > 0) f(); });
  if (log.length === 1) log.push('にらみ合いが続く…');
  return { a, b, log, strikes };
};

// ---- 魔物 ----
const WILD: { name: string; sprite: SpriteName }[][] = [
  [{ name: 'さびレール虫', sprite: 'bug' }, { name: 'ふみきりガニ', sprite: 'crab' }],
  [{ name: 'トンネルこうもり', sprite: 'bat' }, { name: 'むちんダヌキ', sprite: 'tanuki' }],
  [{ name: 'はぐれ車掌ゴースト', sprite: 'ghost' }, { name: 'おおふみきりガニ', sprite: 'crab' }],
  [{ name: 'しゅうでんゴースト', sprite: 'ghost' }, { name: 'ばけダヌキ親分', sprite: 'tanuki' }],
];

const scaled = (name: string, sprite: SpriteName, level: number, boss: boolean): Monster => {
  const k = boss ? 1.6 : 1;
  const maxHp = Math.round((10 + 6 * level) * k);
  return {
    name, sprite, level, boss,
    hp: maxHp, maxHp,
    atk: Math.round((3 + 1.5 * level) * (boss ? 1.2 : 1)),
    def: Math.round(1 + level),
    spd: 3 + level,
    exp: Math.round((8 + 6 * level) * (boss ? 3 : 1)),
    gold: boss ? 400 + 250 * level : 40 + 40 * level,
  };
};

export const wildMonster = (region: Region, year: number, rand: Rand): Monster => {
  const tier = REGION_TIER[region];
  const pool = WILD[tier - 1];
  const m = pool[Math.floor(rand() * pool.length)];
  return scaled(m.name, m.sprite, tier + (year - 1), false);
};

export const bossMonster = (year: number, rand: Rand): Monster => {
  const names = ['はいせんドラゴン', 'こくえんドラゴン', 'てつくずドラゴン'];
  return scaled(names[Math.floor(rand() * names.length)], 'dragon', 2 + year, true);
};

/** 魔物の手。体力が減ると ひっさつ が増える */
export const monsterMove = (m: Monster, rand: Rand): Move => {
  const r = rand();
  const low = m.hp < m.maxHp * 0.4;
  if (r < (low ? 0.3 : 0.5)) return 'attack';
  if (r < (low ? 0.4 : 0.7)) return 'defend';
  if (r < (low ? 0.85 : 0.88)) return 'special';
  return 'counter';
};

export const expToNext = (level: number) => level * 20;
