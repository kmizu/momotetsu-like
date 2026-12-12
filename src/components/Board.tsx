import { memo, useMemo, useEffect, useRef, useState } from 'react';
import { Crosshair, Minus, Plus } from 'lucide-react';
import {
  BOARD_W,
  BOARD_H,
  CELL,
  EDGES,
  distance,
  neighbors,
  isSeaEdge,
  landRuns,
  STATIONS,
  stationById,
} from '../game/board';
import { GameState, StationKind } from '../game/types';
import { art } from './Sprite';
import { currentPlayer, legalSteps, encounter } from '../game/reducer';

export const kinds: Record<StationKind, string> = {
  property: '物件',
  red: 'マイナス',
  blue: 'プラス',
  yellow: 'カード',
  wild: '魔物',
  shop: 'お店',
};
const colors = {
  property: '#f8eedb',
  red: '#fb3c38',
  blue: '#1488ff',
  yellow: '#ffce08',
  wild: '#9039bf',
  shop: '#08c68d',
};
const signs = { property: '', red: '−', blue: '＋', yellow: '★', wild: '', shop: '店' };

// Trace the exposed sides of the original board's cells once, smoothing
// each corner between midpoints. One coastline instead of thousands of tiles.
function coastline() {
  const cells = new Set<string>();
  for (const r of landRuns()) for (let x = r.x; x < r.x + r.w; x += CELL) cells.add([x, r.y].join());
  const outline = new Map<string, string[]>();
  for (const key of Array.from(cells)) {
    const [x, y] = key.split(',').map(Number);
    const corners = [
      [x, y],
      [x + CELL, y],
      [x + CELL, y + CELL],
      [x, y + CELL],
    ];
    [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ].forEach(([dx, dy], i) => {
      if (cells.has([x + dx * CELL, y + dy * CELL].join())) return;
      const a = corners[i].join(),
        b = corners[(i + 1) % 4].join();
      outline.set(a, [...(outline.get(a) || []), b]);
    });
  }
  let path = '';
  while (outline.size) {
    const start = outline.keys().next().value;
    let curr = start,
      loop: number[][] = [];
    do {
      loop.push(curr.split(',').map(Number));
      const links = outline.get(curr)!;
      const next = links.pop()!;
      if (!links.length) outline.delete(curr);
      curr = next;
    } while (curr !== start);
    if (loop.length < 8) continue;
    const area = loop.reduce((sum, [x, y], i) => {
      const [nx, ny] = loop[(i + 1) % loop.length];
      return sum + x * ny - nx * y;
    }, 0);
    if (area < 0) continue;
    // Soften stair-steps without changing station coordinates.
    loop = loop.map(([x, y], i) =>
      [x, y].map(
        (v, k) => (v * 2 + loop[(i + 1) % loop.length][k] + loop[(i + loop.length - 1) % loop.length][k]) / 4,
      ),
    );
    const mid = (i: number) => loop[i].map((v, k) => (v + loop[(i + 1) % loop.length][k]) / 2).join();
    path += 'M' + mid(loop.length - 1) + loop.map((p, i) => 'Q' + p.join() + ' ' + mid(i)).join('') + 'Z';
  }
  return path;
}
const shore = coastline();
const Tile = ({
  i,
  x,
  y,
  w,
  prop = false,
}: {
  i: number;
  x: number;
  y: number;
  w: number;
  prop?: boolean;
}) => {
  const n = prop ? 3 : 4;
  return (
    <svg
      x={x - w / 2}
      y={y - w / 2}
      width={w}
      height={w}
      viewBox={[(i % n) * 100, Math.floor(i / n) * 100, 100, 100].join(' ')}
      overflow="hidden"
    >
      <use href={prop ? '#props' : '#units'} />
    </svg>
  );
};
const decorations = [
  [0, 824, 856, 65],
  [1, 1095, 823, 67],
  [2, 514, 790, 47],
  [3, 600, 785, 44],
  [4, 1091, 935, 65],
  [5, 928, 956, 56],
  [5, 1175, 790, 48],
  [5, 1230, 872, 32],
  [4, 1194, 689, 55],
  [8, 311, 969, 53],
  [3, 1034, 602, 61],
  [5, 867, 670, 52],
  [0, 1260, 155, 71],
  [4, 1105, 330, 64],
  [5, 1228, 574, 54],
  [4, 377, 802, 48],
  [5, 649, 1020, 52],
  [2, 133, 1086, 36],
  [5, 1381, 372, 60],
  [3, 773, 752, 46],
  [5, 766, 941, 36],
  [4, 938, 590, 55],
];
const Terrain = memo(() => (
  <g>
    <defs>
      <image id="units" href={art('sprites')} width="400" height="400" />
      <image id="props" href={art('landmarks')} width="300" height="300" />
      <pattern id="grass" width={410} height={410} patternUnits="userSpaceOnUse">
        <image href={art('terrain')} width={411} height={411} />
      </pattern>
      <path id="land" d={shore} strokeLinejoin="round" />
      {Object.entries(colors).map(([k, v]) => (
        <linearGradient key={k} id={k} x2="0" y2="1">
          <stop stopColor="white" />
          <stop offset=".46" stopColor={v} />
          <stop offset="1" stopColor={k === 'property' ? '#c69254' : v} />
        </linearGradient>
      ))}
    </defs>
    <g fill="url(#grass)">
      <use href="#land" stroke="#6ef1ff" strokeWidth="19" opacity=".65" />
      <use href="#land" stroke="#fff" strokeWidth="10" y="2" />
      <use href="#land" stroke="#916741" strokeWidth="7" y="2" />
      <use href="#land" stroke="#ffe6ac" strokeWidth="5" />
    </g>
    {decorations.map(([i, x, y, w], idx) => (
      <Tile key={idx} prop {...{ i, x, y, w }} />
    ))}
    {EDGES.map(([a, b]) => {
      const from = stationById(a),
        to = stationById(b),
        sea = isSeaEdge(a, b);
      const d = 'M' + from.x + ' ' + from.y + 'L' + to.x + ' ' + to.y;
      return sea ? (
        <path key={a + b} d={d} stroke="#fff" strokeWidth={3} strokeDasharray="5 3" />
      ) : (
        <g key={a + b}>
          <path d={d} stroke="#39212b" strokeWidth="9" />
          <path d={d} stroke="#8b5d47" strokeWidth="7" />
          <path d={d} stroke="#fff9ec" strokeWidth="5.6" strokeDasharray="4.5 2.2" />
        </g>
      );
    })}
  </g>
));
const monsters = ['ghost', 'bug', 'bat', 'crab', 'tanuki', 'dragon'];

