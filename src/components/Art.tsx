import { useId } from "react";

export function Icon({
  name,
  size = 22,
  className = "",
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {name === "train" ? (
        <>
          <path d="M6 17h12V7a4 4 0 0 0-4-4h-4a4 4 0 0 0-4 4zM8 21l2-4m6 4-2-4M6 9h12M12 3v6" />
          <circle cx="9" cy="13" r="1" />
          <circle cx="15" cy="13" r="1" />
        </>
      ) : name === "dice" ? (
        <>
          <rect x="3" y="3" width="18" height="18" rx="4" />
          {[
            [7, 7],
            [17, 7],
            [12, 12],
            [7, 17],
            [17, 17],
          ].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r="1" fill="currentColor" />
          ))}
        </>
      ) : name === "cards" ? (
        <>
          <rect x="7" y="4" width="12" height="17" rx="2" />
          <path d="M4 17 2 5a2 2 0 0 1 2-2l8-1M11 10h4m-4 4h4" />
        </>
      ) : name === "shield" ? (
        <>
          <path d="m12 2 8 3v6c0 5-8 11-8 11S4 16 4 11V5z" />
          <path d="m8 11 3 3 5-6" />
        </>
      ) : name === "coin" ? (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="m8 7 4 5 4-5m-4 5v6m-4-6h8m-8 3h8" />
        </>
      ) : name === "flight" ? (
        <>
          <path d="m3 11 18-8-8 18-2-8zM11 13l5-5" />
        </>
      ) : name === "stop" ? (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M9 8v8m6-8v8" />
        </>
      ) : name === "swap" ? (
        <>
          <path d="M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4" />
        </>
      ) : name === "flag" ? (
        <>
          <path d="M5 22V3c5-4 9 4 15 0v11c-6 4-10-4-15 0" />
        </>
      ) : name === "building" ? (
        <>
          <path d="M4 21V5l8-3 8 3v16M2 21h20M9 21v-5h6v5M8 7h1m6 0h1M8 11h1m6 0h1" />
        </>
      ) : name === "close" ? (
        <path d="m6 6 12 12M6 18 18 6" />
      ) : name === "arrow" ? (
        <path d="M4 12h16m-6-6 6 6-6 6" />
      ) : name === "help" ? (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4m0 4h.01" />
        </>
      ) : name === "undo" ? (
        <>
          <path d="m8 4-5 5 5 5M3 9h11a6 6 0 0 1 0 12h-3" />
        </>
      ) : name === "sound" ? (
        <>
          <path d="m10 5-5 4H2v6h3l5 4zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" />
        </>
      ) : name === "save" ? (
        <>
          <path d="M4 3h13l4 4v14H3V3zM7 3v6h10V3M7 21v-8h10v8" />
        </>
      ) : (
        <circle cx="12" cy="12" r="8" />
      )}
    </svg>
  );
}

// Original scalable locomotive, used on the board and in player portraits.
export function Train({
  color = "#234b43",
  className = "",
}: {
  color?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 90 58"
      width="90"
      height="58"
      className={className}
      aria-hidden="true"
    >
      <TrainDrawing color={color} />
    </svg>
  );
}
export function TrainDrawing({ color = "#234b43" }: { color?: string }) {
  return (
    <g>
      <path d="M7 48h78" stroke="#3d5147" strokeWidth="3" />
      <path
        d="M14 46 9 52m12-6-5 6m14-6-5 6m14-6-5 6m14-6-5 6m14-6-5 6m14-6-5 6m14-6-5 6"
        stroke="#9d8b6f"
        strokeWidth="2"
      />
      <path
        d="M17 34V15h24v18h29V22h8v16l8 7H12V34z"
        fill={color}
        stroke="#253c35"
        strokeWidth="1.5"
      />
      <path d="M13 14h31l-3-5H17z" fill="#253c35" />
      <rect
        x="21"
        y="17"
        width="14"
        height="12"
        rx="2"
        fill="#d6e9dc"
        stroke="#dab76d"
        strokeWidth="2"
      />
      <path
        d="M42 27h27v12H42z"
        fill={color}
        stroke="#dab76d"
        strokeWidth="1.6"
      />
      <path d="M56 27V12h8v15" fill="#253c35" />
      <path d="M54 10h12l-2 5h-8z" fill="#cda456" />
      <rect x="43" y="21" width="6" height="7" rx="2" fill="#d4ad61" />
      <path d="M11 39h70v6H11z" fill="#ae4a35" />
      <path d="m78 39 8 8H74z" fill="#ae4a35" stroke="#253c35" />
      {[24, 43, 62].map((cx) => (
        <g key={cx}>
          <circle
            cx={cx}
            cy="42"
            r="8"
            fill="#253c35"
            stroke="#d4ad61"
            strokeWidth="2"
          />
          <path
            d={`M${cx - 5} 42h10m-5-5v10`}
            stroke="#d4ad61"
            strokeWidth="1.2"
          />
          <circle cx={cx} cy="42" r="2" fill="#d4ad61" />
        </g>
      ))}
      <path d="M24 42h39" stroke="#ad8f54" strokeWidth="2" />
      <circle cx="76" cy="26" r="3" fill="#efd493" />
    </g>
  );
}

