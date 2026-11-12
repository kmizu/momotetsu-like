import { memo } from "react";
import { STATIONS } from "../game/data";
import { coast, onLand, point, positions } from "./mapGeometry";
export type Season = "spring" | "summer" | "autumn" | "winter";

const hash = (x: number, y: number) =>
  (Math.imul(x + 77, 73856093) ^ Math.imul(y + 31, 19349663)) >>> 0;
const terrain: { x: number; y: number; kind: number; scale: number }[] = [];
for (let y = 35; y < 700; y += 11)
  for (let x = 75; x < 930; x += 12) {
    const n = hash(x, y),
      p = { x: x + (n % 5), y: y + (n % 7) };
    if (
      onLand(p) &&
      !STATIONS.some(
        (s) =>
          Math.hypot(positions[s.id].x - p.x, positions[s.id].y - p.y) < 11,
      )
    )
      terrain.push({ ...p, kind: n % 10, scale: 0.65 + (n % 4) * 0.11 });
  }
const towns = STATIONS.filter((s) => s.kind === "property").map((s) => ({
  id: s.id,
  p: positions[s.id],
  houses: [
    [-15, -4],
    [-11, 9],
    [13, 3],
    [19, -8],
    [-2, -18],
    [5, 16],
  ]
    .map(([dx, dy], i) => ({
      x: positions[s.id].x + dx,
      y: positions[s.id].y + dy,
      kind: hash(i, s.id.length) % 3,
    }))
    .filter(onLand),
}));

