import { useState } from 'react';
import {
  Dice5,
  Layers,
  Menu,
  Map,
  Users,
  MapPin,
  List,
  Flag,
  Heart,
  Coins,
  ChevronRight,
  FastForward,
  BookOpen,
} from 'lucide-react';
import { BOOSTS, JOBS } from '../game/tactics';
import { stationById, distance, PROPERTY_INDEX } from '../game/board';
import {
  currentPlayer,
  ranking,
  yearOf,
  monthOf,
  season,
  displayName,
  totalAssets,
  ownedProperties,
  encounter,
  fighterOf,
  legalSteps,
  stationIncome,
} from '../game/reducer';
import { routes } from '../game/routes';
import { CARDS } from '../game/cards';
import { expToNext } from '../game/battle';
import { GameState } from '../game/types';
import { Bar, Panel, PlayProps, yen } from './Common';
import { Sprite } from './Sprite';
import { kinds } from './Board';

export type Screen =
  'menu' | 'help' | 'settings' | 'routes' | 'cards' | 'players' | 'log' | 'quit' | 'station' | 'music';
export type Open = (screen: Screen) => void;
type Actions = { open: Open; dispatch: PlayProps['dispatch']; s: GameState };
const label = (id: string) => stationById(id).name;
const tag = (s: GameState, id: string) =>
  id === s.destination ? '目的地' : encounter(s, id)?.name || kinds[stationById(id).kind];

