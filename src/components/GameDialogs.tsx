import { useEffect, useRef } from "react";
import { CARDS, CARD_IDS, KIND_NAMES, PROPERTIES, STATION } from "../game/data";
import { annualIncome, isMonopoly, totalAssets } from "../game/engine";
import type { GameState } from "../game/types";
import { Icon, Train } from "./Art";
import { money } from "./PlayerBar";

export function Dialog({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const el = ref.current;
    el?.focus();
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
      if (e.key === "Tab" && el) {
        const items = Array.from(
          el.querySelectorAll<HTMLElement>(
            'button:not(:disabled),a[href],input,select,[tabindex="0"]',
          ),
        );
        const first = items[0],
          last = items.at(-1);
        if (!first) {
          e.preventDefault();
          return;
        }
        if (
          e.shiftKey &&
          (document.activeElement === first || document.activeElement === el)
        ) {
          e.preventDefault();
          last?.focus();
        } else if (
          !e.shiftKey &&
          (document.activeElement === last || document.activeElement === el)
        ) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", handler);
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handler);
      document.body.style.overflow = before;
      previous?.focus();
    };
  }, [onClose]);
  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={`dialog ${wide ? "wide" : ""}`}
      >
        <header className="dialog-header">
          <h2>{title}</h2>
          <button className="icon-button" onClick={onClose} aria-label="閉じる">
            <Icon name="close" />
          </button>
        </header>
        <div className="dialog-body">{children}</div>
      </div>
    </div>
  );
}

