import { neighbors, distance, stationById } from './board';
import { GameState } from './types';

// Future legal exits depend only on the last directed edge. Merge equivalent
// paths at each depth, including on long three-dice journeys.
export function routes(s: GameState): string[][] {
  if (s.phase !== 'moving') return [];

  let paths = [s.path.slice(-2)];
  const offset = paths[0].length;
  for (let i = 0; i < s.stepsLeft; i++) {
    const layer = new Map<string, string[]>();
    for (const path of paths) {
      const here = path[path.length - 1],
        prev = path[path.length - 2];
      const exits = neighbors(here);
      for (const to of exits) {
        if (to === prev && exits.length > 1) continue;
        const key = here + '-' + to;
        if (!layer.has(key)) layer.set(key, [...path, to]);
      }
    }
    paths = Array.from(layer.values());
  }
  const ends = new Map<string, string[]>();
  for (const path of paths) ends.set(path[path.length - 1], path.slice(offset));
  const score = (id: string) => distance(id, s.destination) * 10 + (stationById(id).kind === 'red' ? 2 : 0);
  return Array.from(ends.values()).sort((a, b) => score(a[a.length - 1]) - score(b[b.length - 1]));
}