export function Hud({
  s,
  open,
  dispatch,
  overview,
  toggle,
  locked,
  travel,
  run,
  stop,
  fast,
  boost,
}: PlayProps &
  Actions & {
    overview: boolean;
    toggle: () => void;
    travel: boolean;
    run: (path: string[]) => void;
    stop: () => void;
    fast: boolean;
    boost: () => void;
  }) {
  const p = currentPlayer(s),
    d = distance(p.pos, s.destination),
    rolling = s.phase === 'moving';
  const steps = legalSteps(s);
  const manual = !locked && !travel;
  const best = manual && rolling ? routes(s)[0] : [];
  return (
    <>
      <button className="profile plate" onClick={() => open('players')}>
        <span className="portrait" style={{ borderColor: p.color }}>
          <Sprite name={p.job} />
        </span>
        <span>
          <strong>
            {p.name} <small>{p.kind === 'cpu' ? 'CPU' : 'Lv.' + p.level}</small>
          </strong>
          <small>
            <Coins />
            {yen(p.money)}
          </small>
          <small>
            <Heart />
            HP {p.hp}/{p.maxHp}
          </small>
          <Bar value={p.hp} max={p.maxHp} />
        </span>
      </button>
      <button className="schedule" onClick={toggle}>
        <b>
          {yearOf(s)}年目　{season(s)}　{monthOf(s)}月
        </b>
        <span>
          <MapPin />
          目的地　{label(s.destination)}　あと{d}駅
        </span>
      </button>
      <div className="corner">
        <button className="circle" aria-label="早送り" aria-pressed={fast} onClick={boost}>
          <FastForward />
        </button>
        <button className="circle" aria-label="メニュー" onClick={() => open('menu')}>
          <Menu />
        </button>
      </div>
      <div className="dock">
        {overview ? (
          <>
            <div className="note">
              全国マップ　{label(p.pos)} → {label(s.destination)}
            </div>
            <button className="gold" onClick={toggle}>
              現在地に戻る
            </button>
          </>
        ) : rolling ? (
          <>
            <div className="note" aria-live="polite">
              {s.dice.map((d, i) => (
                <span className={'die d' + d} key={i} aria-label={d + 'の目'}>
                  {Array.from({ length: 9 }, (_, k) => (
                    <i key={k} />
                  ))}
                </span>
              ))}{' '}
              のこり {s.stepsLeft} マス
            </div>
            {manual ? (
              <>
                <div className="steps">
                  {steps.map((id) => (
                    <button key={id} onClick={() => dispatch({ type: 'step', to: id })}>
                      {label(id)}
                      <small>{tag(s, id)}</small>
                    </button>
                  ))}
                </div>
                <div className="row">
                  <button className="gold" onClick={() => open('routes')}>
                    <List />
                    行き先を選ぶ
                  </button>
                  <button
                    className={best[best.length - 1] === s.destination ? 'gold' : 'blue'}
                    onClick={() => run(best)}
                  >
                    <FastForward />
                    {best[best.length - 1] === s.destination
                      ? '目的地へ！'
                      : label(best[best.length - 1]) + 'へ'}
                  </button>
                </div>
              </>
            ) : travel ? (
              <button onClick={stop}>途中で止める</button>
            ) : null}
          </>
        ) : (
          <>
            <div className="note">
              {s.jinx === p.id && <Sprite name="jinx" size={34} />}
              {displayName(p)}の番　{label(p.pos)}駅
            </div>
            <div className="actions">
              {manual && s.phase === 'turnStart' ? (
                <>
                  <button className="gold" onClick={() => dispatch({ type: 'roll' })}>
                    <Dice5 />
                    サイコロをふる{s.diceCount !== 1 && (s.diceCount ? ' ×' + s.diceCount : ' ①')}
                  </button>
                  <button className="blue" onClick={() => open('cards')}>
                    <Layers />
                    カード {p.cards.length}
                  </button>
                </>
              ) : (
                <span className="note">{p.name}が考え中…</span>
              )}
              <div className="tools">
                <button onClick={() => open('players')}>
                  <Users />
                  成績
                </button>
                <button onClick={() => open('log')}>
                  <BookOpen />
                  記録
                </button>
                <button onClick={toggle}>
                  <Map />
                  マップ
                </button>
                <button onClick={() => open('menu')}>
                  <Menu />
                  メニュー
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}

export function RouteList({
  s,
  run,
  close,
}: {
  s: GameState;
  run: (p: string[]) => void;
  close: () => void;
}) {
  const [preview, select] = useState<string[]>();
  const end = preview?.[preview.length - 1];
  return (
    <Panel title={'あと' + s.stepsLeft + 'マスで着く駅'} close={close}>
      {preview && end ? (
        <>
          <h3>
            {label(end)}　{tag(s, end)}
          </h3>
          <p>{[currentPlayer(s).pos, ...preview].map(label).join(' → ')}</p>
          <StationInfo s={s} id={end} />
          <button className="gold" onClick={() => run(preview)}>
            このルートで進む
          </button>
          <button onClick={() => select(undefined)}>選び直す</button>
        </>
      ) : (
        <>
          <small>目的地に近い順。駅を選ぶとルートが見られるよ。</small>
          {routes(s).map((path) => {
            const id = path[path.length - 1],
              here = s.players.filter((p) => p.pos === id && p.id !== s.turn);
            return (
              <button
                className={'item ' + (s.destination === id ? 'gold' : '')}
                key={id}
                onClick={() => select(path)}
              >
                <span>
                  {label(id)}　{tag(s, id)}
                  <small>
                    {here.length
                      ? '決闘可　' + here.map((p) => p.name).join('・')
                      : '最初の駅　' + label(path[0])}
                  </small>
                </span>
                <b>あと{distance(id, s.destination)}駅</b>
                <ChevronRight />
              </button>
            );
          })}
        </>
      )}
    </Panel>
  );
}
export function StationInfo({ s, id }: { s: GameState; id: string }) {
  const st = stationById(id),
    m = encounter(s, id);
  return (
    <>
      <p>
        {kinds[st.kind]}駅　
        {distance(id, s.destination) ? '目的地まで' + distance(id, s.destination) + '駅' : '目的地！'}
      </p>
      {m && (
        <div className="row">
          <Sprite name={m.sprite} size={74} />
          <span>
            {m.name} Lv.{m.level}
            <small>
              HP {m.hp}　攻撃 {m.atk}　防御 {m.def}
            </small>
            <small>
              賞金 {yen(m.gold)}　経験値 {m.exp}
            </small>
          </span>
        </div>
      )}
      {st.properties.map((d) => (
        <div className="spread" key={d.id}>
          {d.name}　{yen(d.price)}
          <small>
            {s.players[s.owners[d.id]]?.name || '空き'}　年{d.rate}%
          </small>
        </div>
      ))}
      {s.players
        .filter((p) => p.pos === id)
        .map((p) => (
          <div className="row" key={p.id}>
            <Sprite name="train" size={41} seat={p.id} />
            {p.name} Lv.{p.level}　HP {p.hp}
          </div>
        ))}
    </>
  );
}
export function Cards({ s, dispatch, close }: PlayProps & { close: () => void }) {
  const p = currentPlayer(s);
  const [idx, select] = useState<number>();
  const id = idx !== undefined ? p.cards[idx] : undefined,
    card = id && CARDS[id];
  function play(targetId?: number) {
    dispatch({ type: 'useCard', index: idx!, targetId });
    close();
  }
  return (
    <Panel title={'手札　' + p.cards.length + ' / 6'} close={close}>
      {id && card ? (
        <>
          <Sprite name="card" size={72} />
          <h3>{card.name}</h3>
          <p>{card.text}</p>
          <small>戦闘で使うと　{BOOSTS[id].text}</small>
          {s.cardUsed ? (
            <p>この手番ではもう使ったよ。</p>
          ) : card.needsTarget ? (
            s.players
              .filter((q) => q.id !== p.id)
              .map((q) => (
                <button
                  className="item"
                  key={q.id}
                  disabled={
                    (id === 'steal' && !ownedProperties(s, q.id).length) ||
                    (id === 'shred' && !q.cards.length)
                  }
                  onClick={() => play(q.id)}
                >
                  <Sprite name={q.job} size={48} />
                  <span>
                    {q.name}に使う　Lv.{q.level}
                    <small>
                      HP {q.hp}　手札 {q.cards.length}枚　物件 {ownedProperties(s, q.id).length}件
                    </small>
                    <small>
                      {label(q.pos)}　目的地まで{distance(q.pos, s.destination)}駅
                    </small>
                  </span>
                  <ChevronRight />
                </button>
              ))
          ) : (
            <button disabled={id === 'guard' && s.jinx !== p.id} className="gold" onClick={() => play()}>
              旅で使う
            </button>
          )}
          <button onClick={() => select(undefined)}>手札へ戻る</button>
        </>
      ) : (
        <>
          <small>
            {s.cardUsed ? 'この手番の旅カードは使用済み' : '出発前に1枚。戦闘では毎回、技に重ねられるよ。'}
          </small>
          {!p.cards.length && <p>次の手番で1枚補充！</p>}
          {p.cards.map((c, i) => (
            <button key={i} className="item" onClick={() => select(i)}>
              <Sprite name="card" size={50} />
              <span>
                {CARDS[c].name}
                <small>旅　{CARDS[c].text}</small>
                <small>戦闘　{BOOSTS[c].text}</small>
              </span>
              <ChevronRight />
            </button>
          ))}
        </>
      )}
    </Panel>
  );
}
export function Players({ s, close }: { s: GameState; close: () => void }) {
  const [who, set] = useState(s.turn);
  const p = s.players[who],
    f = fighterOf(p),
    mine = ownedProperties(s, p.id);
  return (
    <Panel title="総資産ランキング" close={close}>
      {ranking(s).map((q) => (
        <button className="item" aria-pressed={who === q.id} key={q.id} onClick={() => set(q.id)}>
          <Sprite name={q.job} size={42} />
          <span>
            {displayName(q)} {s.jinx === q.id ? '（厄）' : ''}
            <small>
              {label(q.pos)}駅　{q.skip ? '休み ' + q.skip + '回' : 'HP ' + q.hp + '/' + q.maxHp}　手札{' '}
              {q.cards.length}枚
            </small>
          </span>
          <b>{yen(totalAssets(s, q.id))}</b>
        </button>
      ))}
      <h3>
        {JOBS[p.job].name}　Lv.{p.level}　経験値 {p.exp}/{expToNext(p.level)}
      </h3>
      <Bar value={p.exp} max={expToNext(p.level)} exp />
      <small>{JOBS[p.job].desc}</small>
      <p>
        攻撃 {f.atk}　防御 {f.def}　速さ {f.spd}
      </p>
      <p>
        現金 {yen(p.money)}　物件 {mine.length}件
      </p>
      {Array.from(new Set(mine.map((id) => PROPERTY_INDEX[id].stationId))).map((id) => (
        <div key={id}>
          <div className="spread">
            {label(id)}駅　
            {stationIncome(s, p.id, id) === 0 ? '占拠中' : '年' + yen(stationIncome(s, p.id, id))}
          </div>
          <small>
            {mine
              .filter((k) => PROPERTY_INDEX[k].stationId === id)
              .map((k) => PROPERTY_INDEX[k].def.name)
              .join('・')}
          </small>
        </div>
      ))}
      <small>
        <Flag size={14} /> 到着 {p.goals}回　戦闘 {p.wins}勝
      </small>
    </Panel>
  );
}
