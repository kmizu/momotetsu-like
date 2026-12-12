import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BOARD_H, BOARD_W, CELL, EDGES, STATIONS, isSeaEdge, landRuns, stationById } from '../game/board';
import { legalSteps } from '../game/reducer';
import { GameState, Station, StationKind } from '../game/types';
import { SpriteRects, spriteSize } from './Sprite';

const VIEW_W = 1000;
const VIEW_H = 700;
const LAND_COLORS = ['#f3e2a2', '#74c64f', '#66b846', '#82cf5c', '#3f9140'];

const KIND_STYLE: Record<StationKind, { fill: string; label: string }> = {
  property: { fill: '#fff7dc', label: '' },
  blue: { fill: '#2f7de1', label: '＋' },
  red: { fill: '#e23d3d', label: '－' },
  yellow: { fill: '#f2b01e', label: 'カ' },
  shop: { fill: '#8e5bd6', label: '店' },
  wild: { fill: '#3a3a55', label: '魔' },
};

const Land = React.memo(() => {
  const runs = useMemo(landRuns, []);
  return (
    <g shapeRendering="crispEdges">
      <g transform="translate(0,6)" fill="#1c4f9e">
        {runs.map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height={CELL} />)}
      </g>
      {runs.map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w + 0.5} height={CELL + 0.5} fill={LAND_COLORS[r.shade]} />)}
    </g>
  );
});

const Rails = React.memo(() => (
  <g>
    {EDGES.map(([a, b]) => {
      const sa = stationById(a), sb = stationById(b);
      const line = { x1: sa.x, y1: sa.y, x2: sb.x, y2: sb.y };
      return isSeaEdge(a, b) ? (
        <line key={`${a}-${b}`} {...line} stroke="#ffffff" strokeWidth={4} strokeDasharray="4 8" opacity={0.85} />
      ) : (
        <g key={`${a}-${b}`}>
          <line {...line} stroke="#3b2f2f" strokeWidth={8} />
          <line {...line} stroke="#d8c9a8" strokeWidth={4} strokeDasharray="3 5" />
        </g>
      );
    })}
  </g>
));

const House = () => (
  <g shapeRendering="crispEdges">
    <rect x={-8} y={-2} width={16} height={10} fill="#d9772b" />
    <rect x={-10} y={-6} width={20} height={4} fill="#a82323" />
    <rect x={-6} y={-10} width={12} height={4} fill="#a82323" />
    <rect x={-2} y={2} width={4} height={6} fill="#5a3a22" />
  </g>
);

interface Props {
  s: GameState;
  focusId: string;
  canStep: boolean;
  onStep: (to: string) => void;
}

