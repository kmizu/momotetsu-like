import { useEffect, useMemo, useRef, useState } from "react";
import { EDGES, KIND_NAMES, STATION, STATIONS } from "../game/data";
import { legalMoves } from "../game/engine";
import type { GameState, StationKind } from "../game/types";
import { TrainDrawing } from "./Art";
import { Landscape, type Season } from "./Landscape";
import { coast, positions } from "./mapGeometry";
import {
  boundCamera,
  cameraAt,
  cameraWindow,
  DEFAULT_ZOOM,
  trackCamera,
  zoomCamera,
} from "./mapCamera";

const palette: Record<StationKind, string> = {
  property: "#fff5d0",
  plus: "#46a7d3",
  minus: "#e7795a",
  card: "#f3ca54",
  shop: "#a58cc6",
};
interface Nameplate {
  x: number;
  y: number;
  width: number;
  height: number;
}
function intersects(a: Nameplate, b: Nameplate) {
  return (
    a.x < b.x + b.width + 2 &&
    a.x + a.width + 2 > b.x &&
    a.y < b.y + b.height + 2 &&
    a.y + a.height + 2 > b.y
  );
}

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
  const compact =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(max-width: 700px)").matches;
  const [aspect, setAspect] = useState(compact ? 0.95 : 0.62);
  const current = positions[state.players[state.current].station];
  const [camera, setCamera] = useState(() =>
    cameraAt(current, compact ? 6.2 : DEFAULT_ZOOM, compact ? 0.95 : 0.62),
  );
  const [following, setFollowing] = useState(true),
    [showNames, setShowNames] = useState(true);
  const wrapper = useRef<HTMLDivElement>(null),
    svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ x: number; y: number; cx: number; cy: number } | null>(
    null,
  );
  const lastPlayer = useRef(state.current);
  useEffect(() => {
    const el = wrapper.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0)
        setAspect(entry.contentRect.height / entry.contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const changedPlayer = lastPlayer.current !== state.current;
    if (following)
      setCamera((c) =>
        changedPlayer
          ? cameraAt(current, c.zoom, aspect)
          : trackCamera(c, current, aspect),
      );
    lastPlayer.current = state.current;
  }, [current.x, current.y, state.current, following, aspect]);
  const view = cameraWindow(camera, aspect),
    nodeScale = compact
      ? Math.min(1.2, 4.9 / camera.zoom)
      : 1 / Math.pow(camera.zoom, 0.45);
  const moves = interactive ? legalMoves(state) : [];
  const season: Season = [12, 1, 2].includes(state.month)
    ? "winter"
    : [3, 4, 5].includes(state.month)
      ? "spring"
      : [6, 7, 8].includes(state.month)
        ? "summer"
        : "autumn";
  const overview = () => {
    setFollowing(false);
    setCamera({ x: 0, y: 0, zoom: 1 });
  };
  const focus = () => {
    setFollowing(true);
    setCamera(cameraAt(current, compact ? 6.2 : DEFAULT_ZOOM, aspect));
  };
  const zoom = (delta: number) =>
    setCamera((c) => zoomCamera(c, delta, aspect));
  const activate = (id: string) =>
    moves.includes(id) ? onMove(id) : onInspect(id);
  const names = useMemo(() => {
    const result: Record<string, Nameplate> = {},
      occupied: Nameplate[] = [];
    const ids = STATIONS.filter((st) => {
      const p = positions[st.id];
      return (
        p.x > camera.x - 10 &&
        p.x < camera.x + view.width + 10 &&
        p.y > camera.y - 10 &&
        p.y < camera.y + view.height + 10 &&
        (showNames ||
          st.id === state.destination ||
          st.id === state.players[state.current].station ||
          moves.includes(st.id))
      );
    }).sort((a, b) => {
      const score = (id: string) =>
        (id === state.players[state.current].station ? 100 : 0) +
        (moves.includes(id) ? 70 : 0) +
        (id === state.destination ? 50 : 0) +
        (STATION[id].kind === "property" ? 5 : 0);
      return score(b.id) - score(a.id);
    });
    for (const st of ids) {
      const p = positions[st.id],
        w = (st.name.length * 8.4 + 12) * nodeScale,
        h = 14 * nodeScale;
      const candidates = [
        [10, -22],
        [10, 8],
        [-10 - w / nodeScale, -22],
        [-10 - w / nodeScale, 8],
        [-w / nodeScale / 2, -36],
        [-w / nodeScale / 2, 21],
        [18, -8],
        [-18 - w / nodeScale, -8],
      ];
      let best: Nameplate | undefined,
        bestScore = Infinity;
      for (const [dx, dy] of candidates) {
        const box = {
          x: p.x + dx * nodeScale,
          y: p.y + dy * nodeScale,
          width: w,
          height: h,
        };
        const collisions = occupied.filter((b) => intersects(box, b)).length;
        const stations = STATIONS.filter((other) => {
          const q = positions[other.id];
          return (
            other.id !== st.id &&
            q.x > box.x - 3 &&
            q.x < box.x + w + 3 &&
            q.y > box.y - 3 &&
            q.y < box.y + h + 3
          );
        }).length;
        const outside =
          box.x < camera.x + 2 ||
          box.x + w > camera.x + view.width - 2 ||
          box.y < camera.y + 2 ||
          box.y + h > camera.y + view.height - 2;
        const score =
          collisions * 100 +
          stations * 12 +
          (outside ? 60 : 0) +
          Math.hypot(dx, dy) * 0.05;
        if (score < bestScore) {
          best = box;
          bestScore = score;
        }
      }
      if (
        best &&
        (bestScore < 100 ||
          st.id === state.players[state.current].station ||
          moves.includes(st.id) ||
          st.id === state.destination)
      ) {
        result[st.id] = best;
        occupied.push(best);
      }
    }
    return result;
  }, [
    camera.x,
    camera.y,
    view.width,
    view.height,
    nodeScale,
    showNames,
    state.current,
    state.players,
    state.destination,
    moves.join(","),
  ]);
  return (
    <section
      className="board-section landscape-board"
      aria-label="日本全国の路線図"
    >
      <div className="board-toolbar">
        <span>
          <span className="live-dot" />
          {STATION[state.players[state.current].station].region}の旅
        </span>
        <div>
          <button
            onClick={() => setShowNames((v) => !v)}
            aria-pressed={showNames}
          >
            駅名 {showNames ? "ON" : "OFF"}
          </button>
          <button onClick={focus} aria-pressed={following}>
            列車を追う
          </button>
          <button onClick={overview}>全国</button>
          <button aria-label="地図を縮小" onClick={() => zoom(-0.6)}>
            −
          </button>
          <button aria-label="地図を拡大" onClick={() => zoom(0.6)}>
            ＋
          </button>
        </div>
      </div>
      <div ref={wrapper} className={`map-wrap immersive-map season-${season}`}>
        <svg
          ref={svg}
          className="japan-map"
          data-season={season}
          data-zoom={camera.zoom.toFixed(1)}
          viewBox={`${camera.x} ${camera.y} ${view.width} ${view.height}`}
          role="group"
          aria-label="駅と路線のゲーム盤"
          onPointerDown={(e) => {
            if (
              e.button !== 0 ||
              (e.target as Element).closest('[role="button"],.station-name')
            )
              return;
            drag.current = {
              x: e.clientX,
              y: e.clientY,
              cx: camera.x,
              cy: camera.y,
            };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) < 4)
              return;
            setFollowing(false);
            const scale =
              view.width / (svg.current?.getBoundingClientRect().width || 1000);
            setCamera((c) =>
              boundCamera(
                {
                  ...c,
                  x: d.cx - (e.clientX - d.x) * scale,
                  y: d.cy - (e.clientY - d.y) * scale,
                },
                aspect,
              ),
            );
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
        >
          <Landscape season={season} />
          <g className="railway-lines" pointerEvents="none">
            {EDGES.map(([a, b]) => (
              <g key={`${a}-${b}`}>
                <line
                  x1={positions[a].x}
                  y1={positions[a].y + 1}
                  x2={positions[b].x}
                  y2={positions[b].y + 1}
                  stroke="#66825d"
                  strokeWidth="5.2"
                  opacity=".2"
                />
                <line
                  x1={positions[a].x}
                  y1={positions[a].y}
                  x2={positions[b].x}
                  y2={positions[b].y}
                  stroke="#596251"
                  strokeWidth="3.6"
                />
                <line
                  x1={positions[a].x}
                  y1={positions[a].y}
                  x2={positions[b].x}
                  y2={positions[b].y}
                  stroke="#fff1cb"
                  strokeWidth="2.1"
                  strokeDasharray="1.8 2.3"
                />
                <line
                  x1={positions[a].x}
                  y1={positions[a].y}
                  x2={positions[b].x}
                  y2={positions[b].y}
                  stroke="#596251"
                  strokeWidth=".5"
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
              stroke="#e26c40"
              strokeWidth="2.8"
              strokeLinejoin="round"
              pointerEvents="none"
            />
          )}
          {STATIONS.map((st) => {
            const p = positions[st.id],
              canMove = moves.includes(st.id),
              goal = st.id === state.destination;
            return (
              <g
                key={st.id}
                transform={`translate(${p.x} ${p.y}) scale(${nodeScale})`}
                role="button"
                tabIndex={
                  p.x >= camera.x &&
                  p.x <= camera.x + view.width &&
                  p.y >= camera.y &&
                  p.y <= camera.y + view.height
                    ? 0
                    : -1
                }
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
                <rect
                  x="-12"
                  y="-12"
                  width="24"
                  height="24"
                  rx="5"
                  fill="transparent"
                />
                <rect
                  x="-7"
                  y="-5"
                  width="14"
                  height="12"
                  rx="2"
                  fill="#837f63"
                  opacity=".5"
                />
                <rect
                  x="-7"
                  y="-7"
                  width="14"
                  height="12"
                  rx="2"
                  fill={palette[st.kind]}
                  stroke="#fffbe8"
                  strokeWidth="1.3"
                />
                <rect
                  x="-5.2"
                  y="-5.3"
                  width="10.4"
                  height="8.5"
                  rx="1"
                  fill="none"
                  stroke={st.kind === "property" ? "#b4a272" : "#ffffff75"}
                  strokeWidth=".6"
                />
                {st.kind === "property" && (
                  <path d="M-3 0h6M0-3v6" stroke="#8f9a70" strokeWidth="1" />
                )}
                {st.kind === "shop" && (
                  <path
                    d="M-3-2h6v4h-6z"
                    stroke="#fff9e7"
                    fill="none"
                    strokeWidth="1"
                  />
                )}
                {canMove && (
                  <rect
                    className="move-ring"
                    x="-10"
                    y="-10"
                    width="20"
                    height="19"
                    rx="4"
                    fill="none"
                    stroke="#d36033"
                    strokeWidth="2"
                  />
                )}
                {goal && (
                  <rect
                    x="-10"
                    y="-10"
                    width="20"
                    height="19"
                    rx="4"
                    fill="none"
                    stroke="#d36033"
                    strokeWidth="2"
                  />
                )}
              </g>
            );
          })}
          {state.players.map((p, i) => {
            const pos = positions[p.station],
              same = state.players
                .slice(0, i)
                .filter((o) => o.station === p.station).length;
            return (
              <g
                className="train-token"
                key={i}
                transform={`translate(${pos.x + (-18 + same * 10) * nodeScale} ${pos.y + (-28 - same * 9) * nodeScale}) scale(${nodeScale})`}
                pointerEvents="none"
              >
                <ellipse cx="18" cy="24" rx="20" ry="4" fill="#315a3930" />
                <g transform="scale(.45)">
                  <TrainDrawing color={p.color} />
                </g>
                <g className="token-steam" fill="#fff8e9" opacity=".85">
                  <ellipse cx="28" cy="0" rx="4" ry="2" />
                  <ellipse cx="23" cy="-4" rx="5" ry="3" />
                  <ellipse cx="16" cy="-7" rx="6" ry="3.5" />
                </g>
                <rect
                  x="11"
                  y="27"
                  width="15"
                  height="9"
                  rx="3"
                  fill={p.color}
                  stroke="#fff9dc"
                  strokeWidth=".8"
                />
                <text
                  x="18.5"
                  y="33.7"
                  textAnchor="middle"
                  fill="#fff8e0"
                  fontSize="6.5"
                  fontWeight="800"
                >
                  {i + 1}P
                </text>
                {state.poverty?.player === i && (
                  <g transform="translate(39 -2)">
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
              </g>
            );
          })}
          <g className="station-nameplates">
            {Object.entries(names).map(([id, b]) => {
              const p = positions[id],
                goal = id === state.destination,
                canMove = moves.includes(id);
              return (
                <g
                  key={id}
                  className={`station-name ${goal ? "is-goal" : ""} ${canMove ? "is-reachable" : ""}`}
                  onClick={() => activate(id)}
                  aria-hidden="true"
                >
                  <path
                    d={`M${p.x} ${p.y}L${b.x + b.width / 2} ${b.y + b.height / 2}`}
                    stroke="#658467"
                    strokeWidth=".5"
                  />
                  <rect
                    x={b.x}
                    y={b.y + nodeScale}
                    width={b.width}
                    height={b.height}
                    rx={2.5 * nodeScale}
                    fill="#55734a"
                    opacity=".22"
                  />
                  <rect
                    x={b.x}
                    y={b.y}
                    width={b.width}
                    height={b.height}
                    rx={2.5 * nodeScale}
                    fill={goal ? "#fff0c9" : "#fffbed"}
                    stroke={goal || canMove ? "#d76e42" : "#99ac7d"}
                    strokeWidth={0.8 * nodeScale}
                  />
                  <text
                    x={b.x + b.width / 2}
                    y={b.y + b.height * 0.73}
                    textAnchor="middle"
                    fontSize={8.4 * nodeScale}
                    fontWeight="800"
                    fill={goal || canMove ? "#b95532" : "#354c37"}
                  >
                    {STATION[id].name}
                  </text>
                </g>
              );
            })}
          </g>
          <g
            transform={`translate(${current.x + 12 * nodeScale} ${current.y - 30 * nodeScale}) scale(${nodeScale})`}
            pointerEvents="none"
          >
            <path d="M0 2v23" stroke="#805e3f" strokeWidth="1.3" />
            <path
              d="M0 2h14l-4 5 4 5H0z"
              fill={state.players[state.current].color}
              stroke="#fff8de"
              strokeWidth=".8"
            />
          </g>
        </svg>
        <button
          className="national-inset"
          onClick={overview}
          aria-label="全国を見渡す"
        >
          <span>全国の旅</span>
          <svg viewBox="50 10 900 700" aria-hidden="true">
            <path d={coast} fill="#c7d9a0" stroke="#8ba875" strokeWidth="3" />
            {EDGES.map(([a, b]) => (
              <line
                key={`${a}-${b}`}
                x1={positions[a].x}
                y1={positions[a].y}
                x2={positions[b].x}
                y2={positions[b].y}
                stroke="#90a083"
                strokeWidth="2"
              />
            ))}
            <rect
              x={camera.x}
              y={camera.y}
              width={view.width}
              height={view.height}
              rx="10"
              fill="#fff7c14a"
              stroke="#cc6343"
              strokeWidth="8"
            />
            <circle
              cx={current.x}
              cy={current.y}
              r="12"
              fill="#cd6343"
              stroke="#fff"
              strokeWidth="5"
            />
          </svg>
        </button>
        <div className="scenery-caption">
          <span className="scenery-season">
            {{ spring: "春", summer: "夏", autumn: "秋", winter: "冬" }[season]}
          </span>
          <span>{STATION[state.players[state.current].station].name}周辺</span>
          <small>{following ? "列車に追従中" : "自由に見渡せるよ"}</small>
        </div>
        <div className="map-hint">
          {state.phase === "move"
            ? `あと${state.remaining}マス · 光る駅か行き先を選択`
            : "ドラッグで風景を見渡す · 列車を追うで現在地へ"}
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