function LandscapeDefinitions() {
  return (
    <defs>
      <clipPath id="island-clip">
        <path d={coast} />
      </clipPath>
      <linearGradient id="island-green" x1="0" y1="0" x2=".4" y2="1">
        <stop stopColor="var(--land-light)" />
        <stop offset="1" stopColor="var(--land-dark)" />
      </linearGradient>
      <radialGradient id="ocean-blue">
        <stop stopColor="#b0e3e4" />
        <stop offset="1" stopColor="#7cc4da" />
      </radialGradient>
      <pattern
        id="ocean-ripples"
        width="38"
        height="29"
        patternUnits="userSpaceOnUse"
      >
        <path
          d="M3 17q5-2 10 0t10 0M26 5h7"
          stroke="#e1fbef"
          strokeWidth=".5"
          fill="none"
          opacity=".6"
        />
      </pattern>
      <pattern
        id="paddy-rows"
        width="4"
        height="4"
        patternUnits="userSpaceOnUse"
      >
        <path d="m1 4 1-2 1 2" fill="none" stroke="#4d9969" strokeWidth=".5" />
      </pattern>
      <pattern
        id="orchard-rows"
        width="6"
        height="6"
        patternUnits="userSpaceOnUse"
      >
        <circle cx="3" cy="3" r="1.7" fill="#619b52" />
        <circle cx="3.3" cy="2.5" r=".5" fill="#dd8e55" />
      </pattern>
      <symbol id="pine-tree" viewBox="0 0 12 19">
        <ellipse cx="6" cy="17" rx="5" ry="1.5" fill="#426d5040" />
        <path d="M6 11v7" stroke="#796a43" strokeWidth="1.7" />
        <path
          d="m6 0-4 7h2l-4 7h12L8 7h2z"
          fill="var(--forest)"
          stroke="#57885b"
          strokeWidth=".4"
        />
        <path d="m6 1 0 12H2L5 7H4z" fill="#ffffff24" />
        {/* Snowcaps are part of the same vector symbol. */}
        <path d="m6 0-3 5h3l-2 3h5L7 5h2z" fill="var(--snow)" />
      </symbol>
      <symbol id="round-tree" viewBox="0 0 15 20">
        <ellipse cx="8" cy="18" rx="6" ry="1.8" fill="#426d5030" />
        <path d="M7.5 10v9m0-5 4-5" stroke="#8c7045" strokeWidth="1.7" />
        <path
          d="M3 13C-3 9 2 4 5 5 2 0 13-2 12 4c7 0 6 9 1 10z"
          fill="var(--leaf)"
          stroke="#73935c"
          strokeWidth=".4"
        />
        <path
          d="M4 6q-3 4 1 6"
          stroke="#fff7cf"
          strokeWidth="1.4"
          opacity=".5"
          fill="none"
        />
      </symbol>
      <symbol id="hill" viewBox="0 0 34 23">
        <ellipse cx="17" cy="20" rx="17" ry="3" fill="#50794c26" />
        <path
          d="M0 20C3 10 8 1 15 3 19-4 28 8 34 20z"
          fill="#80b15c"
          stroke="#729d52"
          strokeWidth=".6"
        />
        <path
          d="M4 17c4-8 6-10 11-10"
          stroke="#accc77"
          strokeWidth="2"
          fill="none"
        />
      </symbol>
      <symbol id="alpine-mountain" viewBox="0 0 40 33">
        <ellipse cx="20" cy="29" rx="20" ry="3" fill="#52794f22" />
        <path
          d="m0 29 12-23 6 8L25 0l15 29z"
          fill="#779d65"
          stroke="#66865b"
          strokeWidth=".7"
        />
        <path
          d="m12 6-4 10 5-2 4 4-5-12m13-6-7 14 5-3 4 3 3-2z"
          fill="#f3f0d6"
        />
        <path d="m25 0 3 15 12 14H25z" fill="#5c8057" opacity=".45" />
      </symbol>
      <symbol id="paddy" viewBox="0 0 26 19">
        <path
          d="m0 4 21-4 5 14-22 5z"
          fill="#c8d68a"
          stroke="#a4a768"
          strokeWidth="1"
        />
        <path d="m2 5 18-3 4 11-19 4z" fill="#a8d08a" />
        <path d="m2 5 18-3 4 11-19 4z" fill="url(#paddy-rows)" />
        <path
          d="m11 3 3 13M3 10l19-3"
          fill="none"
          stroke="#e0d692"
          strokeWidth="1.2"
        />
      </symbol>
      <symbol id="orchard" viewBox="0 0 25 18">
        <path
          d="m0 4 21-4 4 13-21 5z"
          fill="#b6c982"
          stroke="#99a665"
          strokeWidth=".8"
        />
        <path d="m2 5 18-3 3 10-18 4z" fill="url(#orchard-rows)" />
      </symbol>
      <symbol id="house" viewBox="0 0 16 17">
        <ellipse cx="8" cy="15" rx="8" ry="1.8" fill="#4a704529" />
        <path
          d="M2 7v8h9l3-2V5z"
          fill="#fff0cb"
          stroke="#a58f69"
          strokeWidth=".5"
        />
        <path d="M11 6v9l3-2V5" fill="#e2c594" />
        <path
          d="m0 7 6-7 10 5-5 5z"
          fill="#c77b54"
          stroke="#925e46"
          strokeWidth=".6"
        />
        <path d="m6 0 5 10L0 7z" fill="#db9264" />
        <path d="M4 10h3v5H4z" fill="#a28258" />
        <path d="M8 10h2v2H8z" fill="#80b8bc" />
      </symbol>
      <symbol id="shop-house" viewBox="0 0 19 20">
        <ellipse cx="10" cy="18" rx="9" ry="2" fill="#4a704529" />
        <path
          d="M2 7v11h13l2-3V5z"
          fill="#f5e7bf"
          stroke="#a58f69"
          strokeWidth=".6"
        />
        <path d="M15 7v11l2-3V5" fill="#d7c393" />
        <path
          d="m0 7 6-7 13 5-4 5z"
          fill="#657e77"
          stroke="#4b675a"
          strokeWidth=".6"
        />
        <path d="M2 10h13v3H2z" fill="#b9513c" />
        <path d="M5 10v3m5-3v3" stroke="#f5e8be" strokeWidth="2" />
        <path d="M4 14h8v4H4z" fill="#85b5ae" />
        <path d="M8 14v4" stroke="#b39d73" strokeWidth="1" />
      </symbol>
      <symbol id="building" viewBox="0 0 16 26">
        <ellipse cx="8" cy="24" rx="8" ry="2" fill="#426f492b" />
        <path
          d="M1 5 11 2l4 3v18l-4 2-10-3z"
          fill="#efe5c9"
          stroke="#9da68d"
          strokeWidth=".6"
        />
        <path d="M11 2v23l4-2V5z" fill="#bac9b5" />
        <path d="M3 7v13m3-14v15m3-16v17" stroke="#7baca8" strokeWidth="1.6" />
        <path d="M2 10h8m-8 5h8" stroke="#eee8d3" strokeWidth="1" />
      </symbol>
      <symbol id="farm-barn" viewBox="0 0 25 22">
        <ellipse cx="12" cy="20" rx="12" ry="2" fill="#426f492b" />
        <path
          d="M2 9v11h19V8L12 2z"
          fill="#d08056"
          stroke="#93664b"
          strokeWidth=".7"
        />
        <path d="m0 10 11-10 14 8-3 3-10-7-10 9z" fill="#6b8274" />
        <path d="M7 12h9v8H7z" fill="#efddb1" />
        <path d="M8 13l7 6m0-6-7 6" stroke="#a9805d" />
        <path d="M18 2v18h5V2z" fill="#e9e0bd" />
        <ellipse cx="20.5" cy="2" rx="2.5" ry="2" fill="#bbc7af" />
      </symbol>
      <symbol id="boat" viewBox="0 0 27 20">
        <path
          d="M0 15q13 5 27 0"
          fill="none"
          stroke="#e6f8ee"
          strokeWidth="1.5"
        />
        <path
          d="m3 11 20-2-5 7H8z"
          fill="#faf3d3"
          stroke="#5b8e93"
          strokeWidth=".6"
        />
        <path d="M12 0v11" stroke="#637e72" strokeWidth=".8" />
        <path d="m11 0-7 9h7z" fill="#fffae4" />
        <path d="m13 3 6 5h-6z" fill="#eac384" />
      </symbol>
      <symbol id="lighthouse" viewBox="0 0 16 27">
        <ellipse cx="8" cy="25" rx="8" ry="2" fill="#587d6450" />
        <path
          d="m3 24 2-18h6l2 18z"
          fill="#fff5d3"
          stroke="#a89678"
          strokeWidth=".5"
        />
        <path d="M4 15h8v4H4z" fill="#c86e51" />
        <path
          d="M4 3h8v5H4z"
          fill="#91b5b2"
          stroke="#567c72"
          strokeWidth=".5"
        />
        <path d="m2 3 6-3 6 3z" fill="#bc5c43" />
        <path d="M1 24h14" stroke="#9b9377" strokeWidth="2" />
      </symbol>
      <symbol id="fuji" viewBox="0 0 61 44">
        <ellipse cx="31" cy="40" rx="30" ry="4" fill="#6e9c6b25" />
        <path
          d="M0 39C10 33 16 19 26 4h9c9 15 15 29 26 35z"
          fill="#7fa9a0"
          stroke="#608a80"
          strokeWidth=".7"
        />
        <path d="M31 4v35h30C50 33 44 19 35 4z" fill="#5c918a" />
        <path d="M26 4h9l10 17-7-4-6 5-5-6-8 4z" fill="#fff9e6" />
        <path d="M24 8h14" stroke="#d6e4d6" strokeWidth="1.3" />
        <path d="M4 38h53" stroke="#b3ce9a" strokeWidth="2" />
      </symbol>
      <symbol id="tokyo-tower" viewBox="0 0 31 59">
        <ellipse cx="15" cy="56" rx="15" ry="3" fill="#3d75533d" />
        <path
          d="M15 0v8M15 7 3 55h6l6-13 6 13h7L15 7z"
          fill="#e98858"
          stroke="#bd5b3e"
          strokeWidth=".6"
        />
        <path d="M15 8 10 30h10z" fill="#f8eed3" />
        <path
          d="m11 24 9 7m-8 0 11 12m-2-12L9 43m-4 7 19-7M8 38l18 12"
          fill="none"
          stroke="#b9573b"
          strokeWidth="1"
        />
        <path
          d="M8 30h15v4H8zM11 19h9v3h-9z"
          fill="#d45d3d"
          stroke="#f4d8b1"
          strokeWidth=".6"
        />
        <path d="M6 44h19" stroke="#f8edcf" strokeWidth="2" />
      </symbol>
      <symbol id="castle" viewBox="0 0 46 45">
        <ellipse cx="23" cy="41" rx="23" ry="4" fill="#6ca6a2" opacity=".7" />
        <path
          d="m7 40 4-11h25l4 11z"
          fill="#9caa8c"
          stroke="#738b76"
          strokeWidth=".8"
        />
        <path d="M13 15h20v18H13z" fill="#fff6d9" />
        <path d="M17 8h12v8H17z" fill="#fff6d9" />
        <path d="M13 24h20M18 12h10" stroke="#b6c3a4" strokeWidth="1" />
        <path
          d="M9 15q11-4 14-8 3 4 14 8zM4 25q15-3 19-7 4 4 19 7zM13 8q7-2 10-6 3 4 10 6z"
          fill="#507f72"
          stroke="#315b53"
          strokeWidth=".8"
        />
        <path
          d="M18 27v4m5-4v4m5-4v4M21 16v3m4-3v3"
          stroke="#527b67"
          strokeWidth="1.5"
        />
        <path d="M12 35h22m-24 3h27" stroke="#d7ddbb" strokeWidth="1" />
        <path d="M23 0v4" stroke="#bca25d" strokeWidth="1" />
      </symbol>
      <symbol id="temple" viewBox="0 0 40 36">
        <ellipse cx="20" cy="33" rx="20" ry="3" fill="#4f805230" />
        <path
          d="M6 17v14h28V17z"
          fill="#e4be83"
          stroke="#987550"
          strokeWidth=".7"
        />
        <path d="M11 21v10m8-10v10m10-10v10" stroke="#ae6045" strokeWidth="2" />
        <path
          d="m1 18 19-12 19 12-4 4H5z"
          fill="#687d70"
          stroke="#496958"
          strokeWidth=".8"
        />
        <path d="M17 4h6v7h-6z" fill="#d2ab77" />
        <path d="m11 5 9-5 9 5z" fill="#687d70" />
        <path d="M4 32h32" stroke="#d9d8ac" strokeWidth="3" />
      </symbol>
      <symbol id="torii" viewBox="0 0 29 30">
        <ellipse cx="14" cy="27" rx="14" ry="3" fill="#406f5920" />
        <path d="M6 6v22m17-22v22" stroke="#d8764c" strokeWidth="3" />
        <path
          d="M0 3q14 5 29 0v4H0z"
          fill="#b95e43"
          stroke="#8b5c43"
          strokeWidth=".7"
        />
        <path d="M3 13h23" stroke="#d8764c" strokeWidth="3" />
        <path d="M14 6v7" stroke="#bc6044" strokeWidth="2" />
        <path d="M3 28h6m11 0h6" stroke="#8e8365" strokeWidth="2" />
      </symbol>
      <symbol id="windmill" viewBox="0 0 25 31">
        <ellipse cx="13" cy="28" rx="12" ry="2.5" fill="#4f805230" />
        <path
          d="m9 27 3-17h3l3 17z"
          fill="#fff1d4"
          stroke="#b39d70"
          strokeWidth=".7"
        />
        <path
          d="M13 14V0h3v10zm0 0H0v3h9zm0 0v14h-3V18zm0 0h12v-3h-8z"
          fill="#fff7e3"
          stroke="#8d9f87"
          strokeWidth=".6"
        />
        <circle cx="13" cy="14" r="2" fill="#bd8e57" />
      </symbol>
      <symbol id="clock-tower" viewBox="0 0 29 36">
        <ellipse cx="14" cy="33" rx="14" ry="3" fill="#4f805230" />
        <path
          d="M3 19h24v13H3zM9 9h12v22H9z"
          fill="#fff1d5"
          stroke="#b2a37e"
          strokeWidth=".7"
        />
        <path
          d="m0 19 15-8 14 8zM6 9l9-9 9 9z"
          fill="#b76c4f"
          stroke="#8d644c"
          strokeWidth=".6"
        />
        <circle
          cx="15"
          cy="11"
          r="3"
          fill="#fffce6"
          stroke="#849580"
          strokeWidth=".7"
        />
        <path
          d="M15 9v2l2 1M12 26h6v6h-6z"
          stroke="#849580"
          strokeWidth=".7"
          fill="none"
        />
      </symbol>
    </defs>
  );
}