const Board: React.FC<Props> = ({ s, focusId, canStep, onStep }) => {
  const [zoom, setZoom] = useState(1.5);
  const [overview, setOverview] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => { setPan({ x: 0, y: 0 }); }, [focusId, overview]);

  const focus = stationById(focusId);
  const z = overview ? 0.56 : zoom;
  const fx = overview ? BOARD_W / 2 : focus.x;
  const fy = overview ? BOARD_H / 2 : focus.y;
  const transform = `translate(${VIEW_W / 2 - fx * z + pan.x}px, ${VIEW_H / 2 - fy * z + pan.y}px) scale(${z})`;

  const steps = canStep ? legalSteps(s) : [];
  const owners = (st: Station) => st.properties.map(d => s.owners[d.id]);

  const unitsPerPx = () => {
    const el = svgRef.current;
    if (!el || !el.clientWidth) return 1;
    return 1 / Math.max(el.clientWidth / VIEW_W, el.clientHeight / VIEW_H);
  };

  return (
    <div className="board">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        preserveAspectRatio="xMidYMid slice"
        onPointerDown={e => { drag.current = { x: e.clientX, y: e.clientY, moved: false }; }}
        onPointerMove={e => {
          const d = drag.current;
          if (!d) return;
          const dx = e.clientX - d.x, dy = e.clientY - d.y;
          if (!d.moved && Math.hypot(dx, dy) < 6) return;
          d.moved = true;
          d.x = e.clientX; d.y = e.clientY;
          setDragging(true);
          const k = unitsPerPx();
          setPan(p => ({ x: p.x + dx * k, y: p.y + dy * k }));
        }}
        onPointerUp={() => { setTimeout(() => { drag.current = null; }, 0); setDragging(false); }}
        onPointerLeave={() => { drag.current = null; setDragging(false); }}
        onWheel={e => setZoom(v => Math.min(2.6, Math.max(0.8, v * (e.deltaY < 0 ? 1.12 : 0.89))))}
      >
        <defs>
          <pattern id="waves" width={48} height={32} patternUnits="userSpaceOnUse">
            <rect width={48} height={32} fill="#2f74d6" />
            <rect x={4} y={6} width={12} height={3} fill="#5c9bee" />
            <rect x={28} y={20} width={12} height={3} fill="#5c9bee" />
            <rect x={16} y={9} width={6} height={3} fill="#4a8ae6" />
            <animateTransform attributeName="patternTransform" type="translate" from="0 0" to="48 0" dur="7s" repeatCount="indefinite" />
          </pattern>
        </defs>
        <g className={dragging ? 'camera dragging' : 'camera'} style={{ transform }}>
          <rect x={-3000} y={-3000} width={BOARD_W + 6000} height={BOARD_H + 6000} fill="url(#waves)" />
          <Land />
          <Rails />

          {STATIONS.map(st => {
            const k = KIND_STYLE[st.kind];
            const isDest = st.id === s.destination;
            const boss = s.occupied[st.id];
            return (
              <g key={st.id} transform={`translate(${st.x},${st.y})`}>
                <rect x={-15} y={-15} width={30} height={30} fill="#1b1b2f" shapeRendering="crispEdges" />
                <rect x={-12} y={-12} width={24} height={24} fill={k.fill} shapeRendering="crispEdges" />
                {st.kind === 'property' ? <House /> : <text className="st-icon" y={6}>{k.label}</text>}
                <text className="st-name" y={31}>{st.name}</text>
                {st.kind === 'property' && owners(st).map((o, i) => (
                  <rect
                    key={i} x={-14 + i * 10} y={36} width={8} height={8} shapeRendering="crispEdges"
                    fill={o === undefined ? '#ffffff' : s.players[o].color} stroke="#1b1b2f" strokeWidth={1.5}
                  />
                ))}
                {isDest && (
                  <g className="bounce">
                    <g transform="translate(-4,-50)"><SpriteRects name="flag" dot={4} /></g>
                    <text className="dest-label" y={-56}>目的地</text>
                  </g>
                )}
                {boss && (
                  <g className="wobble">
                    <g transform="translate(-24,-62)"><SpriteRects name="dragon" dot={3} /></g>
                  </g>
                )}
              </g>
            );
          })}

          {steps.map(id => {
            const st = stationById(id);
            return (
              <g
                key={id} className="step-target" transform={`translate(${st.x},${st.y})`}
                onClick={() => { if (!drag.current || !drag.current.moved) onStep(id); }}
              >
                <rect x={-28} y={-28} width={56} height={56} fill="transparent" />
                <rect className="pulse" x={-20} y={-20} width={40} height={40} fill="none" stroke="#fff200" strokeWidth={5} />
              </g>
            );
          })}

          {s.players.map(p => {
            const st = stationById(p.pos);
            const same = s.players.filter(o => o.pos === p.pos);
            const idx = same.findIndex(o => o.id === p.id);
            const ox = (idx - (same.length - 1) / 2) * 30;
            const { w, h } = spriteSize('train');
            const dot = 2.4;
            const active = p.id === s.turn;
            return (
              <g key={p.id} className="token" style={{ transform: `translate(${st.x + ox}px, ${st.y - 30}px)` }}>
                <g className={active ? 'hop' : undefined}>
                  <g transform={`translate(${(-w * dot) / 2},${-h * dot})`} opacity={p.skip > 0 ? 0.55 : 1}>
                    <SpriteRects name="train" color={p.color} dot={dot} />
                  </g>
                  {s.jinx === p.id && (
                    <g transform={`translate(8,${-h * dot - 22})`} className="wobble"><SpriteRects name="jinx" dot={2} /></g>
                  )}
                  {active && <text className="token-name" y={-h * dot - 6}>{p.name}</text>}
                </g>
              </g>
            );
          })}
        </g>
      </svg>
      <div className="board-tools">
        <button onClick={() => setOverview(v => !v)}>{overview ? '手番へもどる' : '全体マップ'}</button>
        <button onClick={() => { setOverview(false); setZoom(v => Math.min(2.6, v * 1.2)); }}>＋</button>
        <button onClick={() => { setOverview(false); setZoom(v => Math.max(0.8, v / 1.2)); }}>－</button>
      </div>
    </div>
  );
};

export default Board;