export function JourneyArt({ className = "" }: { className?: string }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 740 410"
      width="740"
      height="410"
      className={className}
      role="img"
      aria-label="桜と富士山を背景に走る緑色の蒸気機関車のイラスト"
    >
      <defs>
        <linearGradient id={`${uid}sky`} x2="0" y2="1">
          <stop stopColor="#dbe9e4" />
          <stop offset="1" stopColor="#f1f1df" />
        </linearGradient>
        <linearGradient id={`${uid}train`} x2="0" y2="1">
          <stop stopColor="#3d6b59" />
          <stop offset="1" stopColor="#163d34" />
        </linearGradient>
        <pattern
          id={`${uid}grass`}
          width="34"
          height="12"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="m2 12 3-6 3 6m14 0 2-4 2 4"
            stroke="#a1b187"
            strokeWidth="1"
            fill="none"
          />
        </pattern>
      </defs>
      <path
        d="M12 220C-28 80 109 24 251 48 416-17 641 14 717 143c99 191-61 216-254 217L98 342z"
        fill={`url(#${uid}sky)`}
      />
      <circle cx="560" cy="93" r="39" fill="#eac6a4" opacity=".6" />
      <path d="m320 228 142-159 134 159z" fill="#7fa99d" />
      <path d="m408 130 54-61 53 63-28-7-24 15-22-17z" fill="#fffdf3" />
      <path
        d="M19 253 142 155l105 85 98-45 125 79 129-54 133 52v75H19z"
        fill="#aabd98"
      />
      <path
        d="M5 285c117-40 186-9 258 2s138 2 220-17 170-9 252 16v63H5z"
        fill="#cfcea5"
      />
      <path d="M0 316h740v61H0z" fill={`url(#${uid}grass)`} />
      {[90, 125, 171, 582, 614, 645, 688].map((x, i) => (
        <g key={x} transform={`translate(${x} ${230 + (i % 3) * 15})`}>
          <path
            d="m0-48-17 32h10l-15 22h44L7-16h10z"
            fill={i % 2 ? "#708d65" : "#8ba476"}
          />
          <path d="M0 0v19" stroke="#74785b" strokeWidth="3" />
        </g>
      ))}
      <path d="M13 360h714M8 372h726" stroke="#786f55" strokeWidth="4" />
      {Array.from({ length: 23 }, (_, i) => (
        <path
          key={i}
          d={`m${i * 33} 380 13-27`}
          stroke="#ab9b77"
          strokeWidth="7"
        />
      ))}
      <g transform="translate(70 131)">
        <path
          d="M0 134h170v84H0z"
          fill="#294e40"
          stroke="#233f34"
          strokeWidth="3"
        />
        <path d="M-7 136h184l-11-13H4z" fill="#273f35" />
        <path d="M0 193h170v12H0z" fill="#d0b270" />
        {[14, 52, 90, 128].map((x) => (
          <g key={x}>
            <rect
              x={x}
              y="145"
              width="26"
              height="33"
              rx="4"
              fill="#e6ddb3"
              stroke="#d0b270"
              strokeWidth="3"
            />
            <path d={`M${x + 13} 145v33`} stroke="#947e4e" strokeWidth="2" />
          </g>
        ))}
        <path d="M0 211h172v9H0z" fill="#a7563a" />
        {[30, 138].map((x) => (
          <g key={x}>
            <circle
              cx={x}
              cy="222"
              r="17"
              fill="#293e34"
              stroke="#c4ac72"
              strokeWidth="4"
            />
            <circle cx={x} cy="222" r="5" fill="#b2a06a" />
          </g>
        ))}
      </g>
      <g transform="translate(255 81)">
        <path
          d="M10 206V112h94v92h198v48H5v-42z"
          fill={`url(#${uid}train)`}
          stroke="#294335"
          strokeWidth="3"
        />
        <path d="M1 114h112l-13-15H16z" fill="#273f35" />
        <path d="M15 111h87" stroke="#d0b270" strokeWidth="4" />
        <rect
          x="30"
          y="129"
          width="48"
          height="51"
          rx="5"
          fill="#bed1bb"
          stroke="#d0b270"
          strokeWidth="5"
        />
        <path d="M53 130v48" stroke="#44664f" strokeWidth="3" />
        <path
          d="M104 161h166a36 36 0 0 1 0 72H104z"
          fill={`url(#${uid}train)`}
          stroke="#d0b270"
          strokeWidth="3"
        />
        <path d="M138 163v68m75-68v68" stroke="#d0b270" strokeWidth="5" />
        <path
          d="M220 161V83h25v78"
          fill="#263c31"
          stroke="#b39c65"
          strokeWidth="3"
        />
        <path d="m213 78 5 19h30l6-19z" fill="#bd9b56" />
        <rect x="139" y="141" width="22" height="23" rx="9" fill="#c4a967" />
        <path
          d="M0 235h304v18H0z"
          fill="#ac4f36"
          stroke="#7d4731"
          strokeWidth="2"
        />
        <path
          d="m298 225 30 43h-46z"
          fill="#ac4f36"
          stroke="#714a35"
          strokeWidth="3"
        />
        {[39, 119, 199, 264].map((x, i) => (
          <g key={x}>
            <circle
              cx={x}
              cy="253"
              r={i === 3 ? 19 : 28}
              fill="#243e31"
              stroke="#b5a370"
              strokeWidth="4"
            />
            {[0, 45, 90, 135].map((a) => (
              <path
                key={a}
                d={`M${x - 22} 253h44`}
                stroke="#9f9263"
                strokeWidth="2"
                transform={`rotate(${a} ${x} 253)`}
              />
            ))}
            <circle cx={x} cy="253" r="7" fill="#cfb477" />
          </g>
        ))}
        <path
          d="M39 253h160"
          stroke="#c1ad7b"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path d="M39 253h160" stroke="#7b7756" strokeWidth="2" />
        <circle
          cx="283"
          cy="178"
          r="12"
          fill="#ecd49b"
          stroke="#b29c61"
          strokeWidth="5"
        />
        <path d="M21 199h54" stroke="#d0b270" strokeWidth="3" />
      </g>
      <g fill="#fffdf2" opacity=".9" className="art-steam">
        <ellipse cx="486" cy="146" rx="21" ry="13" />
        <ellipse cx="460" cy="127" rx="28" ry="20" />
        <ellipse cx="421" cy="111" rx="38" ry="26" />
        <ellipse cx="369" cy="97" rx="48" ry="29" />
      </g>
      <path
        d="M-5 59Q91 84 202 9M39 68 25 16M80 59 88 4M128 39l-4-36M43 70 82 114"
        fill="none"
        stroke="#78654d"
        strokeWidth="9"
        strokeLinecap="round"
      />
      {[
        [20, 29],
        [43, 53],
        [75, 67],
        [98, 24],
        [131, 28],
        [154, 29],
        [181, 15],
        [54, 94],
        [92, 111],
        [17, 67],
        [117, 61],
      ].map(([x, y], i) => (
        <g
          key={i}
          transform={`translate(${x} ${y})`}
          fill={i % 2 ? "#eeb8ad" : "#f5cec2"}
        >
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse
              key={a}
              rx="7"
              ry="10"
              cy="-7"
              transform={`rotate(${a})`}
            />
          ))}
          <circle r="3" fill="#c9916a" />
        </g>
      ))}
      <g fill="#e9b5a5">
        <path d="m178 120 9-2-3 9zM646 176l8 4-7 6zM61 211l9-2-3 9zM673 314l8 4-7 6z" />
      </g>
      <path
        d="M620 84q7-8 15 0 7-8 15 0m-24 21q5-5 10 0 5-5 10 0"
        stroke="#748e80"
        fill="none"
        strokeWidth="2"
      />
    </svg>
  );
}
