import { Action, GameState, Move, Player } from './types';
import { STATIONS, distance, stationById } from './board';
import { CARDS, HAND_MAX, SHOP_ITEMS } from './cards';
import {
  actorId, availableSpoils, currentPlayer, fighterOf, itemPrice, legalSteps, ownedProperties, totalAssets,
} from './reducer';

const power = (p: Player) => {
  const f = fighterOf(p);
  return f.hp + f.atk * 3 + f.def * 2;
};

const richestRival = (s: GameState, me: Player): Player =>
  s.players.filter(o => o.id !== me.id).reduce((a, b) => (totalAssets(s, b.id) > totalAssets(s, a.id) ? b : a));

const cardAction = (s: GameState, me: Player): Action | null => {
  if (s.cardUsed || s.players.length < 2) return null;
  const rival = richestRival(s, me);
  const dist = distance(me.pos, s.destination);
  for (let index = 0; index < me.cards.length; index++) {
    const id = me.cards[index];
    const use = (targetId?: number): Action => ({ type: 'useCard', index, targetId });
    switch (id) {
      case 'express': case 'limited': if (dist >= 7) return use(); break;
      case 'warp': if (dist >= 8) return use(); break;
      case 'bento': if (me.hp < me.maxHp * 0.5) return use(); break;
      case 'pass': if (s.jinx === me.id) return use(rival.id); break;
      case 'steal': if (ownedProperties(s, rival.id).length) return use(rival.id); break;
      case 'shred': if (rival.cards.length >= 2) return use(rival.id); break;
      case 'blow': if (distance(rival.pos, s.destination) <= 4) return use(rival.id); break;
      case 'bind': if (distance(rival.pos, s.destination) <= 6) return use(rival.id); break;
      case 'debt': return use(rival.id);
    }
  }
  return null;
};

const stepAction = (s: GameState, me: Player): Action => {
  const hurt = me.hp < me.maxHp * 0.3;
  const shops = STATIONS.filter(st => st.kind === 'shop').map(st => st.id);
  const goal = (from: string) =>
    hurt ? Math.min(...shops.map(id => distance(from, id))) : distance(from, s.destination);
  // 残り歩数でちょうど止まれる方向を優先する
  const score = (to: string) => Math.abs(goal(to) - (s.stepsLeft - 1)) + (s.seed & 1 ? 0 : 0.01 * goal(to));
  const best = legalSteps(s).reduce((a, b) => (score(b) < score(a) ? b : a));
  return { type: 'step', to: best };
};

const battleMove = (s: GameState, me: Player): Move => {
  const b = s.battle!;
  const foe = b.kind === 'pvp'
    ? fighterOf(s.players[me.id === b.attacker ? b.defender! : b.attacker])
    : b.monster!;
  const mine = fighterOf(me);
  const w: Record<Move, number> = { attack: 4, defend: 2, special: 2, counter: 2 };
  if (foe.hp <= mine.atk * 1.5) w.attack += 4; // とどめを刺せそう
  if (mine.hp < mine.maxHp * 0.35) { w.defend += 2; w.counter += 2; }
  if (foe.hp < foe.maxHp * 0.4) w.counter += 2; // 追い込まれた相手は ひっさつ を撃ちがち
  if (b.last) {
    const foeLast = me.id === b.attacker ? b.last.b : b.last.a;
    if (foeLast === 'defend') w.special += 3;
    if (foeLast === 'special') w.counter += 2;
    if (foeLast === 'counter') w.attack += 2;
  }
  const moves = Object.keys(w) as Move[];
  const total = moves.reduce((sum, m) => sum + w[m], 0);
  // state を変えずに済むよう、シードとラウンドから擬似的に選ぶ
  let x = (((s.seed >>> 0) * 2654435761 + b.round * 40503 + me.id * 97) >>> 0) % total;
  for (const m of moves) {
    x -= w[m];
    if (x < 0) return m;
  }
  return 'attack';
};

/** いまの state で操作すべき席（actorId）が出す手を決める */
export const chooseAction = (s: GameState): Action => {
  const me = s.players[actorId(s)];
  switch (s.phase) {
    case 'turnStart':
      return cardAction(s, me) || { type: 'roll' };
    case 'moving':
      return stepAction(s, me);
    case 'duelOffer': {
      const targets = s.duelTargets.map(id => s.players[id]);
      const target = targets.reduce((a, b) => (totalAssets(s, b.id) > totalAssets(s, a.id) ? b : a));
      return power(me) >= power(target) * 0.9 ? { type: 'duel', targetId: target.id } : { type: 'skipDuel' };
    }
    case 'buy': {
      const st = stationById(currentPlayer(s).pos);
      const buyable = st.properties.filter(d => s.owners[d.id] === undefined && d.price <= me.money);
      return buyable.length ? { type: 'buy', propertyId: buyable[0].id } : { type: 'skipBuy' };
    }
    case 'shop': {
      const gear = SHOP_ITEMS.filter(i => !i.card).find(i => itemPrice(me, i) * 3 <= me.money);
      if (gear) return { type: 'shopBuy', itemId: gear.id };
      const bento = SHOP_ITEMS.find(i => i.card === 'bento')!;
      if (me.cards.length < HAND_MAX - 2 && !me.cards.includes('bento') && itemPrice(me, bento) * 4 <= me.money) {
        return { type: 'shopBuy', itemId: bento.id };
      }
      return { type: 'leaveShop' };
    }
    case 'battle':
      return s.battle && s.battle.winner ? { type: 'ack' } : { type: 'battleMove', move: battleMove(s, me) };
    case 'battleSpoils': {
      const opts = availableSpoils(s);
      const order = ['property', 'money', 'card', 'nickname'] as const;
      return { type: 'spoils', choice: order.find(c => opts.includes(c)) || 'nickname' };
    }
    default:
      return { type: 'ack' };
  }
};

export const cardName = (id: keyof typeof CARDS) => CARDS[id].name;
