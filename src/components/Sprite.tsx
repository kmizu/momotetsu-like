import React from 'react';
import { SpriteName } from '../game/types';

// 1文字＝1ドット。'.' は透明、'P' はプレイヤー色などに差し替える色
const MAPS: Record<SpriteName | 'flag', string[]> = {
  train: [
    '..KKKKKKKKKKKK..',
    '.KPPPPPPPPPPPPK.',
    'KPWWKWWKWWKWWLPK',
    'KPWWKWWKWWKWWLPK',
    'KPPPPPPPPPPPPPPK',
    'KYYYYYYYYYYYYYYK',
    'KPPPPPPPPPPPPRPK',
    'KKKKKKKKKKKKKKKK',
    '.KGGK.KGGK.KGGK.',
    '..KK...KK...KK..',
  ],
  ghost: [
    '....WWWW....',
    '..WWWWWWWW..',
    '.WWWWWWWWWW.',
    '.WWKKWWKKWW.',
    '.WWKRWWKRWW.',
    'WWWWWWWWWWWW',
    'WWWWKKKKWWWW',
    'WWWWKRRKWWWW',
    'WWWWWWWWWWWW',
    'SWWWWWWWWWWS',
    'SW.SWW.SWW.S',
    'S...S...S...',
  ],
  bug: [
    '.K........K.',
    '..K......K..',
    '...OOOOOO...',
    '..OOOOOOOO..',
    '.OOWKOOWKOO.',
    '.OOOOOOOOOO.',
    'KDOOKKKKOODK',
    '.DOOOOOOOOD.',
    'K.DDOOOODD.K',
    '..K.K..K.K..',
  ],
  bat: [
    'K..........K',
    'KK...KK...KK',
    'KVK.KVVK.KVK',
    'KVVKVVVVKVVK',
    'KVVVVVVVVVVK',
    'KVVVRVVRVVVK',
    '.KVVVVVVVVK.',
    '..KK.WW.KK..',
    '..K..WW..K..',
  ],
  crab: [
    'R..........R',
    'RR.R....R.RR',
    'RR.R....R.RR',
    '.R.RRRRRR.R.',
    '.RRRWKKWRRR.',
    '..RRRRRRRR..',
    '.RDRRRRRRDR.',
    'R.DDRRRRDD.R',
    'R..D....D..R',
  ],
  tanuki: [
    '.BB......BB.',
    '.BDB....BDB.',
    '.BBBBBBBBBB.',
    'BBKKBBBBKKBB',
    'BKWKBBBBKWKB',
    'BBKKBKKBKKBB',
    '.BBBBKKBBBB.',
    '..BYYYYYYB..',
    '.BBYYYYYYBB.',
    '.BBYYYYYYBB.',
    '..BB....BB..',
  ],
  dragon: [
    '....G......G....',
    '....GG....GG....',
    '...GGGGGGGGGG...',
    '..GGGGGGGGGGGG..',
    '..GRRGGGGGGRRG..',
    '..GRKGGGGGGKRG..',
    '..GGGGGGGGGGGG..',
    'D..GGKGGGGKGG..D',
    'DD.GWWWWWWWWG.DD',
    'DDDGGWKWWKWGGDDD',
    'DDDDGGGGGGGGDDDD',
    '.DD.GGYYYYGG.DD.',
    '....GGYYYYGG....',
    '...GGG....GGG...',
  ],
  jinx: [
    '..V......V..',
    '.VV......VV.',
    '.VVVVVVVVVV.',
    'VVVVVVVVVVVV',
    'VVYYVVVVYYVV',
    'VVYKVVVVYKVV',
    'VVVVVVVVVVVV',
    'VVKVVVVVVKVV',
    'VVVKKKKKKVVV',
    '.VVVWWWWVVV.',
    '..VVVVVVVV..',
    '..VV....VV..',
  ],
  flag: [
    'K.......',
    'KRRRRRR.',
    'KRRWWRRR',
    'KRRWWRRR',
    'KRRRRRR.',
    'K.......',
    'K.......',
    'K.......',
    'KK......',
  ],
};

const PALETTE: Record<string, string> = {
  K: '#1b1b2f', W: '#ffffff', R: '#e23d3d', O: '#d9772b', D: '#5a3a22', B: '#9b6b3a', Y: '#f7d154',
  G: '#3fa35b', V: '#8e5bd6', S: '#c9d6ea', L: '#cfe9ff',
};
// 個別の差し替え
const TINT: Partial<Record<SpriteName | 'flag', Record<string, string>>> = {
  crab: { D: '#a82323' },
  dragon: { D: '#2a6e3d' },
  bug: { D: '#8a4a18' },
};

export type SpriteKey = SpriteName | 'flag';

interface RectsProps { name: SpriteKey; color?: string; dot?: number }

/** SVGの中に置くドット絵（左上が原点） */
export const SpriteRects: React.FC<RectsProps> = ({ name, color = '#888', dot = 1 }) => {
  const map = MAPS[name];
  const tint = TINT[name] || {};
  const rects: React.ReactElement[] = [];
  map.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === '.') { x++; continue; }
      let w = 1;
      while (x + w < row.length && row[x + w] === ch) w++;
      const fill = ch === 'P' ? color : tint[ch] || PALETTE[ch] || '#f0f';
      rects.push(<rect key={`${x}-${y}`} x={x * dot} y={y * dot} width={w * dot + 0.02} height={dot + 0.02} fill={fill} />);
      x += w;
    }
  });
  return <g shapeRendering="crispEdges">{rects}</g>;
};

export const spriteSize = (name: SpriteKey) => ({ w: MAPS[name][0].length, h: MAPS[name].length });

interface SpriteProps extends RectsProps { className?: string; flip?: boolean }

/** HTMLの中に置くドット絵 */
export const Sprite: React.FC<SpriteProps> = ({ name, color, dot = 4, className, flip }) => {
  const { w, h } = spriteSize(name);
  return (
    <svg
      className={className}
      width={w * dot}
      height={h * dot}
      viewBox={`0 0 ${w} ${h}`}
      style={flip ? { transform: 'scaleX(-1)' } : undefined}
    >
      <SpriteRects name={name} color={color} />
    </svg>
  );
};

const PIPS: Record<number, [number, number][]> = {
  1: [[2, 2]],
  2: [[1, 1], [3, 3]],
  3: [[1, 1], [2, 2], [3, 3]],
  4: [[1, 1], [3, 1], [1, 3], [3, 3]],
  5: [[1, 1], [3, 1], [2, 2], [1, 3], [3, 3]],
  6: [[1, 1], [3, 1], [1, 2], [3, 2], [1, 3], [3, 3]],
};

export const Die: React.FC<{ value: number; size?: number; rolling?: boolean }> = ({ value, size = 44, rolling }) => (
  <svg className={rolling ? 'die rolling' : 'die'} width={size} height={size} viewBox="0 0 5 5" shapeRendering="crispEdges">
    <rect x={0} y={0} width={5} height={5} fill="#1b1b2f" />
    <rect x={0.3} y={0.3} width={4.4} height={4.4} fill="#fffdf3" />
    {(PIPS[value] || []).map(([x, y], i) => (
      <rect key={i} x={x - 0.1} y={y - 0.1} width={0.9} height={0.9} fill={value === 1 ? '#e23d3d' : '#1b1b2f'} />
    ))}
  </svg>
);
