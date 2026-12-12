import { useState } from 'react';
import { Play, History, BookOpen, ChevronRight, Settings, Volume2, VolumeX, TrainFront } from 'lucide-react';
import { GameOptions, GameState, Job, SeatKind } from '../game/types';
import { monthOf, yearOf, PLAYER_COLORS } from '../game/reducer';
import { jobs, JOBS } from '../game/tactics';
import { art, Sprite } from './Sprite';
import { Panel } from './Common';

type Seat = { name: string; job: Job; kind: SeatKind | 'none' };
const defaults: Seat[] = jobs.map((job, i) => ({
  name: ['あかね', 'あおば', 'きいろ', 'みどり'][i],
  kind: i === 0 ? 'human' : i === 3 ? 'none' : 'cpu',
  job,
}));

export default function Title({
  saved,
  start,
  resume,
  open,
  sound,
  toggle,
}: {
  saved: GameState | null;
  start: (o: GameOptions) => void;
  resume: () => void;
  open: (panel: 'help' | 'settings') => void;
  sound: boolean;
  toggle: () => void;
}) {
  const [page, setPage] = useState<'home' | 'setup' | 'confirm' | 'empty'>('home');
  const [seats, setSeats] = useState(defaults);
  const [years, setYears] = useState(3);
  const [selected, select] = useState(0);
  const active = seats.filter((p) => p.kind !== 'none');
  const launch = () =>
    start({
      seats: active.map((p, i) => ({
        name: p.name.trim() || i + 1 + 'ばん',
        kind: p.kind as SeatKind,
        job: p.job,
      })),
      years,
      seed: (Date.now() ^ (Math.random() * 2 ** 32)) | 0,
    });
  const patch = (i: number, fields: Partial<Seat>) => {
    select(i);
    setSeats(seats.map((p, j) => (j === i ? { ...p, ...fields } : p)));
  };
  const home = () => setPage('home');
  const j = JOBS[seats[selected].job];
  return (
    <main className="title">
      <picture>
        <source media="(max-aspect-ratio: 1/1)" srcSet={art('portrait')} />
        <img className="cover" src={art('cover')} alt="" />
      </picture>
      <div className="petals" aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 31) % 97) + '%',
              animationDelay: -i * 1.73 + 's',
              animationDuration: 9 + (i % 5) * 2 + 's',
            }}
          />
        ))}
      </div>
      {page === 'home' && (
        <>
          <h1>
            <img src={art('logo')} alt="れっしゃ大乱闘 友情だっせん号" />
          </h1>
          <nav className="start">
            <button className="gold" onClick={() => setPage('setup')}>
              <Play fill="currentColor" />
              はじめから
              <ChevronRight />
            </button>
            <button onClick={() => (saved ? resume() : setPage('empty'))}>
              <History />
              つづきから
              <ChevronRight />
            </button>
            <button onClick={() => open('help')}>
              <BookOpen />
              遊び方
              <ChevronRight />
            </button>
          </nav>
          <div className="corner">
            <button aria-label={sound ? '音を消す' : '音を出す'} className="circle" onClick={toggle}>
              {sound ? <Volume2 /> : <VolumeX />}
            </button>
            <button className="circle" aria-label="設定" onClick={() => open('settings')}>
              <Settings />
            </button>
          </div>
        </>
      )}
      {page === 'empty' && (
        <Panel title="つづきから" close={home}>
          <p>まだ旅の記録がないよ。出発すると、この端末に自動で保存されるよ。</p>
          <button className="gold" onClick={() => setPage('setup')}>
            はじめから
          </button>
        </Panel>
      )}
      {page === 'confirm' && saved && (
        <Panel title="新しい旅" close={() => setPage('setup')}>
          <p>
            {saved.phase === 'gameOver'
              ? '前回の結果'
              : yearOf(saved) + '年目 ' + monthOf(saved) + '月の記録'}
            を上書きして出発する？
          </p>
          <button className="gold" onClick={launch}>
            上書きして出発
          </button>
          <button onClick={() => setPage('setup')}>戻る</button>
        </Panel>
      )}
      {page === 'setup' && (
        <Panel title="出発準備" extra="setup" close={home}>
          <p>いっしょに日本をめぐる仲間と、職業を選ぼう！</p>
          <div className="seat heading">
            <span>列車</span>
            <span>なまえ</span>
            <span>操作</span>
            <span>職業</span>
          </div>
          {seats.map((p, i) => (
            <div key={i} className={'seat ' + (p.kind === 'none' ? 'off' : '')} onFocus={() => select(i)}>
              <button
                onClick={() => select(i)}
                aria-label={i + 1 + '人目の能力'}
                style={{ borderColor: PLAYER_COLORS[i] }}
              >
                <Sprite name={p.job} />
              </button>
              <input
                aria-label={i + 1 + '人目の名前'}
                maxLength={6}
                disabled={p.kind === 'none'}
                value={p.name}
                onChange={(e) => patch(i, { name: e.target.value })}
              />
              <select
                aria-label={i + 1 + '人目の操作'}
                value={p.kind}
                onChange={(e) => patch(i, { kind: e.target.value as Seat['kind'] })}
              >
                <option value="human">ひと</option>
                <option value="cpu">CPU</option>
                <option value="none">なし</option>
              </select>
              <select
                disabled={p.kind === 'none'}
                aria-label={i + 1 + '人目の職業'}
                value={p.job}
                onChange={(e) => patch(i, { job: e.target.value as Job })}
              >
                {jobs.map((key) => (
                  <option key={key} value={key}>
                    {JOBS[key].name}
                  </option>
                ))}
              </select>
            </div>
          ))}
          <div className="trait">
            <b>
              {j.name}「{j.skill}」
            </b>{' '}
            {j.desc}
            <small>
              HP {j.hp}　攻撃 {j.atk}　防御 {j.def}　速さ {j.spd}
            </small>
          </div>
          <div className="row years">
            <b>ゲームの長さ</b>
            {[1, 3, 5, 10].map((y) => (
              <button key={y} aria-pressed={y === years} onClick={() => setYears(y)}>
                {y}年
              </button>
            ))}
          </div>
          <button
            className="gold large"
            disabled={active.length < 2}
            onClick={() => (saved ? setPage('confirm') : launch())}
          >
            <TrainFront />
            {active.length < 2 ? '2人以上選んでね' : '出発進行！'}
          </button>
        </Panel>
      )}
    </main>
  );
}
