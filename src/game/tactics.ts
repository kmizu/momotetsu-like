import { Battle, CardId, Fighter, Job, Move, Player } from './types';

export const JOBS = {
  driver: {
    name: '機関士',
    skill: '全速前進',
    desc: '攻撃のたび気力＋2。最初から必殺が使える',
    hp: 34,
    atk: 7,
    def: 4,
    spd: 5,
  },
  mage: {
    name: '魔法使い',
    skill: '星の魔法',
    desc: '戦闘でカードを切ると攻撃＋3。必殺の消費気力は1',
    hp: 30,
    atk: 6,
    def: 4,
    spd: 6,
  },
  trader: {
    name: '商人',
    skill: '千客万来',
    desc: '物件収益＋25%。防御するたびにHPを4回復',
    hp: 36,
    atk: 6,
    def: 5,
    spd: 4,
  },
  ninja: {
    name: '忍者',
    skill: '影走り',
    desc: '速さが高く、攻撃時に相手の防御を3下げる',
    hp: 30,
    atk: 6,
    def: 4,
    spd: 9,
  },
};
export const jobs = Object.keys(JOBS) as Job[];
interface Boost {
  text: string;
  atk?: number;
  def?: number;
  spd?: number;
  heal?: number;
  drain?: number;
  pierce?: number;
  charge?: number;
}
export const BOOSTS: Record<CardId, Boost> = {
  express: { text: '速さ＋8、攻撃＋2', spd: 8, atk: 2 },
  limited: { text: '速さ＋12、攻撃＋4', spd: 12, atk: 4 },
  warp: { text: '速さ＋15、敵の防御−6', spd: 15, pierce: 6 },
  guard: { text: '防御＋12', def: 12 },
  challenge: { text: '攻撃＋5、防御−2', atk: 5, def: -2 },
  switch: { text: '敵の気力−2、自分は＋2', drain: 2, charge: 2 },
  stop: { text: '防御＋5、気力＋1', def: 5, charge: 1 },
  bento: { text: 'HPを15回復', heal: 15 },
  blow: { text: '攻撃＋4、速さ＋3', atk: 4, spd: 3 },
  bind: { text: '敵の気力−3、防御＋4', def: 4, drain: 3 },
  debt: { text: 'HPを8回復、攻撃＋2', heal: 8, atk: 2 },
  steal: { text: '敵の防御−5、防御＋5', pierce: 5, def: 5 },
  shred: { text: '敵の防御−8', pierce: 8 },
  pass: { text: '敵の気力−2、攻撃＋3', drain: 2, atk: 3 },
};

export const cost = (p: Player) => (p.job === 'mage' ? 1 : 2);
export const sideOf = (b: Battle, p: Player) => (b.attacker === p.id ? 0 : 1);
export const canSpecial = (b: Battle, p: Player) => b.charge[sideOf(b, p)] >= cost(p);
export function prepare(b: Battle, p: Player, m: Move, self: Fighter, enemy: Fighter, card?: CardId) {
  const side = sideOf(b, p);
  const boost: Boost = card ? BOOSTS[card] : { text: '' };
  self.spd += boost.spd || 0;
  self.atk += (boost.atk || 0) + (p.job === 'mage' && card ? 3 : 0);
  self.def += boost.def || 0;
  enemy.def -= (boost.pierce || 0) + (p.job === 'ninja' && m === 'attack' ? 3 : 0);
  self.hp = Math.min(
    self.maxHp,
    self.hp + (boost.heal || 0) + (p.job === 'trader' && m === 'defend' ? 4 : 0),
  );
  b.charge[side] +=
    (boost.charge || 0) +
    (m === 'special' ? -cost(p) : m === 'defend' || (m === 'attack' && p.job === 'driver') ? 2 : 1);
  b.charge[1 - side] -= boost.drain || 0;
}