type Props = {
  s: GameState;
  overview: boolean;
  onInspect: (id: string) => void;
  onStep: (id: string) => void;
  canStep: boolean;
  onReset: () => void;
};
export default function Board({ s, overview, onInspect, onStep, canStep, onReset }: Props) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [screen, resize] = useState([window.innerWidth, window.innerHeight]);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const [moving, setMoving] = useState(false);
  const p = currentPlayer(s),
    focus = stationById(p.pos);
  useEffect(() => {
    const update = () => resize([window.innerWidth, window.innerHeight]);
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  useEffect(() => {
    setPan({ x: 0, y: 0 });
  }, [p.pos, s.turn, overview]);
  const [width, height] = screen;
  const portrait = width < 650;
  const scale = overview
    ? Math.min((width - 20) / BOARD_W, (height - (portrait ? 245 : 175)) / BOARD_H)
    : Math.max(1.35, Math.min(2.75, width / 450, height / 270)) * zoom;
  const cx = overview ? BOARD_W / 2 : focus.x,
    cy = overview ? BOARD_H / 2 : focus.y;
  const left = width / 2 - cx * scale + pan.x,
    top = height * (portrait ? 0.475 : 0.488) - cy * scale + pan.y;
  const clamp = (x: number) => Math.min(1.65, Math.max(0.55, x));
  const steps = useMemo(() => (canStep ? legalSteps(s) : []), [canStep, s]);
  const guidance = useMemo(() => {
    const route = [p.pos];
    while (route[route.length - 1] !== s.destination) {
      const last = route[route.length - 1];
      route.push(neighbors(last).find((id) => distance(id, s.destination) < distance(last, s.destination))!);
    }
    return route
      .map((id) => {
        const { x, y } = stationById(id);
        return [x, y].join(',');
      })
      .join(' ');
  }, [p.pos, s.destination]);
  return (
    <div
      className="board"
      style={{ backgroundImage: 'url(' + art('sea') + ')' }}
      onWheel={(e) => !overview && setZoom(clamp(zoom * (e.deltaY > 0 ? 0.88 : 1.12)))}
      onPointerDown={(e) => {
        drag.current = { x: e.clientX, y: e.clientY, moved: false };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || overview) return;
        const x = e.clientX - d.x,
          y = e.clientY - d.y;
        if (!d.moved && Math.hypot(x, y) < 6) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, y: e.clientY, moved: true };
        setMoving(true);
        setPan((old) => ({
          x: Math.min(cx * scale, Math.max((cx - BOARD_W) * scale, old.x + x)),
          y: Math.min(cy * scale, Math.max((cy - BOARD_H) * scale, old.y + y)),
        }));
      }}
      onPointerUp={() => {
        drag.current = null;
        setMoving(false);
      }}
      onPointerCancel={() => {
        drag.current = null;
        setMoving(false);
      }}
    >
      <svg
        className={'world ' + (moving ? 'drag' : '')}
        width={BOARD_W}
        height={BOARD_H}
        style={{ transform: 'translate(' + left + 'px,' + top + 'px) scale(' + scale + ')' }}
        aria-label="全国路線図"
      >
        <Terrain />
        {overview && (
          <polyline
            points={guidance}
            stroke="#f63726"
            fill="none"
            strokeLinejoin="round"
            strokeWidth={4 / scale}
          />
        )}
        {STATIONS.map((st) => {
          const target = steps.includes(st.id),
            dest = s.destination === st.id,
            foe = encounter(s, st.id);
          const size = st.name.length * 7.6 + 8;
          return (
            <g
              className={'station ' + (target ? 'target' : '')}
              key={st.id}
              transform={'translate(' + st.x + ',' + st.y + ')'}
              onClick={() => (target ? onStep(st.id) : onInspect(st.id))}
            >
              <title>
                {st.name}・{foe?.name || kinds[st.kind]}
              </title>
              {target && <circle r="16" className="pulse" />}
              <ellipse cy="2" rx="11" ry="9" fill="#11254d" />
              <ellipse rx="10.5" ry="9" stroke="#362136" fill="white" />
              <ellipse rx="8.7" ry="7.4" fill={'url(#' + st.kind + ')'} />
              {st.kind === 'property' ? (
                <Tile i={7} prop w={18} y={-3} x={0} />
              ) : (
                <text y="4" fontSize="11" fill="white">
                  {signs[st.kind]}
                </text>
              )}
              {foe && (
                <g className="float">
                  <Tile i={monsters.indexOf(foe.sprite) + 8} w={foe.boss ? 37 : 28} y={-7} x={0} />
                </g>
              )}
              {(!overview || dest || width > 1000) && (
                <>
                  <rect
                    x={-size / 2}
                    y={9}
                    rx={5}
                    width={size}
                    height={11}
                    fill={dest || target ? '#ffe143' : '#fffcf6'}
                    stroke="#111c43"
                    strokeWidth={1.1}
                  />
                  <text y={17.3} fontSize={7.8} fill="#091a42">
                    {st.name}
                  </text>
                  {st.properties.map(
                    (d, i) =>
                      s.owners[d.id] !== undefined && (
                        <circle
                          key={d.id}
                          cx={(i - 1) * 6}
                          cy="21"
                          r="2.5"
                          stroke="#132144"
                          strokeWidth=".7"
                          fill={s.players[s.owners[d.id]].color}
                        />
                      ),
                  )}
                </>
              )}
              <circle r="15" fill="transparent" />
            </g>
          );
        })}
        <g pointerEvents="none">
          {s.players.map((q) => {
            const at = stationById(q.pos),
              same = s.players.filter((v) => v.pos === q.pos),
              idx = same.indexOf(q),
              active = q.id === p.id;
            const x = (idx - (same.length - 1) / 2) * (same.length === 1 ? 0 : 18);
            const w = overview ? (width < 650 ? 90 : 52) : active ? 34 : 23;
            return (
              <g
                className="piece"
                key={q.id}
                style={{ transform: 'translate(' + (at.x + x) + 'px,' + (at.y - (active ? 14 : 9)) + 'px)' }}
              >
                <g className={active ? 'float' : ''}>
                  <Tile i={4 + q.id} x={0} y={0} w={w} />
                  {s.jinx === q.id && <Tile i={14} x={8} y={-17} w={22} />}
                </g>
              </g>
            );
          })}
          <g
            transform={'translate(' + stationById(s.destination).x + ',' + stationById(s.destination).y + ')'}
          >
            <g className="float">
              <Tile prop i={6} x={2} y={-20} w={overview ? Math.max(59, 34 / scale) : 34} />
            </g>
          </g>
        </g>
      </svg>
      <aside className="map-tools" onPointerDown={(e) => e.stopPropagation()}>
        {!overview && (
          <>
            <button className="circle" aria-label="拡大" onClick={() => setZoom(clamp(zoom * 1.2))}>
              <Plus />
            </button>
            <button className="circle" aria-label="縮小" onClick={() => setZoom(clamp(zoom / 1.2))}>
              <Minus />
            </button>
          </>
        )}
        <button
          className="circle"
          aria-label="現在地に戻る"
          onClick={() => {
            setPan({ x: 0, y: 0 });
            setZoom(1);
            onReset();
          }}
        >
          <Crosshair />
        </button>
      </aside>
    </div>
  );
}