export function Rules() {
  return (
    <div className="rules-content">
      <p className="dialog-intro">
        日本をめぐって物件を育て、最後の決算でいちばん資産の多い社長を目指そう。
      </p>
      <section>
        <h3>1. 毎月、サイコロかカードを選ぶ</h3>
        <p>
          全員が1手ずつ終えると1か月が進むよ。サイコロの数だけ、路線に沿って1駅ずつ移動。分かれ道は自由に選べるけど、同じ手番の中で来た道へすぐに戻ることはできない。行き止まりでは折り返せるよ。移動中の「1マス戻って選び直す」は、停車前だけ使える。
        </p>
      </section>
      <section>
        <h3>2. 目的地に一番乗り</h3>
        <p>
          出目ぴったりで目的地に停まると、年数×1,500〜2,000万円の援助金！
          通り過ぎただけでは到着にならない。到着した駅から路線上で最も遠い社長に貧乏神が付き、次の目的地が決まる。同じ距離ならプレイヤー番号の小さい社長に付くよ。
        </p>
      </section>
      <section>
        <h3>3. 駅に停まると</h3>
        <dl className="rules-stations">
          <dt>物件駅</dt>
          <dd>物件を購入できる。買った物件の価格は総資産に含まれる。</dd>
          <dt>青いプラス駅</dt>
          <dd>年数×100〜400万円の収入。6〜8月は3倍！</dd>
          <dt>赤いマイナス駅</dt>
          <dd>年数×100〜400万円の出費。12〜2月は3倍。</dd>
          <dt>黄色いカード駅</dt>
          <dd>
            14種類からランダムに1枚もらえる。手札は最大8枚、満杯なら受け取れない。
          </dd>
          <dt>紫のカード売場</dt>
          <dd>所持金でカードを買える。満杯なら先に手札を整理しよう。</dd>
        </dl>
        <p>
          資金がマイナスになると、所有物件を価格の高い順に半額で自動売却。不足分は借金として残るよ。カードを使い終えた手番でも、今いる駅で買い物はできる。
        </p>
      </section>
      <section>
        <h3>4. 3月の決算と勝敗</h3>
        <p>
          3月の全員の手番が終わると「価格×収益率」の収益が入る。同じ駅の物件をすべて持つと独占になり、その駅の収益は2倍。設定した年数の最後の決算後、所持金＋物件の購入価格の合計で順位を決める。同額は同じ順位になるよ。
        </p>
      </section>
      <section>
        <h3>5. 貧乏神をなすりつけよう</h3>
        <p>
          貧乏神は持ち主の手番末に、年数×100〜500万円の出費を起こす。ほかの列車と同じ駅に入ると移るので、通り過ぎるだけでもなすりつけられる。同じ駅に複数人いる場合、持ち主からは番号の小さい相手へ移る。逆に、貧乏神の持ち主がいる駅へ入ると受け取る。
        </p>
        <p>
          貧乏神が2回以上悪行をしたあとは20%の確率で大貧乏神に変身。以降2回、年数×1,200〜3,900万円の出費を起こして元に戻る。目的地到着時には改めて最遠の社長に通常の貧乏神が付く。通常移動・飛行カードでは着地時の接触判定があり、場所がえは貧乏神も持ち主について移動する。
        </p>
      </section>
      <section>
        <h3>6. カードで駆け引き</h3>
        <p>
          カードは1手に1枚、サイコロの代わりに使う。進行系を使ったあとに普通のサイコロを追加では振れない。妨害は相手1人を選択。「お守り」は妨害1回でなくなり、貧乏神や赤駅は防げない。足止めは重ね掛けできず、ちょうど1手休み。移動・買い物の途中ではカードを使えないよ。不要なカードを捨てる操作は手数を使わない。
        </p>
        <div className="rules-card-list">
          {CARD_IDS.map((id) => (
            <div key={id}>
              <b>{CARDS[id].name}</b>
              <span>{CARDS[id].description}</span>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h3>保存と操作</h3>
        <p>
          操作のたびに、このブラウザへ自動保存。起動画面の「つづきから」で再開できるよ。盤面は列車の周辺を大きく映し、移動を追いかける。ドラッグで自由に見渡し、＋・−で拡大縮小。「列車を追う」で現在地に戻り、「全国」か小さな全国図で全体を表示できる。CPUは一時停止・速度変更ができる。CPU操作中に手札や情報を開くと、閉じるまで進行を止めるよ。
        </p>
        <p>
          このゲームの路線・価格・収益率・イベントは遊びやすく簡略化した独自の設定。月の切り替わりには15%の確率で、誰か1人に年数×100〜400万円の地域振興収入が入る。
        </p>
      </section>
      <p className="credit">
        独自制作の非公式ゲーム。基本的な進行は
        <a
          href="https://www.konami.com/games/momotetsu/teiban/play.html"
          target="_blank"
          rel="noreferrer"
        >
          桃太郎電鉄 公式「あそびかた」
        </a>
        を参考にしているよ。地形データ：
        <a
          href="https://www.naturalearthdata.com/about/terms-of-use/"
          target="_blank"
          rel="noreferrer"
        >
          Natural Earth（パブリックドメイン）
        </a>
        。イラスト・アイコンは本作オリジナルのSVG。
      </p>
    </div>
  );
}

export function StationInfo({ state, id }: { state: GameState; id: string }) {
  const station = STATION[id],
    props = PROPERTIES.filter((p) => p.station === id);
  return (
    <>
      <p className="dialog-intro">
        {station.region} · {KIND_NAMES[station.kind]}{" "}
        {id === state.destination ? "· いまの目的地" : ""}
      </p>
      {props.length ? (
        <div className="station-property-table">
          {props.map((p) => (
            <div key={p.id} className="property-row">
              <div>
                <strong>{p.name}</strong>
                <small>
                  購入価格 {money(p.price)} · 収益率 {p.rate}%
                </small>
              </div>
              <span>
                {state.owners[p.id] === undefined
                  ? "未購入"
                  : `${state.players[state.owners[p.id]].name} 所有`}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p>
          {station.kind === "plus"
            ? "停車すると収入があるよ。夏は収入3倍！"
            : station.kind === "minus"
              ? "停車すると出費があるよ。冬は出費3倍。"
              : station.kind === "card"
                ? "停車するとカードを1枚もらえるよ。"
                : "停車するとカードを購入できるよ。"}
        </p>
      )}
      <h3 className="small-heading">この駅の列車</h3>
      {state.players
        .filter((p) => p.station === id)
        .map((p) => (
          <div className="station-train" key={p.name}>
            <Train color={p.color} />
            <span>{p.name}</span>
          </div>
        ))}
      {!state.players.some((p) => p.station === id) && (
        <p className="muted">列車は停まっていないよ。</p>
      )}
    </>
  );
}

export function Assets({
  state,
  player,
}: {
  state: GameState;
  player: number;
}) {
  const p = state.players[player],
    owned = PROPERTIES.filter((pr) => state.owners[pr.id] === player);
  return (
    <>
      <div className="assets-header">
        <Train color={p.color} />
        <div>
          <small>
            {STATION[p.station].name}に停車中 · 目的地到着 {p.goals}回
          </small>
          <h3>{money(totalAssets(state, player))}</h3>
        </div>
      </div>
      <div className="asset-breakdown">
        <div>
          <span>所持金</span>
          <b>{money(p.cash)}</b>
        </div>
        <div>
          <span>物件資産</span>
          <b>{money(totalAssets(state, player) - p.cash)}</b>
        </div>
        <div>
          <span>年間の見込み収益</span>
          <b>{money(annualIncome(state, player))}</b>
        </div>
      </div>
      <h3 className="small-heading">所有物件 {owned.length}件</h3>
      {owned.length ? (
        owned.map((pr) => (
          <div className="property-row" key={pr.id}>
            <div>
              <small>
                {STATION[pr.station].name}
                {isMonopoly(state, pr.station, player) ? " · 独占" : ""}
              </small>
              <strong>{pr.name}</strong>
            </div>
            <div className="align-right">
              <b>{money(pr.price)}</b>
              <small>
                収益率 {pr.rate}%
                {isMonopoly(state, pr.station, player) ? " ×2" : ""}
              </small>
            </div>
          </div>
        ))
      ) : (
        <p className="empty-state">まだ物件を持っていないよ。</p>
      )}
    </>
  );
}
export function Results({ state }: { state: GameState }) {
  const sorted = state.players
    .map((p, i) => ({ p, i, assets: totalAssets(state, i) }))
    .sort((a, b) => b.assets - a.assets);
  return (
    <>
      <div className="results-heading">
        <Icon name="flag" size={42} />
        <h3>{state.years}年間の旅、おつかれさま！</h3>
        <p>最後の決算を終えた総資産で、順位が決まったよ。</p>
      </div>
      <div className="rankings">
        {sorted.map((item, index) => {
          const rank =
            1 + sorted.filter((other) => other.assets > item.assets).length;
          return (
            <div
              className={`ranking-row ${rank === 1 ? "winner" : ""}`}
              key={item.i}
            >
              <b className="rank-number">
                {rank}
                <small>位</small>
              </b>
              <Train color={item.p.color} />
              <div>
                <strong>{item.p.name}</strong>
                <small>
                  目的地 {item.p.goals}回 · 物件{" "}
                  {
                    PROPERTIES.filter((pr) => state.owners[pr.id] === item.i)
                      .length
                  }
                  件
                </small>
              </div>
              <b className="rank-assets">{money(item.assets)}</b>
            </div>
          );
        })}
      </div>
      <p className="result-note">
        この結果は保存済み。閉じると、路線図や物件の内訳を見返せるよ。
      </p>
    </>
  );
}
