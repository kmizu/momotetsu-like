import { CardDef, CardId } from './types';

export const HAND_MAX = 6;

export const CARDS: Record<CardId, CardDef> = {
  guard: {
    id: 'guard',
    name: '星の結界',
    text: '持っていると妨害を1枚で防げる。使うとやくびょんを追い払う',
    kind: 'move',
    needsTarget: false,
    rarity: 2,
  },
  challenge: {
    id: 'challenge',
    name: '果たし状',
    text: 'どこからでも決闘！ 勝てば戦利品を奪ってから出発',
    kind: 'attack',
    needsTarget: true,
    rarity: 2,
  },
  switch: {
    id: 'switch',
    name: '転線マジック',
    text: '相手と現在地を入れ替える',
    kind: 'attack',
    needsTarget: true,
    rarity: 3,
  },
  stop: { id: 'stop', name: '各駅停車', text: '必ず1マス進む', kind: 'move', needsTarget: false, rarity: 1 },
  express: {
    id: 'express',
    name: '急行きっぷ',
    text: 'サイコロを2個ふれる',
    kind: 'move',
    needsTarget: false,
    rarity: 1,
  },
  limited: {
    id: 'limited',
    name: '特急きっぷ',
    text: 'サイコロを3個ふれる',
    kind: 'move',
    needsTarget: false,
    rarity: 2,
  },
  warp: {
    id: 'warp',
    name: 'ちかみち地図',
    text: '目的地の近くまでひとっとび',
    kind: 'move',
    needsTarget: false,
    rarity: 3,
  },
  bento: {
    id: 'bento',
    name: 'ほかほか駅弁',
    text: 'HPが全回復する',
    kind: 'move',
    needsTarget: false,
    rarity: 1,
  },
  blow: {
    id: 'blow',
    name: 'ふきとばし扇風機',
    text: '相手をどこか遠くへ吹き飛ばす',
    kind: 'attack',
    needsTarget: true,
    rarity: 2,
  },
  bind: {
    id: 'bind',
    name: 'とりもちトラップ',
    text: '相手を最大2回休みにする',
    kind: 'attack',
    needsTarget: true,
    rarity: 2,
  },
  debt: {
    id: 'debt',
    name: 'ツケ回し請求書',
    text: '相手に支払いを押しつける',
    kind: 'attack',
    needsTarget: true,
    rarity: 1,
  },
  steal: {
    id: 'steal',
    name: '乗っ取り契約書',
    text: '相手の物件を1件うばう',
    kind: 'attack',
    needsTarget: true,
    rarity: 3,
  },
  shred: {
    id: 'shred',
    name: '手札シュレッダー',
    text: '相手の手札を最大2枚捨てさせる',
    kind: 'attack',
    needsTarget: true,
    rarity: 2,
  },
  pass: {
    id: 'pass',
    name: 'なすりつけ札',
    text: 'やくびょんを相手に取り憑かせる',
    kind: 'attack',
    needsTarget: true,
    rarity: 2,
  },
};

export const CARD_IDS = Object.keys(CARDS) as CardId[];

const BASE_WEIGHT: Record<1 | 2 | 3, number> = { 1: 6, 2: 3, 3: 1 };

/** r は 0以上1未満。最下位（underdog）はレアカードの重みが3倍 */
export const pickCard = (r: number, underdog: boolean): CardId => {
  const weights = CARD_IDS.map((id) => {
    const rarity = CARDS[id].rarity;
    return BASE_WEIGHT[rarity] * (underdog && rarity === 3 ? 3 : 1);
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let x = r * total;
  for (let i = 0; i < CARD_IDS.length; i++) {
    x -= weights[i];
    if (x < 0) return CARD_IDS[i];
  }
  return CARD_IDS[CARD_IDS.length - 1];
};

export interface ShopItem {
  id: string;
  name: string;
  text: string;
  card?: CardId;
  basePrice: number;
}

export const SHOP_ITEMS: ShopItem[] = [
  { id: 'weapon', name: '改札パンチ強化', text: '攻撃 +2', basePrice: 150 },
  { id: 'armor', name: '車掌コート強化', text: '防御 +2', basePrice: 150 },
  ...(['guard', 'challenge', 'stop', 'limited'] as CardId[]).map((card) => ({
    id: 'card:' + card,
    card,
    name: CARDS[card].name,
    text: CARDS[card].text,
    basePrice: card === 'stop' ? 80 : 160,
  })),
  { id: 'card:express', name: '急行きっぷ', text: CARDS.express.text, card: 'express', basePrice: 80 },
  { id: 'card:bento', name: 'ほかほか駅弁', text: CARDS.bento.text, card: 'bento', basePrice: 60 },
  { id: 'card:bind', name: 'とりもちトラップ', text: CARDS.bind.text, card: 'bind', basePrice: 250 },
  { id: 'card:blow', name: 'ふきとばし扇風機', text: CARDS.blow.text, card: 'blow', basePrice: 250 },
];
