import { useState } from "react";
import { COLORS } from "../game/data";
import type { GameConfig, GameState } from "../game/types";
import { Icon, JourneyArt, Train } from "./Art";

const names = ["あなた", "あかね", "あおい", "こはく"];
export function Setup({
  saved,
  onStart,
  onResume,
  onRules,
}: {
  saved: GameState | null;
  onStart: (c: GameConfig) => void;
  onResume: () => void;
  onRules: () => void;
}) {
  const [count, setCount] = useState(4),
    [years, setYears] = useState(3);
  const [players, setPlayers] = useState(
    names.map((name, i) => ({ name, cpu: i > 0 })),
  );
  return (
    <main className="setup-page">
      <div className="setup-intro">
        <div className="wordmark">
          <Icon name="train" size={32} />
          <span>にっぽん鉄道旅</span>
        </div>
        <h1>にっぽん鉄道旅</h1>
        <p className="setup-subtitle">めざせ、全国いちのお金持ち。</p>
        <JourneyArt className="journey-art" />
        <p className="intro-copy">
          サイコロを振って、日本の駅から駅へ。
          <br />
          名産の物件を買い、カードで出し抜き、
          <br />
          次の目的地へ、一番乗りしよう。
        </p>
        <div className="intro-details">
          <span>
            <Icon name="flag" />
            全国の実在駅
          </span>
          <span>
            <Icon name="building" />
            物件と決算
          </span>
          <span>
            <Icon name="cards" />
            妨害カード
          </span>
        </div>
        <p className="local-note">1人でCPUと対戦 · 同じ端末でみんなと対戦</p>
      </div>
      <section className="departure-panel" aria-label="ゲーム設定">
        <div className="ticket-top">
          <span>旅のしたく</span>
          <span className="ticket-line">出発駅　東京</span>
        </div>
        <div className="setup-controls">
          <label>
            参加人数
            <select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
            >
              <option value="2">2人</option>
              <option value="3">3人</option>
              <option value="4">4人</option>
            </select>
          </label>
          <label>
            プレイ年数
            <select
              value={years}
              onChange={(e) => setYears(Number(e.target.value))}
            >
              {[1, 3, 5, 10].map((y) => (
                <option value={y} key={y}>
                  {y}年
                  {y === 1 ? "（おためし）" : y === 3 ? "（おすすめ）" : ""}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="player-config">
          {players.slice(0, count).map((p, i) => (
            <div className="player-config-row" key={i}>
              <Train color={COLORS[i]} />
              <label>
                <span>{i + 1}P 社長の名前</span>
                <input
                  maxLength={12}
                  aria-label={`${i + 1}Pの名前`}
                  value={p.name}
                  onChange={(e) =>
                    setPlayers((ps) =>
                      ps.map((old, j) =>
                        j === i ? { ...old, name: e.target.value } : old,
                      ),
                    )
                  }
                />
              </label>
              <label>
                <span>操作</span>
                <select
                  aria-label={`${i + 1}Pの操作`}
                  value={p.cpu ? "cpu" : "human"}
                  onChange={(e) =>
                    setPlayers((ps) =>
                      ps.map((old, j) =>
                        j === i
                          ? { ...old, cpu: e.target.value === "cpu" }
                          : old,
                      ),
                    )
                  }
                >
                  <option value="human">人間</option>
                  <option value="cpu">CPU</option>
                </select>
              </label>
            </div>
          ))}
        </div>
        <p className="departure-note">
          所持金1,000万円・カード3枚で出発。
          <br />
          最後の3月、総資産がいちばん多い社長が優勝！
        </p>
        <button
          className="primary departure-button"
          onClick={() => onStart({ years, players: players.slice(0, count) })}
        >
          このメンバーで出発
          <Icon name="arrow" />
        </button>
        {saved && (
          <button className="resume-button" onClick={onResume}>
            <Icon name="save" />
            つづきから{" "}
            <span>
              {saved.year}年目 {saved.month}月
            </span>
          </button>
        )}
        <button className="text-button rules-link" onClick={onRules}>
          <Icon name="help" size={18} />
          あそびかたを読む
        </button>
      </section>
      <footer className="setup-footer">
        にっぽん鉄道旅<span>全国をめぐる、鉄道経営すごろく。</span>
      </footer>
    </main>
  );
}
