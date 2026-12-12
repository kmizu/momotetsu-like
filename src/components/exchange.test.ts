import { createGame, reduce } from '../game/reducer';
import { Move } from '../game/types';
import { timeline, hpAt } from './exchange';

function duel(left: Move, right: Move, health = 30, heal = false) {
  const game = createGame({
    seed: 13,
    years: 1,
    seats: [
      { name: 'あかね', job: 'driver', kind: 'human' },
      { name: 'あおば', job: 'mage', kind: 'human' },
    ],
  });
  game.phase = 'duelOffer';
  game.duelTargets = [1];
  game.players[1].hp = health;
  game.players[1].cards = ['bento'];
  const start = reduce(game, { type: 'duel', targetId: 1 });
  const first = reduce(start, { type: 'battleMove', move: left });
  expect(first.battle!.exchange).toBeUndefined();
  return reduce(first, { type: 'battleMove', move: right, card: heal ? 0 : undefined });
}

test('両者の攻撃は素早さの順で、それぞれ命中するまでHPが変わらない', () => {
  const b = duel('attack', 'attack').battle!;
  const { beats, duration } = timeline(b);
  expect(beats.map((s) => s.from)).toEqual([1, 0]);
  expect(hpAt(b, beats, beats[0].hit - 1)).toEqual([34, 30]);
  expect(hpAt(b, beats, beats[0].hit)).toEqual([34 - b.damage![0], 30]);
  expect(hpAt(b, beats, duration)).toEqual([34 - b.damage![0], 30 - b.damage![1]]);
});

test('守る側が速くても、受けてから反撃する', () => {
  const { beats } = timeline(duel('attack', 'defend').battle!);
  expect(beats[0]).toMatchObject({ from: 0, blocked: true });
  expect(beats[1]).toMatchObject({ from: 1, move: 'defend' });
  expect(beats[1].start).toBeGreaterThan(beats[0].hit);
});

test('盾ごと倒れたら反撃なし。戦闘後の回復は演出に持ち込まない', () => {
  const state = duel('attack', 'defend', 1);
  const b = state.battle!;
  const { beats, duration } = timeline(b);
  expect(state.players[1].hp).toBe(30);
  expect(beats).toHaveLength(1);
  expect(beats[0]).toMatchObject({ damage: 1, ko: true });
  expect(hpAt(b, beats, duration)).toEqual([34, 0]);
});

test('反射は相手に届いたあと、本人に戻った瞬間だけダメージ', () => {
  const b = duel('counter', 'special').battle!;
  const { beats } = timeline(b);
  expect(beats).toHaveLength(1);
  expect(beats[0].reflected).toBe(true);
  expect(hpAt(b, beats, beats[0].contact)).toEqual([34, 30]);
  expect(hpAt(b, beats, beats[0].hit)).toEqual([34, 30 - b.damage![1]]);
});

test('にらみ合いは攻撃なし、カードの回復分は反映する', () => {
  const state = duel('defend', 'counter', 3, true);
  const b = state.battle!;
  const { beats, duration } = timeline(b);
  expect(beats).toHaveLength(0);
  expect(hpAt(b, beats, duration)).toEqual([34, 18]);
  expect(state.players[1].cards).toHaveLength(0);
});
