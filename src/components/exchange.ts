import type { Battle, Side } from '../game/types';

export const other = (i: Side): Side => (i === 0 ? 1 : 0);

/** Milliseconds on the local battle clock. Only the reducer decides which blows connect. */
export function timeline(b: Battle) {
  const exchange = b.exchange!;
  const moves = [b.last!.a, b.last!.b];
  const hp = [...exchange.hp];
  let cursor = b.played?.some(Boolean) ? 430 : 180;
  const beats = exchange.strikes.map(({ from, damage, reflected }) => {
    const opponent = other(from),
      target = reflected ? from : opponent;
    const move = moves[from],
      response = moves[opponent];
    const special = move === 'special',
      blocked = move === 'attack' && response === 'defend';
    const start = cursor;
    const launch = start + (special ? 580 : move === 'defend' ? 190 : 305);
    const contact = launch + (special ? 460 : 350);
    const hit = contact + (reflected ? 530 : 0);
    hp[target] -= damage;
    const ko = hp[target] === 0;
    cursor = hit + (ko ? 1120 : 790);
    return {
      from,
      target,
      opponent,
      damage,
      reflected,
      move,
      response,
      special,
      blocked,
      start,
      launch,
      contact,
      hit,
      ko,
      end: cursor,
    };
  });
  return { beats, duration: beats.length ? cursor : cursor + 1010 };
}

export type Beat = ReturnType<typeof timeline>['beats'][number];

export function hpAt(b: Battle, beats: Beat[], time: number) {
  const hp = [...b.exchange!.hp];
  for (const beat of beats) {
    if (time >= beat.hit) hp[beat.target] -= beat.damage;
  }
  return hp;
}
