import { jobs } from '../game/tactics';
import { Job, SpriteName } from '../game/types';
export const art = (name: string) => process.env.PUBLIC_URL + '/art/' + name + '.webp';
const units: (Job | SpriteName | 'card')[] = [
  ...jobs,
  'train',
  'train',
  'train',
  'train',
  'ghost',
  'bug',
  'bat',
  'crab',
  'tanuki',
  'dragon',
  'jinx',
  'card',
];
export function Sprite({
  name,
  size,
  seat = 0,
  className = '',
}: {
  name: (typeof units)[number];
  size?: number;
  seat?: number;
  className?: string;
}) {
  const i = units.indexOf(name) + (name === 'train' ? seat : 0);
  return (
    <span
      aria-hidden="true"
      className={'sprite ' + className}
      style={{
        width: size,
        height: size,
        backgroundImage: 'url(' + art('sprites') + ')',
        backgroundPosition: ((i % 4) * 100) / 3 + '% ' + (Math.floor(i / 4) * 100) / 3 + '%',
      }}
    />
  );
}
