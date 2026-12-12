import { Action, GameState, Move, Player } from './types';
import { canSpecial, sideOf } from './tactics';
import { routes } from './routes';
import { STATIONS, distance, stationById } from './board';
import { CARDS, HAND_MAX, SHOP_ITEMS } from './cards';
import {
  actorId,
  availableSpoils,
  currentPlayer,
  fighterOf,
  itemPrice,
  legalSteps,
  ownedProperties,
  totalAssets,
} from './reducer';

const power = (p: Player) => {
  const f = fighterOf(p);
  return f.hp + f.atk * 3 + f.def * 2;
};

const richestRival = (s: GameState, me: Player): Player =>
  s.players
    .filter((o) => o.id !== me.id)
    .reduce((a, b) => (totalAssets(s, b.id) > totalAssets(s, a.id) ? b : a));

const cardAction = (s: GameState, me: Player): Action | null => {
  if (s.cardUsed || s.players.length < 2) return null;
  const rival = richestRival(s, me);
  const dist = distance(me.pos, s.destination);
  for (let index = 0; index < me.cards.length; index++) {
    const id = me.cards[index];
    const use = (targetId?: number): Action => ({ type: 'useCard', index, targetId });
    switch (id) {
      case 'guard':
        if (s.jinx === me.id) return use();
        break;
      case 'stop':
        if (dist === 1) return use();
        break;
      case 'challenge':
        if ((power(me) > power(rival) * 1.2 || me.cards.length === HAND_MAX) && me.hp >= me.maxHp * 0.7)
          return use(rival.id);
        break;
      case 'switch':
        if (distance(rival.pos, s.destination) + 4 < dist) return use(rival.id);
        break;
      case 'express':
      case 'limited':
        if (dist >= 7) return use();
        break;
      case 'warp':
        if (dist >= 8) return use();
        break;
      case 'bento':
        if (me.hp < me.maxHp * 0.5) return use();
        break;
      case 'pass':
        if (s.jinx === me.id) return use(rival.id);
        break;
      case 'steal':
        if (ownedProperties(s, rival.id).length) return use(rival.id);
        break;
      case 'shred':
        if (rival.cards.length >= 2) return use(rival.id);
        break;
      case 'blow':
        if (distance(rival.pos, s.destination) <= 4) return use(rival.id);
        break;
      case 'bind':
        if (distance(rival.pos, s.destination) <= 6) return use(rival.id);
        break;
      case 'debt':
        return use(rival.id);
    }
  }
  return null;
};

const stepAction = (s: GameState, me: Player): Action => {
  const exact = routes(s).find((path) => path[path.length - 1] === s.destination);
  if (exact) return { type: 'step', to: exact[0] };
  const hurt = me.hp < me.maxHp * 0.3;
  const shops = STATIONS.filter((st) => st.kind === 'shop').map((st) => st.id);
  const goal = (from: string) =>
    hurt ? Math.min(...shops.map((id) => distance(from, id))) : distance(from, s.destination);
  // 残り歩数でちょうど止まれる方向を優先する
  const score = (to: string) => Math.abs(goal(to) - (s.stepsLeft - 1)) + (s.seed & 1 ? 0 : 0.01 * goal(to));
  const best = legalSteps(s).reduce((a, b) => (score(b) < score(a) ? b : a));
  return { type: 'step', to: best };
};

