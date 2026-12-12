import { useState, useEffect, useCallback, useRef } from 'react';
import { Music, BookOpen, Settings, LogOut, Users, ScrollText, Menu, Play } from 'lucide-react';
import './App.css';
import Board from './components/Board';
import Title from './components/Title';
import Clash from './components/Clash';
import Battle from './components/Battle';
import { Events } from './components/Events';
import { Players, Cards, Hud, RouteList, Screen, StationInfo } from './components/Ui';
import { Panel } from './components/Common';
import { Sprite } from './components/Sprite';
import { chooseAction } from './game/cpu';
import { actorId, createGame, reduce, yearOf, monthOf } from './game/reducer';
import { stationById } from './game/board';
import { Action, GameState } from './game/types';
import { unlock, chime, music, tracks, Track } from './sound';

const saveKey = 'rail-stars-v1';
const defaults = { sound: true, bgm: 55, fast: false, motion: true };
function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback;
  } catch {
    return fallback;
  }
}
function load() {
  const g = read<GameState | null>(saveKey, null);
  if (!g) return null;
  try {
    if (
      !g.players[actorId(g)] ||
      !g.players.every((p) => p.job && p.cards && stationById(p.pos)) ||
      !stationById(g.destination)
    )
      return null;
    return g;
  } catch {
    return null;
  }
}
const guide = [
  [
    '総資産で日本一！',
    '全員が動くと1か月。毎年3月の決算で物件の利益が入るよ。最後に現金と物件価格の合計がいちばん多い人の勝ち！',
  ],
  [
    '駅を選んで進もう',
    'サイコロを振ったら「行き先を選ぶ」でぴったり止まれる駅を一覧に。光る隣の駅を押して1マスずつ進んでもOK。マップは指で動かせるよ。',
  ],
  [
    '赤い旗を目指せ',
    'ぴったり着くと賞金！ いちばん遠い人には手札やお金を奪う「やくびょん」が憑くよ。誰かと同じ駅を通るとなすりつけられる。',
  ],
  [
    '駅の見分け方',
    '青は収入で夏は2倍。赤は出費で冬は2倍。黄色はカード、緑の店では全回復と装備の強化。物件駅は3件独占で収益2倍、ライバルから通行料も取れるよ。赤字だと安い物件から半値で売却。',
  ],
  [
    '手札は旅と戦闘で共通',
    '全員3枚で出発。2か月目から手番の初めに1枚補充し、HPも2回復。手札は最大6枚。出発前に1枚使えて、戦闘では毎ラウンド技に1枚重ねられるよ。妨害は手札2枚か「星の結界」1枚で防げる。',
  ],
  [
    '決闘で追い抜こう',
    '同じ駅に止まるか「果たし状」で決闘。勝てば相手の物件やお金を奪えるよ。負けると次の手番は休み。魔物に勝つと賞金と経験値。ドラゴンが占拠した駅は倒すまで収益ゼロ！',
  ],
  [
    '技の読み合い',
    '攻め合うときは速い方が先手。攻撃はカウンターに強く、防御は攻撃を軽減して反撃。気力を使う必殺は防御を貫き、カウンターは必殺をはね返すよ。気力は防御で2、攻撃とカウンターで1回復。10戦で決着がつかなければ残りHPの割合で判定。同率なら守る側の勝ち。',
  ],
  [
    '魔物の暴走を止めよう',
    '魔物も必殺に気力を2使うよ。気力が3になると暴走して攻撃＋3、ドラゴンは＋5！ その手に気力を奪うカードを重ねれば、暴走を止められるよ。気力を0にすると次は必ず防御。',
  ],
  [
    '続きはいつでも',
    '手番や戦闘の途中でも、このブラウザに自動保存。人どうしなら端末を交代で使おう。オフラインで遊ぶには最初に通信できる場所で読み込んでね。',
  ],
];

