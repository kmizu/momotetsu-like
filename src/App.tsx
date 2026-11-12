import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { createGame, reduceGame, canUseCard } from "./game/engine";
import { nextAIAction } from "./game/ai";
import { readSave, saveGame } from "./game/persistence";
import { CARDS, STATION } from "./game/data";
import type { GameAction, GameConfig, GameState } from "./game/types";
import { Setup } from "./components/Setup";
import { PlayerBar, money } from "./components/PlayerBar";
import { Board } from "./components/Board";
import { CardHand, TurnPanel } from "./components/TurnPanel";
import {
  Assets,
  Dialog,
  Results,
  Rules,
  StationInfo,
} from "./components/GameDialogs";
import { Icon } from "./components/Art";
import "./App.css";

type Modal =
  | { kind: "rules" | "cards" | "restart" | "result" | "settlement" }
  | { kind: "assets"; player: number }
  | { kind: "station"; station: string }
  | { kind: "target"; index: number }
  | null;
type Action = GameAction | { type: "LOAD"; state: GameState };
function reducer(state: GameState | null, a: Action) {
  return a.type === "LOAD" ? a.state : state ? reduceGame(state, a) : state;
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, null);
  const [saved, setSaved] = useState(readSave),
    [modal, setModal] = useState<Modal>(null),
    [paused, setPaused] = useState(false),
    [fast, setFast] = useState(false),
    [rolling, setRolling] = useState(false),
    [saveError, setSaveError] = useState(false);
  const [showSetup, setShowSetup] = useState(true);
  const rollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const close = useCallback(() => setModal(null), []);
  const active = state?.players[state.current];
  const seenSettlement = useRef(0);
  useEffect(
    () => () => {
      if (rollTimer.current) clearTimeout(rollTimer.current);
    },
    [],
  );
  useEffect(() => {
    if (state) {
      setSaveError(!saveGame(state));
    }
  }, [state]);
  useEffect(() => {
    if (!state) return;
    if (state.phase === "finished") setModal({ kind: "result" });
    else if (state.settlement && state.settlement.year > seenSettlement.current)
      setModal({ kind: "settlement" });
    seenSettlement.current = state.settlement?.year ?? 0;
  }, [state?.phase, state?.settlement?.year]);
  useEffect(() => {
    if (
      !state ||
      showSetup ||
      !active?.cpu ||
      paused ||
      modal ||
      state.phase === "finished"
    )
      return;
    const timer = setTimeout(
      () => dispatch(nextAIAction(state)),
      fast ? 90 : state.phase === "move" ? 400 : 850,
    );
    return () => clearTimeout(timer);
  }, [state, active?.cpu, paused, modal, fast, showSetup]);
  function start(config: GameConfig) {
    const next = createGame(config);
    seenSettlement.current = 0;
    dispatch({ type: "LOAD", state: next });
    setSaved(next);
    setShowSetup(false);
    setPaused(false);
    setModal(null);
  }
  function resume() {
    if (saved) {
      seenSettlement.current = saved.settlement?.year ?? 0;
      dispatch({ type: "LOAD", state: saved });
      setShowSetup(false);
    }
  }
  const humanDispatch = (action: GameAction) => {
    if (!state || active?.cpu || rolling || modal || showSetup) return;
    dispatch(action);
  };
  function roll() {
    if (!state || state.phase !== "action" || active?.cpu || rolling || modal)
      return;
    setRolling(true);
    rollTimer.current = setTimeout(() => {
      dispatch({ type: "ROLL" });
      setRolling(false);
    }, 420);
  }
  const openCards = () => setModal({ kind: "cards" });
  function useCard(index: number) {
    if (!state || active?.cpu || rolling) return;
    const id = active!.cards[index];
    if (CARDS[id].target) {
      setModal({ kind: "target", index });
      return;
    }
    if (canUseCard(state, index)) {
      dispatch({ type: "USE_CARD", index });
      close();
    }
  }
  function discard(index: number) {
    if (state && !active?.cpu) {
      dispatch({ type: "DISCARD_CARD", index });
    }
  }
  const title =
    modal?.kind === "rules"
      ? "あそびかた"
      : modal?.kind === "cards"
        ? "社長の手札"
        : modal?.kind === "restart"
          ? "新しい旅に出る？"
          : modal?.kind === "target"
            ? "カードの相手を選ぶ"
            : modal?.kind === "assets"
              ? `${state?.players[modal.player].name}の資産`
              : modal?.kind === "station"
                ? `${STATION[modal.station].name}の駅情報`
                : modal?.kind === "result"
                  ? "旅の成績発表"
                  : "3月の決算";
  return (
    <>
      {showSetup ? (
        <Setup
          saved={saved}
          onStart={start}
          onResume={resume}
          onRules={() => setModal({ kind: "rules" })}
        />
      ) : (
        state && (
          <main className="game-shell">
            <header className="game-header">
              <a
                className="wordmark"
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  setModal({ kind: "restart" });
                }}
              >
                <Icon name="train" size={30} />
                <span>にっぽん鉄道旅</span>
              </a>
              <div className="game-date">
                <span>{state.year}年目</span>
                <b>
                  {state.month}
                  <small>月</small>
                </b>
                <span className="years-left">全{state.years}年</span>
              </div>
              <nav aria-label="ゲームメニュー">
                <button
                  onClick={() => setModal({ kind: "rules" })}
                  aria-label="あそびかた"
                >
                  <Icon name="help" />
                  <span>あそびかた</span>
                </button>
                <button onClick={() => setModal({ kind: "restart" })}>
                  <Icon name="undo" size={19} />
                  <span>新しいゲーム</span>
                </button>
              </nav>
            </header>
            {saveError && (
              <div className="save-warning" role="alert">
                このブラウザに保存できないよ。ページを閉じると進行が失われるので、ストレージ設定を確認してね。
              </div>
            )}
            <PlayerBar
              state={state}
              onSelect={(player) => setModal({ kind: "assets", player })}
            />
            <div className="game-layout">
              <Board
                state={state}
                interactive={!active?.cpu && !rolling && !modal}
                onMove={(station) => humanDispatch({ type: "MOVE", station })}
                onInspect={(station) => setModal({ kind: "station", station })}
              />
              {state.phase === "finished" ? (
                <aside className="turn-panel end-panel">
                  <Icon name="flag" size={46} />
                  <h2>旅の終着駅</h2>
                  <p>{state.years}年間の決算が終わったよ。</p>
                  <button
                    className="primary"
                    onClick={() => setModal({ kind: "result" })}
                  >
                    成績発表を見る
                  </button>
                  <button
                    className="secondary"
                    onClick={() => setModal({ kind: "restart" })}
                  >
                    もう一度遊ぶ
                  </button>
                </aside>
              ) : (
                <TurnPanel
                  state={state}
                  dispatch={humanDispatch}
                  onCards={openCards}
                  rolling={rolling}
                  onRoll={roll}
                  paused={paused}
                  onPause={() => setPaused((v) => !v)}
                  fast={fast}
                  onSpeed={() => setFast((v) => !v)}
                />
              )}
            </div>
            <section className="travel-log">
              <div className="log-heading">
                <h2>旅の記録</h2>
                <span>
                  <Icon name="save" size={13} />
                  {saveError ? "保存できません" : "自動保存済み"}
                </span>
              </div>
              <ol aria-live="polite" aria-relevant="additions">
                {state.log.slice(0, 12).map((entry) => (
                  <li className={entry.tone} key={entry.id}>
                    <time>
                      {entry.year}年 {entry.month}月
                    </time>
                    <span>{entry.text}</span>
                  </li>
                ))}
              </ol>
            </section>
            <footer className="game-footer">
              <span>にっぽん鉄道旅</span>
              <span>所持金と物件で、総資産日本一を目指そう。</span>
            </footer>
          </main>
        )
      )}
      {modal && (
        <Dialog
          title={title}
          onClose={close}
          wide={["cards", "rules", "result"].includes(modal.kind)}
        >
          {modal.kind === "rules" && <Rules />}
          {modal.kind === "cards" && state && (
            <CardHand state={state} onUse={useCard} onDiscard={discard} />
          )}
          {modal.kind === "target" && state && (
            <>
              <p className="dialog-intro">
                「{CARDS[active!.cards[modal.index]].name}」を誰に使う？
              </p>
              <div className="target-list">
                {state.players.map(
                  (p, i) =>
                    i !== state.current && (
                      <button
                        className="target-player"
                        key={i}
                        disabled={!canUseCard(state, modal.index, i)}
                        onClick={() => {
                          dispatch({
                            type: "USE_CARD",
                            index: modal.index,
                            target: i,
                          });
                          close();
                        }}
                        aria-label={`${p.name}を対象にする`}
                      >
                        <span
                          className="target-color"
                          style={{ background: p.color }}
                        />
                        <strong>{p.name}</strong>
                        <span>{STATION[p.station].name}</span>
                        <small>
                          {p.shield
                            ? "お守りあり"
                            : p.rest
                              ? "足止め中"
                              : money(p.cash)}
                        </small>
                        <Icon name="arrow" size={18} />
                      </button>
                    ),
                )}
              </div>
              <button className="text-button" onClick={openCards}>
                手札に戻る
              </button>
            </>
          )}
          {modal.kind === "station" && state && (
            <StationInfo state={state} id={modal.station} />
          )}
          {modal.kind === "assets" && state && (
            <Assets state={state} player={modal.player} />
          )}
          {modal.kind === "result" && state && <Results state={state} />}
          {modal.kind === "settlement" && state?.settlement && (
            <>
              <p className="dialog-intro">
                {state.settlement.year}
                年目の物件収益が入ったよ。独占した駅は収益2倍！
              </p>
              {state.players.map((p, i) => (
                <div className="property-row" key={i}>
                  <strong>{p.name}</strong>
                  <b>{money(state.settlement!.incomes[i])}</b>
                </div>
              ))}
              <button className="primary full-width" onClick={close}>
                次の1年へ
              </button>
            </>
          )}
          {modal.kind === "restart" && (
            <>
              <p>
                今のゲームは自動保存されてるよ。新しいゲームを出発すると、保存内容が上書きされる。
              </p>
              <div className="dialog-actions">
                <button className="secondary" onClick={close}>
                  旅を続ける
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    if (rollTimer.current) clearTimeout(rollTimer.current);
                    setRolling(false);
                    setSaved(readSave());
                    setShowSetup(true);
                    close();
                  }}
                >
                  設定画面へ
                </button>
              </div>
            </>
          )}
        </Dialog>
      )}
    </>
  );
}