const landmarks = [
  { id: "fuji", lon: 138.727, lat: 35.36, w: 53, h: 39, dx: -25, dy: -32 },
  { id: "tokyo-tower", station: "tokyo", w: 21, h: 40, dx: 21, dy: -42 },
  { id: "castle", station: "osaka", w: 32, h: 32, dx: -25, dy: -26 },
  { id: "castle", station: "himeji", w: 28, h: 28, dx: -9, dy: -27 },
  { id: "castle", station: "nagoya", w: 28, h: 28, dx: 17, dy: -25 },
  { id: "temple", station: "kyoto", w: 29, h: 26, dx: 10, dy: -29 },
  { id: "temple", station: "nara", w: 25, h: 22, dx: 12, dy: 5 },
  { id: "torii", station: "hiroshima", w: 19, h: 23, dx: -22, dy: 1 },
  { id: "castle", station: "kumamoto", w: 29, h: 29, dx: 13, dy: -28 },
  { id: "clock-tower", station: "sapporo", w: 25, h: 30, dx: 14, dy: -29 },
  { id: "windmill", station: "wakkanai", w: 19, h: 26, dx: 7, dy: 4 },
  { id: "temple", station: "nagano", w: 24, h: 23, dx: 8, dy: -27 },
  { id: "castle", station: "matsuyama", w: 25, h: 26, dx: -5, dy: -25 },
  { id: "clock-tower", station: "hakodate", w: 22, h: 26, dx: 10, dy: 0 },
];
export const Landscape = memo(function Landscape({
  season,
}: {
  season: Season;
}) {
  return (
    <g
      className={`landscape season-${season}`}
      pointerEvents="none"
      aria-hidden="true"
    >
      <LandscapeDefinitions />
      <rect width="1000" height="720" fill="url(#ocean-blue)" />
      <rect width="1000" height="720" fill="url(#ocean-ripples)" />
      <path
        d={coast}
        fill="none"
        stroke="#c9f0d9"
        strokeWidth="9"
        opacity=".48"
      />
      <path
        d={coast}
        transform="translate(0 3.5)"
        fill="#638d6d"
        stroke="#648f70"
        strokeWidth="2.5"
      />
      <path
        d={coast}
        fill="url(#island-green)"
        stroke="#edf2c2"
        strokeWidth="2.2"
      />
      <path d={coast} fill="none" stroke="#8bb474" strokeWidth=".55" />
      <g clipPath="url(#island-clip)">
        {terrain.map((p, i) => (
          <g key={i} transform={`translate(${p.x} ${p.y}) scale(${p.scale})`}>
            {p.kind < 3 ? (
              <use
                href={p.kind === 0 ? "#orchard" : "#paddy"}
                x="-11"
                y="-6"
                width="24"
                height="18"
              />
            ) : p.kind === 3 ? (
              <use
                href="#alpine-mountain"
                x="-17"
                y="-21"
                width="34"
                height="28"
              />
            ) : p.kind === 4 ? (
              <use href="#hill" x="-14" y="-12" width="30" height="21" />
            ) : (
              <>
                <use
                  href={p.kind % 2 ? "#pine-tree" : "#round-tree"}
                  x="-8"
                  y="-12"
                  width="11"
                  height="18"
                />
                <use href="#pine-tree" x="2" y="-17" width="10" height="16" />
                <use href="#round-tree" x="-1" y="-7" width="9" height="13" />
              </>
            )}
          </g>
        ))}
        {towns.map((t) => (
          <g key={t.id}>
            <ellipse
              cx={t.p.x}
              cy={t.p.y}
              rx="18"
              ry="11"
              fill="#efe1b9"
              opacity=".62"
            />
            <path
              d={`M${t.p.x - 20} ${t.p.y + 6}q18-11 39-1m-20-20q-3 17 6 31`}
              fill="none"
              stroke="#f8edce"
              strokeWidth="2.5"
            />
            {t.houses.map((h, i) => (
              <use
                key={i}
                href={
                  h.kind === 0
                    ? "#building"
                    : h.kind === 1
                      ? "#shop-house"
                      : "#house"
                }
                x={h.x - 6}
                y={h.y - 12}
                width={h.kind === 0 ? 11 : 13}
                height={h.kind === 0 ? 19 : 14}
              />
            ))}
          </g>
        ))}
      </g>
      {landmarks.map((m, i) => {
        const p =
          "station" in m ? positions[m.station!] : point(m.lon!, m.lat!);
        return (
          <use
            className={`landmark landmark-${m.id}`}
            key={i}
            href={`#${m.id}`}
            x={p.x + m.dx}
            y={p.y + m.dy}
            width={m.w}
            height={m.h}
          />
        );
      })}
      {[
        [140.2, 34.7],
        [138.5, 34.2],
        [135.3, 33.4],
        [132.5, 34],
        [141.5, 42],
        [130, 32.2],
      ].map(([lon, lat], i) => {
        const p = point(lon, lat);
        return (
          <g key={i}>
            <use href="#boat" x={p.x} y={p.y} width="18" height="13" />
            <path
              d={`M${p.x - 8} ${p.y + 16}q8 2 16 0`}
              fill="none"
              stroke="#e3f8e7"
              strokeWidth=".8"
            />
          </g>
        );
      })}
      {[
        [139.9, 35.2],
        [140.7, 41.8],
        [132.2, 34.3],
      ].map(([lon, lat], i) => {
        const p = point(lon, lat);
        return (
          <use
            key={i}
            href="#lighthouse"
            x={p.x}
            y={p.y}
            width="12"
            height="21"
          />
        );
      })}
    </g>
  );
});
