import { Job, SpriteName } from '../game/types';
import { jobs } from '../game/tactics';
import { art, Sprite } from './Sprite';

export type Skin = Job | SpriteName;
export type Pose = 'idle' | 'run' | 'cheer' | 'down' | 'wind' | 'swing' | 'guard' | 'hurt';
const columns = { idle: 0, run: 1, cheer: 2, down: 3, wind: 0, swing: 1, guard: 2, hurt: 3 };
const creatures: SpriteName[] = ['ghost', 'bug', 'bat', 'crab', 'tanuki', 'dragon'];

export function preloadBattle() {
  for (const sheet of ['motion', 'pose', 'beasts', 'giants', 'bursts']) {
    const image = new Image();
    image.src = art(sheet);
  }
}

export function Combatant({ skin, pose }: { skin: Skin; pose: Pose }) {
  const hero = jobs.indexOf(skin as Job);
  const monster = creatures.indexOf(skin as SpriteName);
  if (hero < 0 && (monster < 0 || pose === 'idle')) return <Sprite name={skin} />;
  const large = monster >= 4;
  const sheet =
    hero >= 0
      ? ['idle', 'run', 'cheer', 'down'].includes(pose)
        ? 'motion'
        : 'pose'
      : large
        ? 'giants'
        : 'beasts';
  const row = hero >= 0 ? hero : monster % 4;
  const col = hero >= 0 ? columns[pose] : pose === 'cheer' ? 1 : columns[pose];
  return (
    <span
      aria-hidden
      className="sprite"
      data-pose={pose}
      style={{
        backgroundImage: 'url(' + art(sheet) + ')',
        backgroundSize: large ? '400% 200%' : '400% 400%',
        backgroundPosition: (col * 100) / 3 + '% ' + (row * 100) / (large ? 1 : 3) + '%',
      }}
    />
  );
}
