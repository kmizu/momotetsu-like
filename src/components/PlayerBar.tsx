import type { GameState } from "../game/types";
import { annualIncome, totalAssets } from "../game/engine";
import { PROPERTIES, STATION } from "../game/data";
import { Train } from "./Art";

export function money(value: number) {
  return `${value < 0 ? "−" : ""}${Math.abs(value).toLocaleString()}万円`;
}
export function PlayerBar({
  state,
  onSelect,
}: {
  state: GameState;
  onSelect: (i: number) => void;
}) {
  return (
    <section className="player-bar" aria-label="社長の資産">
      {state.players.map((p, i) => (
        <button
          key={i}
          className={`player-summary ${i === state.current ? "is-current" : ""}`}
          style={{ "--player-color": p.color } as React.CSSProperties}
          onClick={() => onSelect(i)}
          aria-label={`${p.name}の資産を見る`}
        >
          <Train color={p.color} />
          <div className="player-summary-body">
            <div className="player-heading">
              <span className="player-number">{i + 1}P</span>
              <strong>{p.name}</strong>
              <span className="cpu-label">{p.cpu ? "CPU" : ""}</span>
              {p.shield && (
                <span title="お守りが有効" className="shield-label">
                  守
                </span>
              )}
              {p.rest > 0 && <span className="rest-label">休</span>}
              {state.poverty?.player === i && (
                <span className="poverty-label">
                  {state.poverty.king ? "大貧乏神" : "貧乏神"}
                </span>
              )}
            </div>
            <div className="asset-value">
              <small>総資産</small>
              <b className={totalAssets(state, i) < 0 ? "negative" : ""}>
                {money(totalAssets(state, i))}
              </b>
            </div>
            <div className="player-detail">
              <span>所持金 {money(p.cash)}</span>
              <span>
                物件{" "}
                {PROPERTIES.filter((pr) => state.owners[pr.id] === i).length}件
              </span>
            </div>
            <div className="sr-only">
              現在地 {STATION[p.station].name}、年間収益{" "}
              {money(annualIncome(state, i))}
            </div>
          </div>
        </button>
      ))}
    </section>
  );
}