const battleMove = (s: GameState, me: Player): Move => {
  const b = s.battle!;
  const foe =
    b.kind === 'pvp' ? fighterOf(s.players[me.id === b.attacker ? b.defender! : b.attacker]) : b.monster!;
  const mine = fighterOf(me);
  const w: Record<Move, number> = { attack: 4, defend: 2, special: 2, counter: 2 };
  if (foe.hp <= mine.atk * 1.5) w.attack += 4; // とどめを刺せそう
  if (mine.hp < mine.maxHp * 0.35) {
    w.defend += 2;
    w.counter += 2;
  }
  if (foe.hp < foe.maxHp * 0.4) w.counter += 2; // 追い込まれた相手は ひっさつ を撃ちがち
  if (b.last) {
    const foeLast = me.id === b.attacker ? b.last.b : b.last.a;
    if (foeLast === 'defend') w.special += 3;
    if (foeLast === 'special') w.counter += 2;
    if (foeLast === 'counter') w.attack += 2;
  }
  if (!canSpecial(b, me)) w.special = 0;
  if (b.defender !== null && b.charge[1 - sideOf(b, me)] === 0) w.counter = 0;
  if (b.intent === 'special') return 'counter';
  if (b.intent === 'counter') return 'attack';
  if (b.intent === 'defend' && canSpecial(b, me)) return 'special';
  const moves = Object.keys(w) as Move[];
  const total = moves.reduce((sum, m) => sum + w[m], 0);
  // state を変えずに済むよう、シードとラウンドから擬似的に選ぶ
  let x = ((Math.imul(s.seed, 2654435761) + b.round * 40503 + Math.imul(me.id, 7919)) >>> 0) % total;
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
    case 'reaction': {
      const id = s.threat!.id;
      const shield = me.cards.indexOf('guard');
      const mustBlock =
        ['bind', 'steal', 'pass', 'blow', 'switch'].includes(id) ||
        (id === 'challenge' && power(me) < power(currentPlayer(s))) ||
        me.cards.length >= 5;
      return {
        type: 'react',
        discard: shield >= 0 ? [shield] : mustBlock && me.cards.length >= 2 ? [0, 1] : [],
      };
    }
    case 'turnStart':
      return cardAction(s, me) || { type: 'roll' };
    case 'moving':
      return stepAction(s, me);
    case 'duelOffer': {
      const targets = s.duelTargets.map((id) => s.players[id]);
      const target = targets.reduce((a, b) => (totalAssets(s, b.id) > totalAssets(s, a.id) ? b : a));
      return power(me) >= power(target) * 0.9 ? { type: 'duel', targetId: target.id } : { type: 'skipDuel' };
    }
    case 'buy': {
      const st = stationById(currentPlayer(s).pos);
      const buyable = st.properties.filter((d) => s.owners[d.id] === undefined && d.price <= me.money);
      return buyable.length ? { type: 'buy', propertyId: buyable[0].id } : { type: 'skipBuy' };
    }
    case 'shop': {
      const gear = SHOP_ITEMS.filter((i) => !i.card).find((i) => itemPrice(me, i) * 3 <= me.money);
      if (gear) return { type: 'shopBuy', itemId: gear.id };
      const bento = SHOP_ITEMS.find((i) => i.card === 'bento')!;
      if (
        me.cards.length < HAND_MAX - 2 &&
        !me.cards.includes('bento') &&
        itemPrice(me, bento) * 4 <= me.money
      ) {
        return { type: 'shopBuy', itemId: bento.id };
      }
      return { type: 'leaveShop' };
    }
    case 'battle': {
      if (s.battle!.winner) return { type: 'ack' };
      const move = battleMove(s, me);
      let index = -1;
      if (me.hp <= me.maxHp * 0.55) index = me.cards.indexOf('bento');
      if (index < 0 && s.battle!.round <= 4) {
        if (move === 'special' || move === 'attack')
          index = me.cards.findIndex((id) =>
            ['challenge', 'blow', 'debt', 'express', 'shred', 'limited'].includes(id),
          );
        else if (move === 'defend') index = me.cards.findIndex((id) => ['stop', 'bind'].includes(id));
      }
      return { type: 'battleMove', move, card: index >= 0 ? index : undefined };
    }
    case 'battleSpoils': {
      const opts = availableSpoils(s);
      const order = ['property', 'money', 'card', 'nickname'] as const;
      return { type: 'spoils', choice: order.find((c) => opts.includes(c)) || 'nickname' };
    }
    default:
      return { type: 'ack' };
  }
};

export const cardName = (id: keyof typeof CARDS) => CARDS[id].name;
