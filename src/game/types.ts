export type Region = 'hokkaido' | 'tohoku' | 'kanto' | 'chubu' | 'kansai' | 'chugoku' | 'shikoku' | 'kyushu';

export type StationKind = 'property' | 'blue' | 'red' | 'yellow' | 'shop' | 'wild';

export interface PropertyDef {
  id: string;
  name: string;
  price: number; // 万円
  rate: number; // 収益率（％）
}

export interface Station {
  id: string;
  name: string;
  x: number;
  y: number;
  region: Region;
  kind: StationKind;
  properties: PropertyDef[];
}

export type Job = 'driver' | 'mage' | 'trader' | 'ninja';
export type CardId =
  | 'guard'
  | 'challenge'
  | 'switch'
  | 'stop'
  | 'express'
  | 'limited'
  | 'warp'
  | 'bento'
  | 'blow'
  | 'bind'
  | 'debt'
  | 'steal'
  | 'shred'
  | 'pass';

export interface CardDef {
  id: CardId;
  name: string;
  text: string;
  kind: 'move' | 'attack';
  needsTarget: boolean;
  rarity: 1 | 2 | 3;
}

export type SpriteName = 'ghost' | 'bug' | 'bat' | 'crab' | 'tanuki' | 'dragon' | 'jinx' | 'train';

export interface Fighter {
  name: string;
  level: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
}

export interface Monster extends Fighter {
  sprite: SpriteName;
  exp: number;
  gold: number;
  boss: boolean;
}

export type SeatKind = 'human' | 'cpu';

export interface Player {
  id: number;
  name: string;
  job: Job;
  wins: number;
  goals: number;
  nickname: string | null;
  kind: SeatKind;
  color: string;
  pos: string;
  money: number;
  level: number;
  exp: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  weapon: number; // 攻撃への加算
  armor: number; // 防御への加算
  cards: CardId[];
  skip: number; // 休みの残り回数
}

export type Move = 'attack' | 'defend' | 'special' | 'counter';

export type Side = 0 | 1;
export interface Strike {
  from: Side;
  reflected: boolean;
  damage: number;
}

export interface Battle {
  kind: 'pvp' | 'wild' | 'boss';
  attacker: number;
  defender: number | null;
  monster: Monster | null;
  stationId: string;
  round: number;
  charge: [number, number];
  cardA?: number;
  intent: Move | null;
  remote: boolean;
  // Captured after card effects, before damage, KO recovery or level ups.
  exchange?: { hp: [number, number]; strikes: Strike[] };
  damage?: [number, number];
  played?: [CardId | null, CardId | null];
  verdict?: [number, number];
  moveA: Move | null; // PvPで先に入力された攻撃側の手（相手には見せない）
  last: { a: Move; b: Move } | null;
  log: string[];
  winner: 'a' | 'b' | null;
}

export type Phase =
  | 'reaction'
  | 'turnStart'
  | 'moving'
  | 'duelOffer'
  | 'buy'
  | 'shop'
  | 'battle'
  | 'battleSpoils'
  | 'event'
  | 'settlement'
  | 'gameOver';

export type PopupIcon = 'coin' | 'loss' | 'card' | 'flag' | 'jinx' | 'level' | 'skull' | 'info';

export interface Popup {
  title: string;
  lines: string[];
  icon: PopupIcon;
  next: 'endTurn' | 'square' | 'turnStart';
}

export interface SettlementRow {
  playerId: number;
  income: number;
  money: number;
  assets: number;
}

export type SpoilsChoice = 'money' | 'property' | 'card' | 'nickname';

export interface GameState {
  seed: number;
  players: Player[];
  turn: number; // 手番の席番号
  month: number; // 4月を0とした通算月
  years: number;
  phase: Phase;
  dice: number[];
  diceCount: number;
  stepsLeft: number;
  path: string[]; // 今回の移動で通った駅（先頭は出発駅）
  destination: string;
  owners: Record<string, number>; // 物件ID → 所有者
  occupied: Record<string, Monster>; // 駅ID → 占拠している魔物
  jinx: number | null;
  jinxDone: boolean;
  cardUsed: boolean;
  threat: { id: CardId; target: number } | null;
  duelTargets: number[];
  battle: Battle | null;
  spoils: { winner: number; loser: number } | null;
  popup: Popup | null;
  settlement: SettlementRow[] | null;
  log: string[];
}

export type Action =
  | { type: 'roll' }
  | { type: 'step'; to: string }
  | { type: 'buy'; propertyId: string }
  | { type: 'skipBuy' }
  | { type: 'ack' }
  | { type: 'useCard'; index: number; targetId?: number }
  | { type: 'duel'; targetId: number }
  | { type: 'skipDuel' }
  | { type: 'react'; discard: number[] }
  | { type: 'battleMove'; move: Move; card?: number }
  | { type: 'spoils'; choice: SpoilsChoice }
  | { type: 'shopBuy'; itemId: string }
  | { type: 'leaveShop' };

export interface GameOptions {
  seats: { name: string; kind: SeatKind; job?: Job }[];
  years: number;
  seed: number;
}
