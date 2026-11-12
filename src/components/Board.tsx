import { useEffect, useRef, useState } from "react";
import japan from "../game/japan.json";
import { EDGES, KIND_NAMES, STATION, STATIONS } from "../game/data";
import { legalMoves } from "../game/engine";
import type { GameState, StationKind } from "../game/types";
import { JourneyArt, TrainDrawing } from "./Art";

export const point = (lon: number, lat: number) => ({
  x: (lon - 128.2) * 54,
  y: (46 - lat) * 47,
});
const polygons = japan.coordinates as number[][][][];
const coast = polygons
  .map((p) =>
    p
      .map(
        (r) =>
          r
            .map(([lon, lat], i) => {
              const { x, y } = point(lon, lat);
              return `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
            })
            .join(" ") + "Z",
      )
      .join(" "),
  )
  .join(" ");
const positions = Object.fromEntries(
  STATIONS.map((s) => [s.id, point(s.lon, s.lat)]),
);
const palette: Record<StationKind, string> = {
  property: "#faf6e8",
  plus: "#4695bf",
  minus: "#d8654e",
  card: "#d4a842",
  shop: "#8873a1",
};
const labels: Record<string, [number, number]> = {
  tokyo: [20, 3],
  yokohama: [17, 25],
  osaka: [-8, 31],
  kyoto: [13, -19],
  kobe: [-48, 15],
  nagoya: [9, 29],
  gifu: [-37, -10],
  maibara: [-17, -20],
  okayama: [-25, 29],
  hiroshima: [-54, -12],
  hakata: [-47, -9],
  kumamoto: [-64, 2],
  nagasaki: [-40, 22],
  kagoshima: [-55, 27],
  miyazaki: [17, 18],
  takamatsu: [15, -9],
  matsuyama: [-30, 30],
  kochi: [10, 28],
  tottori: [-18, -20],
  kanazawa: [-45, -14],
  toyama: [-10, -20],
  nagano: [8, 22],
  niigata: [-46, -12],
  sendai: [18, 3],
  akita: [-40, -12],
  morioka: [20, 0],
  aomori: [-47, -13],
  hakodate: [-59, 9],
  sapporo: [-55, 1],
  asahikawa: [15, -8],
  obihiro: [-16, 27],
  kushiro: [15, 6],
  wakkanai: [13, -6],
  utsunomiya: [20, -10],
  shizuoka: [4, 28],
};
const regions = [
  ["北海道", 142.2, 44.4],
  ["東北", 139.3, 39.3],
  ["関東", 141.4, 35.3],
  ["中部", 137.2, 37.1],
  ["近畿", 135.3, 33],
  ["中国", 132.4, 35.9],
  ["四国", 133.7, 32.2],
  ["九州", 129.1, 32],
] as const;

export function Board({
  state,
  interactive,
  onMove,
  onInspect,
}: {
  state: GameState;
  interactive: boolean;
  onMove: (id: string) => void;
  onInspect: (id: string) => void;
}) {
  const [camera, setCamera] = useState({ x: 0, y: 0, zoom: 1 });
  const [showNames, setShowNames] = useState(false);
  const drag = useRef<{
    x: number;
    y: number;
    cx: number;
    cy: number;
    moved: boolean;
  } | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const moves = interactive ? legalMoves(state) : [];
  const current = positions[state.players[state.current].station];
  const phase = state.phase;
  const compact =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(max-width: 700px)").matches;
  const season = [12, 1, 2].includes(state.month)
    ? "winter"
    : [3, 4, 5].includes(state.month)
      ? "spring"
      : [6, 7, 8].includes(state.month)
        ? "summer"
        : "autumn";
  const landColor = {
    winter: "#e0e5cd",
    spring: "#cbd7ab",
    summer: "#bdcfa0",
    autumn: "#d9cea5",
  }[season];
  const lastPhase = useRef(phase);
  useEffect(() => {
    if (phase === "move" && lastPhase.current !== "move") {
      const z = compact ? 3.5 : 2.2;
      setCamera({
        x: Math.max(0, Math.min(1000 - 1000 / z, current.x - 500 / z)),
        y: Math.max(0, Math.min(720 - 720 / z, current.y - 360 / z)),
        zoom: z,
      });
    }
    lastPhase.current = phase;
  }, [phase, current.x, current.y, compact]);
  const zoom = (delta: number) =>
    setCamera((c) => {
      const z = Math.max(1, Math.min(3.5, c.zoom + delta));
      return {
        x: Math.max(0, Math.min(1000 - 1000 / z, c.x + 500 / c.zoom - 500 / z)),
        y: Math.max(0, Math.min(720 - 720 / z, c.y + 360 / c.zoom - 360 / z)),
        zoom: z,
      };
    });
  const focus = () => {
    const z = compact ? 3.5 : 2.5;
    setCamera({
      x: Math.max(0, Math.min(1000 - 1000 / z, current.x - 500 / z)),
      y: Math.max(0, Math.min(720 - 720 / z, current.y - 360 / z)),
      zoom: z,
    });
  };
  function activate(id: string) {
    if (drag.current?.moved) return;
    if (moves.includes(id)) onMove(id);
    else onInspect(id);
  }
  const nodeScale = 1 / Math.pow(camera.zoom, 0.3);
  return (
    <section className="board-section" aria-label="日本全国の路線図">
      <div className="board-toolbar">
        <span>
          <span className="live-dot" />
          全国路線図
        </span>
        <div>
          <button
            onClick={() => setShowNames((v) => !v)}
            aria-pressed={showNames}
          >
            駅名 {showNames ? "ON" : "OFF"}
          </button>
          <button onClick={focus}>現在地へ</button>
          <button onClick={() => setCamera({ x: 0, y: 0, zoom: 1 })}>
            全国
          </button>
          <button aria-label="地図を縮小" onClick={() => zoom(-0.4)}>
            −
          </button>
          <button aria-label="地図を拡大" onClick={() => zoom(0.4)}>
            ＋
          </button>
        </div>
      </div>
      <div className={`map-wrap ${phase === "move" ? "moving" : ""}`}>
        <svg
          ref={svg}
          className="japan-map"
          data-season={season}
          viewBox={`${camera.x} ${camera.y} ${1000 / camera.zoom} ${720 / camera.zoom}`}
          aria-label="駅と路線のゲーム盤"
          role="group"
          onPointerDown={(e) => {
            if (
              e.button !== 0 ||
              (e.target as Element).closest('[role="button"]')
            )
              return;
            drag.current = {
              x: e.clientX,
              y: e.clientY,
              cx: camera.x,
              cy: camera.y,
              moved: false,
            };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const scale =
              1000 /
              camera.zoom /
              (svg.current?.getBoundingClientRect().width || 1000);
            if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 5)
              d.moved = true;
            setCamera((c) => ({
              ...c,
              x: Math.max(
                0,
                Math.min(
                  1000 - 1000 / c.zoom,
                  d.cx - (e.clientX - d.x) * scale,
                ),
              ),
              y: Math.max(
                0,
                Math.min(720 - 720 / c.zoom, d.cy - (e.clientY - d.y) * scale),
              ),
            }));
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
        >
          <defs>
            <pattern
              id="sea-waves"
              width="80"
              height="62"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M7 31q10-6 20 0t20 0"
                fill="none"
                stroke="#9fc6cb"
                strokeWidth=".65"
                opacity=".65"
              />
            </pattern>
            <pattern
              id="land-texture"
              width="26"
              height="25"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="8" cy="10" r=".7" fill="#8eaa78" opacity=".25" />
            </pattern>
            <filter
              id="coast-shadow"
              x="-5%"
              y="-5%"
              width="110%"
              height="110%"
            >
              <feDropShadow
                dx="0"
                dy="3"
                stdDeviation="1"
                floodColor="#8bb7b7"
                floodOpacity=".3"
              />
            </filter>
            <symbol id="map-tree" viewBox="0 0 16 20">
              <path d="m8 0-6 10h3l-5 6h16l-5-6h3z" fill="#8aab7e" />
              <path d="M8 15v5" stroke="#779374" strokeWidth="2" />
            </symbol>
            <symbol id="map-mountain" viewBox="0 0 30 22">
              <path d="m0 22 15-22 15 22z" fill="#9cae87" />
              <path d="m9 9 6-9 6 9-4-1-2 3-2-3z" fill="#f5f3e6" />
            </symbol>
          </defs>
          <rect x="0" y="0" width="1000" height="720" fill="#d7e9eb" />
          <rect x="0" y="0" width="1000" height="720" fill="url(#sea-waves)" />
          <path
            d={coast}
            fill={landColor}
            stroke="#8eaa7a"
            strokeWidth="1.3"
            filter="url(#coast-shadow)"
          />
          <path d={coast} fill="url(#land-texture)" />
          {[
            [142.8, 44.4],
            [143.2, 43.6],
            [140.5, 40.8],
            [140.6, 39.6],
            [140.3, 38.8],
            [137.6, 36.2],
            [136.7, 35.9],
            [133.5, 35.1],
            [133.6, 33.7],
            [130.9, 32.7],
          ].map(([lon, lat], i) => {
            const p = point(lon, lat);
            return (
              <use
                key={i}
                href={i > 4 ? "#map-mountain" : "#map-tree"}
                x={p.x}
                y={p.y}
                width={i > 4 ? 22 : 13}
                height={18}
                opacity=".65"
              />
            );
          })}
          {regions.map(([name, lon, lat]) => {
            const p = point(lon, lat);
            return (
              <text key={name} x={p.x} y={p.y} className="region-label">
                {name}
              </text>
            );
          })}
          <g
            className="map-travel-art"
            transform="translate(20 95) scale(.5)"
            pointerEvents="none"
            aria-hidden="true"
          >
            <JourneyArt />
            <text x="370" y="445" textAnchor="middle" className="map-poem">
              次の駅に、いい旅を。
            </text>
          </g>
          <g className="railway-lines">
            {EDGES.map(([a, b]) => (
              <g key={`${a}-${b}`}>
                <line
                  x1={positions[a].x}
                  y1={positions[a].y}
                  x2={positions[b].x}
                  y2={positions[b].y}
                  stroke="#617466"
                  strokeWidth="4"
                />
                <line
                  x1={positions[a].x}
                  y1={positions[a].y}
                  x2={positions[b].x}
                  y2={positions[b].y}
                  stroke="#f4f1df"
                  strokeWidth="1.8"
                  strokeDasharray="2.5 3"
                />
              </g>
            ))}
          </g>
          {state.path.length > 1 && (
            <polyline
              points={state.path
                .map((id) => `${positions[id].x},${positions[id].y}`)
                .join(" ")}
              fill="none"
              stroke="#cf5c40"
              strokeWidth="4"
              opacity=".85"
              strokeLinejoin="round"
            />
          )}
          {STATIONS.map((st) => {
            const p = positions[st.id],
              canMove = moves.includes(st.id),
              goal = st.id === state.destination;
            const label =
              showNames || camera.zoom > 1.7 || st.label || goal || canMove;
            const [dx, dy] = labels[st.id] ?? [12, -10];
            return (
              <g
                key={st.id}
                transform={`translate(${p.x} ${p.y})`}
                role="button"
                tabIndex={0}
                aria-label={canMove ? `${st.name}へ進む` : `${st.name}の駅情報`}
                onClick={() => activate(st.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    activate(st.id);
                  }
                }}
                className={`station-node ${canMove ? "can-move" : ""}`}
              >
                <title>
                  {st.name} · {KIND_NAMES[st.kind]}
                </title>
                <circle r={13 * nodeScale} fill="transparent" />
                {canMove && (
                  <circle
                    className="move-ring"
                    r={11 * nodeScale}
                    fill="#fff8d9"
                    stroke="#ce6a3e"
                    strokeWidth="2"
                  />
                )}
                {goal && (
                  <circle
                    r={13 * nodeScale}
                    fill="none"
                    stroke="#c75439"
                    strokeWidth="2"
                  />
                )}
                <circle
                  r={(st.kind === "property" ? 5.5 : 4.8) * nodeScale}
                  fill={palette[st.kind]}
                  stroke={st.kind === "property" ? "#456452" : "#fffdf3"}
                  strokeWidth="1.4"
                />
                {st.kind === "shop" && (
                  <path
                    d={`M${-2.8 * nodeScale} 0h${5.6 * nodeScale}`}
                    stroke="#fff"
                    strokeWidth="1.3"
                  />
                )}
                {label && (
                  <g
                    transform={`scale(${nodeScale})`}
                    className={`station-label ${goal ? "goal-label" : ""}`}
                  >
                    <text
                      x={dx}
                      y={dy}
                      style={{
                        fontSize:
                          compact && camera.zoom > 1.7
                            ? 13
                            : camera.zoom > 1.7
                              ? 9
                              : 11.5,
                      }}
                    >
                      {st.name}
                    </text>
                  </g>
                )}
                {goal && (
                  <g
                    transform={`translate(${3 * nodeScale},${-33 * nodeScale}) scale(${nodeScale})`}
                  >
                    <path d="M0 0v31" stroke="#844f37" strokeWidth="2" />
                    <path
                      d="M0 0q10-6 20 0v13q-10-6-20 0z"
                      fill="#cf5b3e"
                      stroke="#fff7e4"
                      strokeWidth="1.5"
                    />
                  </g>
                )}
              </g>
            );
          })}
          {state.players.map((p, i) => {
            const pos = positions[p.station];
            const same = state.players
              .slice(0, i)
              .filter((o) => o.station === p.station).length;
            return (
              <g
                className="train-token"
                key={i}
                transform={`translate(${pos.x - 16 + same * 12} ${pos.y - 26 - same * 8}) scale(${nodeScale})`}
                pointerEvents="none"
              >
                <g transform="scale(.42)">
                  <TrainDrawing color={p.color} />
                </g>
                {state.poverty?.player === i && (
                  <g transform="translate(31 -3)">
                    <circle
                      r="7"
                      fill={state.poverty.king ? "#643a5d" : "#8d7695"}
                      stroke="#fff6e3"
                      strokeWidth="1"
                    />
                    <path
                      d="M-3 0h1m4 0h1m-6 3q3-2 6 0"
                      stroke="#fff"
                      strokeWidth="1.3"
                    />
                  </g>
                )}
                <text x="18" y="34" className="token-number">
                  {i + 1}P
                </text>
              </g>
            );
          })}
          <g transform="translate(930 45)" fill="#54766b">
            <path d="m0 0-7 22 7-4 7 4z" />
            <text x="0" y="-8" textAnchor="middle" fontSize="11">
              N
            </text>
          </g>
        </svg>
        <div className="map-hint">
          {phase === "move"
            ? `あと${state.remaining}マス · 光る駅か右の行き先を選択`
            : "ドラッグで地図を移動 · 駅を選ぶと詳細"}
        </div>
      </div>
      <div className="map-legend">
        {Object.entries(KIND_NAMES).map(([kind, name]) => (
          <span key={kind}>
            <i style={{ background: palette[kind as StationKind] }} />
            {name}
          </span>
        ))}
        <span className="map-source">路線はゲーム用に簡略化</span>
      </div>
    </section>
  );
}