function trackFor(s: GameState | null): Track {
  if (!s) return 'title';
  if (s.phase === 'gameOver') return 'victory';
  if (s.phase === 'settlement') return 'results';
  if (s.phase === 'battle' && s.battle) return s.battle.kind;
  if (s.phase === 'shop' || s.phase === 'buy') return 'shop';
  if (s.phase === 'reaction' || s.phase === 'duelOffer') return 'pvp';
  return 'map';
}
export default function App() {
  const [saved, save] = useState(load);
  const [game, change] = useState<GameState | null>(null);
  const [menu, open] = useState<Screen>();
  const [station, inspect] = useState('tokyo');
  const [overview, zoomOut] = useState(false);
  const [queue, enqueue] = useState<string[]>([]);
  const [options, set] = useState(() => read('rail-options', defaults));
  const [failed, warn] = useState(false);
  const [listening, preview] = useState<Track>();
  const [ready, activate] = useState(false);
  const prefs = useRef(options);
  const [beforeRound, replay] = useState<GameState>();
  const finishRound = useCallback(() => replay(undefined), []);
  const [pass, handoff] = useState(false);
  const close = () => {
    open(undefined);
    preview(undefined);
  };
  const quit = () => {
    finishRound();
    save(game);
    change(null);
    enqueue([]);
    handoff(false);
    zoomOut(false);
    close();
  };
  const toggle = () => {
    set({ ...options, sound: !options.sound });
  };
  const track = listening || trackFor(game);
  useEffect(() => {
    prefs.current = options;
    try {
      localStorage.setItem('rail-options', JSON.stringify(options));
    } catch {}
  }, [options]);
  useEffect(() => {
    const begin = () => {
      unlock();
      activate(true);
    };
    const tap = (e: MouseEvent) => {
      if (prefs.current.sound && (e.target as Element)?.closest('button')) chime([760, 1050], 0.04);
    };
    window.addEventListener('pointerdown', begin);
    window.addEventListener('keydown', begin);
    window.addEventListener('click', tap);
    return () => {
      window.removeEventListener('pointerdown', begin);
      window.removeEventListener('keydown', begin);
      window.removeEventListener('click', tap);
    };
  }, []);
  useEffect(() => {
    if (ready && options.sound && options.bgm) return music(track, options.bgm);
  }, [ready, track, options.sound, options.bgm]);
  useEffect(() => {
    if (!game) return;
    try {
      localStorage.setItem(saveKey, JSON.stringify(game));
      warn(false);
    } catch {
      warn(true);
    }
    if (!prefs.current.sound) return;
    if (game.phase === 'moving')
      chime(game.path.length === 1 ? [392, 523, 660, 784] : [220, 330], 0.055, 'triangle', 0.11);
    if (game.phase === 'reaction') chime([554, 330, 554], 0.12, 'triangle');
    if (game.popup)
      chime(['loss', 'jinx'].includes(game.popup.icon) ? [392, 330, 262] : [523, 659, 784, 1047], 0.09);
  }, [game]);
  const actor = game?.players[actorId(game)];
  const human = game?.players.some((p) => p.kind === 'human');
  const locked =
    actor?.kind === 'cpu' && game?.phase !== 'gameOver' && !(game?.phase === 'settlement' && human);
  const travel = queue.length > 0;
  const dispatch = useCallback(
    (a: Action) => {
      if (!game) return;
      const next = reduce(game, a);
      if (next === game) return;
      if (a.type === 'battleMove' && next.battle?.exchange && game.battle?.round !== next.battle.round) {
        if (prefs.current.motion && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
          replay(game);
        } else if (prefs.current.sound) chime([170, 104, 66], 0.06, 'sawtooth', 0.046);
      }
      const id = actorId(next);
      if (
        game.players.filter((p) => p.kind === 'human').length > 1 &&
        id !== actorId(game) &&
        next.players[id].kind === 'human' &&
        (next.phase === 'turnStart' ||
          next.phase === 'reaction' ||
          next.phase === 'battle' ||
          next.phase === 'battleSpoils')
      )
        handoff(true);
      if (next.phase !== 'moving') enqueue([]);
      change(next);
    },
    [game],
  );
  useEffect(() => {
    if (beforeRound && !options.motion) {
      finishRound();
      return;
    }
    if (!game || beforeRound || menu || pass || overview || (!locked && !travel)) return;
    const delay =
      travel || game.phase === 'moving'
        ? 210
        : game.phase === 'event' || game.battle?.winner
          ? 1700
          : game.phase === 'battle'
            ? 760
            : 600;
    const t = window.setTimeout(
      () => {
        if (travel) {
          enqueue(queue.slice(1));
          dispatch({ type: 'step', to: queue[0] });
        } else dispatch(chooseAction(game));
      },
      options.fast ? Math.max(45, delay / 5) : delay,
    );
    return () => clearTimeout(t);
  }, [
    game,
    beforeRound,
    menu,
    overview,
    pass,
    locked,
    options.fast,
    options.motion,
    finishRound,
    dispatch,
    queue,
    travel,
  ]);

  const run = (path: string[]) => {
    enqueue(path);
    close();
    zoomOut(false);
  };
  const s = game,
    props = s && { s, locked, dispatch };
  const fast = options.fast,
    boost = () => set({ ...options, fast: !fast });
  const settings = (
    <Panel title="設定" close={close}>
      <button onClick={toggle}>サウンド　{options.sound ? 'オン' : 'オフ'}</button>
      <label>
        BGM音量　{options.bgm}%
        <input type="range" value={options.bgm} onChange={(e) => set({ ...options, bgm: +e.target.value })} />
      </label>
      <button onClick={() => open('music')}>
        <Music />
        音楽室
      </button>
      <button onClick={boost}>進行速度　{fast ? '早送り' : 'ふつう'}</button>
      <button onClick={() => set({ ...options, motion: !options.motion })}>
        アニメーション　{options.motion ? 'オン' : 'オフ'}
      </button>
    </Panel>
  );
  return (
    <div className={'app' + (!options.motion ? ' still' : '') + (fast ? ' fast' : '')}>
      {!s || !props ? (
        <Title
          {...{ saved, open, toggle, sound: options.sound }}
          start={(o) => change(createGame(o))}
          resume={() => change(saved)}
        />
      ) : (
        <>
          {beforeRound ? (
            <Clash
              before={beforeRound}
              battle={s.battle!}
              fast={fast}
              sound={options.sound}
              paused={!!menu}
              finish={finishRound}
            />
          ) : s.phase === 'battle' ? (
            <Battle key={s.battle!.round + '-' + actorId(s)} {...props} />
          ) : (
            <>
              <Board
                s={s}
                overview={overview}
                onReset={() => zoomOut(false)}
                canStep={!locked && !travel && !overview}
                onStep={(to) => dispatch({ type: 'step', to })}
                onInspect={(id) => {
                  inspect(id);
                  open('station');
                }}
              />
              {['turnStart', 'moving'].includes(s.phase) && (
                <Hud
                  {...props}
                  {...{
                    overview,
                    toggle: () => zoomOut(!overview),
                    open,
                    travel,
                    run,
                    stop: () => enqueue([]),
                    fast,
                    boost,
                  }}
                />
              )}
              <Events {...props} quit={quit} />
            </>
          )}
          {!['turnStart', 'moving', 'gameOver'].includes(s.phase) && (
            <button className="circle pause" aria-label="メニュー" onClick={() => open('menu')}>
              <Menu />
            </button>
          )}
          {menu === 'players' && <Players s={s} close={close} />}
          {menu === 'station' && (
            <Panel title={stationById(station).name + '駅'} close={close}>
              <StationInfo s={s} id={station} />
            </Panel>
          )}
          {menu === 'routes' && <RouteList {...{ s, run, close }} />}
          {menu === 'cards' && <Cards {...props} close={close} />}
          {menu === 'menu' && (
            <Panel title="メニュー" extra="pause-menu" close={close}>
              <small>
                {yearOf(s)}年目 {monthOf(s)}月 ／ 全{s.years}年　
                {failed ? '保存できなかったよ' : '自動保存済み'}
              </small>
              <button onClick={() => open('players')}>
                <Users />
                みんなの成績
              </button>
              <button onClick={() => open('log')}>
                <ScrollText />
                旅の記録
              </button>
              <button onClick={() => open('help')}>
                <BookOpen />
                遊び方
              </button>
              <button onClick={() => open('settings')}>
                <Settings />
                設定
              </button>
              <button onClick={() => open('quit')}>
                <LogOut />
                タイトルへ
              </button>
              <button className="gold" onClick={close}>
                <Play />
                ゲームに戻る
              </button>
            </Panel>
          )}
          {menu === 'log' && (
            <Panel title="旅の記録" close={close}>
              {s.log
                .slice()
                .reverse()
                .map((line, i) => (
                  <p className="line" key={i}>
                    {line}
                  </p>
                ))}
            </Panel>
          )}
          {menu === 'quit' && (
            <Panel title="旅の中断" close={close}>
              <p>タイトルに戻る？　つづきから再開できるよ。</p>
              <button onClick={quit}>タイトルに戻る</button>
              <button className="gold" onClick={close}>
                旅を続ける
              </button>
            </Panel>
          )}
          {pass && !beforeRound && actor && (
            <Panel title="交代の時間" extra="pass">
              <Sprite name={actor.job} size={107} />
              <p>{actor.name}に端末を渡してね</p>
              <button className="gold" onClick={() => handoff(false)}>
                {actor.name}の番を始める
              </button>
            </Panel>
          )}
          {failed && <small className="warning">保存できなかったよ。端末の空き容量を確認してね。</small>}
        </>
      )}
      {menu === 'settings' && settings}
      {menu === 'music' && (
        <Panel title="音楽室" close={close}>
          <small>曲を選んで試聴。閉じるとゲームの音楽に戻るよ。</small>
          {(Object.keys(tracks) as Track[]).map((t) => (
            <button
              key={t}
              aria-pressed={t === track && !!options.sound && !!options.bgm}
              onClick={() => {
                set({ ...options, sound: true, bgm: options.bgm || 55 });
                preview(t);
              }}
            >
              {track === t ? <Music /> : <Play />}
              {tracks[t]}
            </button>
          ))}
        </Panel>
      )}
      {menu === 'help' && (
        <Panel title="遊び方" close={close}>
          {guide.map(([title, body]) => (
            <section className="tips" key={title}>
              <h3>{title}</h3>
              <p>{body}</p>
            </section>
          ))}
          <button className="gold" onClick={close}>
            閉じる
          </button>
        </Panel>
      )}
    </div>
  );
}
