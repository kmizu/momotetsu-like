import { CARDS, CARD_IDS, KIND_NAMES, PROPERTIES, STATION } from "../game/data";
import { canUseCard, distance, legalMoves } from "../game/engine";
import type { GameAction, GameState } from "../game/types";
import { Icon } from "./Art";
import { money } from "./PlayerBar";

export function Dice({ value }: { value: number }) {
  const dots: Record<number, number[]> = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };
  return (
    <svg
      className="die"
      viewBox="0 0 40 40"
      role="img"
      aria-label={`出目${value}`}
    >
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="8"
        fill="#fffdf4"
        stroke="#c6cbb9"
      />
      {dots[value].map((i) => (
        <circle
          key={i}
          cx={10 + (i % 3) * 10}
          cy={10 + Math.floor(i / 3) * 10}
          r={value === 1 ? 4 : 2.6}
          fill={value === 1 ? "#c5573e" : "#345448"}
        />
      ))}
    </svg>
  );
}
export function TurnPanel({
  state,
  dispatch,
  onCards,
  rolling,
  onRoll,
  paused,
  onPause,
  fast,
  onSpeed,
}: {
  state: GameState;
  dispatch: (a: GameAction) => void;
  onCards: () => void;
  rolling: boolean;
  onRoll: () => void;
  paused: boolean;
  onPause: () => void;
  fast: boolean;
  onSpeed: () => void;
}) {
  const p = state.players[state.current],
    goal = STATION[state.destination],
    station = STATION[p.station];
  const human = !p.cpu && !rolling;
  const moves = legalMoves(state);
  const props = PROPERTIES.filter((pr) => pr.station === p.station);
  return (
    <aside className="turn-panel">
      <div className="destination-panel">
        <div>
          <span className="destination-title">
            <Icon name="flag" size={17} />
            次の目的地
          </span>
          <strong>{goal.name}</strong>
          <span>{goal.region}地方</span>
        </div>
        <div className="goal-distance">
          <b>{distance(p.station, goal.id)}</b>
          <small>マス</small>
        </div>
      </div>
      <section className="turn-actions" aria-label="現在の手番">
        <div className="turn-heading">
          <span className="turn-marker" style={{ background: p.color }} />
          <h2>{p.name}の番</h2>
          <span className="turn-status">
            {p.cpu
              ? "CPU思考中"
              : state.phase === "move"
                ? "移動中"
                : "あなたの操作"}
          </span>
        </div>
        <div className="current-location">
          <span>
            現在地　<strong>{station.name}</strong>
          </span>
          <span>{KIND_NAMES[station.kind]}</span>
        </div>
        {state.phase === "action" && (
          <>
            <p className="action-instruction">
              サイコロかカード、どちらで進む？
            </p>
            <button
              className={`primary roll-button ${rolling ? "rolling" : ""}`}
              onClick={onRoll}
              disabled={!human}
            >
              <Icon name="dice" size={27} />
              {rolling ? "サイコロを振っています…" : "サイコロを振る"}
            </button>
            <button
              className="secondary"
              onClick={onCards}
              disabled={!human || !p.cards.length}
            >
              <Icon name="cards" />
              カードを使う <span>{p.cards.length}枚</span>
            </button>
          </>
        )}
        {state.dice.length > 0 && (
          <div className="dice-row">
            {state.dice.map((d, i) => (
              <Dice key={i} value={d} />
            ))}
            <span>
              {state.phase === "move" ? "あと" : "出目"}
              <b>
                {state.phase === "move"
                  ? state.remaining
                  : state.dice.reduce((n, d) => n + d, 0)}
              </b>
              マス
            </span>
          </div>
        )}
        {state.phase === "move" && (
          <div className="move-options">
            <p>次に進む駅を選んでね。</p>
            {moves.map((id) => (
              <button
                key={id}
                onClick={() => dispatch({ type: "MOVE", station: id })}
                disabled={!human}
                className="move-option"
              >
                <span>
                  <i className={`station-kind-dot ${STATION[id].kind}`} />
                  <strong>{STATION[id].name}</strong>
                  <small>{KIND_NAMES[STATION[id].kind]}</small>
                </span>
                <span>
                  目的地まで {distance(id, state.destination)}
                  <Icon name="arrow" size={17} />
                </span>
              </button>
            ))}
            <button
              className="text-button undo-button"
              onClick={() => dispatch({ type: "UNDO_MOVE" })}
              disabled={!human || !state.moveHistory.length}
            >
              <Icon name="undo" size={16} />
              1マス戻って選び直す
            </button>
          </div>
        )}
        {state.phase === "rest" && (
          <div className="rest-message">
            <Icon name="stop" size={30} />
            <strong>今月はひと休み。</strong>
            <p>足止めの効果で、この手番はお休み。</p>
          </div>
        )}
        {state.phase === "landed" && (
          <>
            <div className="arrival-message" role="status">
              {state.message}
            </div>
            {props.length > 0 && (
              <div className="property-list">
                <div className="section-label">
                  <Icon name="building" size={16} />
                  この駅の物件<small>価格 / 収益率</small>
                </div>
                {props.map((pr) => (
                  <div key={pr.id} className="property-row">
                    <div>
                      <strong>{pr.name}</strong>
                      <small>
                        {money(pr.price)} · {pr.rate}%
                      </small>
                    </div>
                    {state.owners[pr.id] !== undefined ? (
                      <span
                        className="owner-label"
                        style={{
                          color: state.players[state.owners[pr.id]].color,
                        }}
                      >
                        {state.players[state.owners[pr.id]].name}
                      </span>
                    ) : (
                      <button
                        onClick={() =>
                          dispatch({ type: "BUY_PROPERTY", property: pr.id })
                        }
                        disabled={!human || p.cash < pr.price}
                      >
                        購入
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
            {station.kind === "shop" && (
              <div className="card-shop">
                <div className="section-label">
                  カード売場 <small>手札 {p.cards.length}/8</small>
                </div>
                {CARD_IDS.map((id) => (
                  <div key={id} className="shop-row">
                    <div>
                      <strong>{CARDS[id].name}</strong>
                      <small>{money(CARDS[id].price)}</small>
                    </div>
                    <button
                      title={CARDS[id].description}
                      onClick={() => dispatch({ type: "BUY_CARD", card: id })}
                      disabled={
                        !human ||
                        p.cash < CARDS[id].price ||
                        p.cards.length >= 8
                      }
                    >
                      購入
                    </button>
                  </div>
                ))}
                {p.cards.length === 8 && (
                  <button
                    className="text-button"
                    onClick={onCards}
                    disabled={!human}
                  >
                    手札を整理する
                  </button>
                )}
              </div>
            )}
          </>
        )}
        {["rest", "landed"].includes(state.phase) && (
          <button
            className="primary next-button"
            onClick={() => dispatch({ type: "END_TURN" })}
            disabled={!human}
          >
            次の社長へ
            <Icon name="arrow" />
          </button>
        )}
        {p.cpu && (
          <div className="cpu-controls">
            <span>{paused ? "CPUを一時停止中" : "CPUが操作しています"}</span>
            <button onClick={onPause}>{paused ? "再開" : "一時停止"}</button>
            <button onClick={onSpeed} aria-pressed={fast}>
              {fast ? "高速" : "通常速度"}
            </button>
          </div>
        )}
      </section>
      <section className="hand-preview">
        <button
          className="hand-heading"
          onClick={onCards}
          aria-label="手札を開く"
        >
          <span>
            <Icon name="cards" size={18} />
            手札 <b>{p.cards.length}/8</b>
          </span>
          <span>
            すべて見る
            <Icon name="arrow" size={14} />
          </span>
        </button>
        <div className="mini-cards">
          {p.cards.slice(0, 3).map((id, i) => (
            <button
              className={`mini-card ${CARDS[id].category}`}
              key={i}
              onClick={onCards}
            >
              <Icon name={CARDS[id].symbol} size={23} />
              <span>{CARDS[id].name.replace("カード", "")}</span>
            </button>
          ))}
          {p.cards.length === 0 && (
            <p className="empty-hand">カード駅に止まって手札を集めよう。</p>
          )}
        </div>
      </section>
      <div className="turn-tip">
        <Icon name="help" size={17} />
        <p>
          {state.poverty?.player === state.current
            ? "貧乏神が付いてる！ 他の列車を通り過ぎると、なすりつけられる。"
            : state.phase === "move"
              ? "出目ぴったりに停車。分かれ道は自由に選べるよ。"
              : "同じ駅の物件を全部買うと独占。3月の収益が2倍になるよ。"}
        </p>
      </div>
    </aside>
  );
}

export function CardHand({
  state,
  onUse,
  onDiscard,
}: {
  state: GameState;
  onUse: (index: number) => void;
  onDiscard: (index: number) => void;
}) {
  const p = state.players[state.current],
    isHuman = !p.cpu;
  return (
    <>
      <p className="dialog-intro">
        {p.name}の手札 {p.cards.length}
        /8枚。カードの使用は、サイコロの代わりに1手を使うよ。
      </p>
      <div className="card-hand">
        {p.cards.map((id, i) => {
          const card = CARDS[id];
          const possible = card.target
            ? state.players.some((_, target) => canUseCard(state, i, target))
            : canUseCard(state, i);
          return (
            <article
              className={`full-card ${card.category}`}
              key={`${i}-${id}`}
            >
              <div className="card-category">
                {card.category === "move"
                  ? "進行"
                  : card.category === "attack"
                    ? "妨害"
                    : "便利"}
              </div>
              <Icon name={card.symbol} size={38} />
              <h3>{card.name}</h3>
              <p>{card.description}</p>
              <button
                className="primary"
                disabled={!isHuman || !possible}
                onClick={() => onUse(i)}
                aria-label={`${card.name}を使う`}
              >
                {state.phase === "action" ? "使う" : "今は使えない"}
              </button>
              <button
                className="text-button"
                disabled={
                  !isHuman || !["action", "landed"].includes(state.phase)
                }
                onClick={() => onDiscard(i)}
                aria-label={`${card.name}を捨てる`}
              >
                捨てる
              </button>
            </article>
          );
        })}
      </div>
      {!p.cards.length && (
        <p className="empty-state">
          手札はまだないよ。黄色のカード駅で手に入れよう。
        </p>
      )}
    </>
  );
}
