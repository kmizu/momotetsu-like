import React, { useState } from 'react';
import { MOVE_NAME, expToNext } from '../game/battle';
import { PROPERTY_INDEX, distance, stationById } from '../game/board';
import { CARDS, HAND_MAX, SHOP_ITEMS } from '../game/cards';
import {
  PLAYER_COLORS, actorId, availableSpoils, currentPlayer, displayName, fighterOf, itemPrice, monthOf,
  ownedProperties, ranking, totalAssets, yearOf,
} from '../game/reducer';
import { Action, Fighter, GameOptions, GameState, Move, Player, PopupIcon, SeatKind, SpoilsChoice } from '../game/types';
import { Die, Sprite } from './Sprite';

const yen = (n: number) => `${n.toLocaleString()}万円`;
type Dispatch = (a: Action) => void;

// ---------- タイトル ----------
type SeatChoice = SeatKind | 'none';
const DEFAULT_SEATS: { name: string; kind: SeatChoice }[] = [
  { name: 'あかね', kind: 'human' },
  { name: 'あおば', kind: 'cpu' },
  { name: 'きいろ', kind: 'cpu' },
  { name: 'みどり', kind: 'none' },
];

export const Title: React.FC<{ onStart: (o: GameOptions) => void }> = ({ onStart }) => {
  const [seats, setSeats] = useState(DEFAULT_SEATS);
  const [years, setYears] = useState(3);
  const active = seats.filter(s => s.kind !== 'none');
  const set = (i: number, patch: Partial<{ name: string; kind: SeatChoice }>) =>
    setSeats(prev => prev.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  return (
    <div className="title-screen">
      <div className="title-card">
        <div className="title-trains">
          {PLAYER_COLORS.map((c, i) => <Sprite key={c} name="train" color={c} dot={5} className={`chug chug-${i}`} />)}
        </div>
        <h1>れっしゃ大乱闘</h1>
        <p className="subtitle">〜 友情だっせん号 〜</p>
        <div className="seats">
          {seats.map((seat, i) => (
            <div className="seat" key={i} style={{ borderColor: PLAYER_COLORS[i] }}>
              <Sprite name="train" color={seat.kind === 'none' ? '#999' : PLAYER_COLORS[i]} dot={3} />
              <input
                aria-label={`${i + 1}人目の名前`} value={seat.name} maxLength={6} disabled={seat.kind === 'none'}
                onChange={e => set(i, { name: e.target.value })}
              />
              <div className="seg">
                {(['human', 'cpu', 'none'] as SeatChoice[]).map(k => (
                  <button key={k} className={seat.kind === k ? 'on' : ''} onClick={() => set(i, { kind: k })}>
                    {k === 'human' ? 'ひと' : k === 'cpu' ? 'CPU' : 'なし'}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="years">
          <span>あそぶ年数</span>
          <div className="seg">
            {[1, 3, 5, 10].map(y => (
              <button key={y} className={years === y ? 'on' : ''} onClick={() => setYears(y)}>{y}年</button>
            ))}
          </div>
        </div>
        <button
          className="big" disabled={active.length < 2}
          onClick={() => onStart({
            seats: active.map((s, i) => ({ name: s.name.trim() || `${i + 1}ばん`, kind: s.kind as SeatKind })),
            years, seed: (Date.now() ^ (Math.random() * 1e9)) | 0,
          })}
        >
          しゅっぱつ進行！
        </button>
        {active.length < 2 && <p className="hint">2人以上えらんでね</p>}
      </div>
    </div>
  );
};

// ---------- HUD ----------
const Bar: React.FC<{ value: number; max: number; className?: string }> = ({ value, max, className = '' }) => (
  <div className={`bar ${className}`}><div style={{ width: `${Math.max(0, Math.min(100, (value / max) * 100))}%` }} /></div>
);

const PlayerCard: React.FC<{ s: GameState; p: Player }> = ({ s, p }) => (
  <div className={`pcard ${actorId(s) === p.id ? 'active' : ''}`} style={{ borderColor: p.color }}>
    <div className="pcard-head">
      <Sprite name="train" color={p.color} dot={2} />
      <b>{displayName(p)}</b>
      {p.kind === 'cpu' && <span className="tag">CPU</span>}
      {s.jinx === p.id && <Sprite name="jinx" dot={2} className="wobble-html" />}
    </div>
    <div className={`money ${p.money < 0 ? 'neg' : ''}`}>{yen(p.money)}</div>
    <div className="sub">総資産 {yen(totalAssets(s, p.id))}・物件 {ownedProperties(s, p.id).length}・札 {p.cards.length}</div>
    <div className="stats">
      <span>Lv{p.level}</span>
      <Bar value={p.hp} max={p.maxHp} className="hp" />
      <span>{p.hp}/{p.maxHp}</span>
    </div>
    <Bar value={p.exp} max={expToNext(p.level)} className="exp" />
    {p.skip > 0 && <div className="skip">あと{p.skip}回休み</div>}
  </div>
);

export const Hud: React.FC<{ s: GameState; locked: boolean; dispatch: Dispatch }> = ({ s, locked, dispatch }) => {
  const [cardIdx, setCardIdx] = useState<number | null>(null);
  const p = currentPlayer(s);
  const dest = stationById(s.destination);
  const choosing = s.phase === 'turnStart' && !locked;
  const picked = choosing && cardIdx !== null && cardIdx < p.cards.length ? cardIdx : null;

  const play = (i: number, targetId?: number) => {
    dispatch({ type: 'useCard', index: i, targetId });
    setCardIdx(null);
  };

  return (
    <>
      <div className="topbar">
        <span className="date">{yearOf(s)}年目 {monthOf(s)}月</span>
        <span className="of">（全{s.years}年）</span>
        <span className="dest"><Sprite name="flag" dot={2} /> 目的地 <b>{dest.name}</b> まで あと{distance(p.pos, dest.id)}駅</span>
      </div>

      <div className="players">{s.players.map(pl => <PlayerCard key={pl.id} s={s} p={pl} />)}</div>

      <div className="log">{s.log.slice(-5).map((l, i) => <div key={`${s.log.length}-${i}`}>{l}</div>)}</div>

      <div className="action" style={{ borderColor: p.color }}>
        <div className="turn-name" style={{ color: p.color }}>{displayName(p)} の番{p.kind === 'cpu' ? '（CPU）' : ''}</div>
        {s.phase === 'turnStart' && (
          <>
            {picked === null ? (
              <>
                <button className="big" disabled={locked} onClick={() => dispatch({ type: 'roll' })}>
                  サイコロをふる{s.diceCount > 1 ? ` ×${s.diceCount}` : ''}
                </button>
                <div className="hand">
                  {p.cards.length === 0 && <span className="hint">カードなし</span>}
                  {p.cards.map((id, i) => (
                    <button
                      key={i} className={`card ${CARDS[id].kind}`} title={CARDS[id].text}
                      disabled={locked || s.cardUsed}
                      onClick={() => (CARDS[id].needsTarget ? setCardIdx(i) : play(i))}
                    >
                      {CARDS[id].name}
                    </button>
                  ))}
                </div>
                {p.cards.length > 0 && <div className="hint">{s.cardUsed ? 'カードは1ターンに1枚まで' : `手札 ${p.cards.length}/${HAND_MAX}`}</div>}
              </>
            ) : (
              <div className="target">
                <div><b>{CARDS[p.cards[picked]].name}</b>：{CARDS[p.cards[picked]].text}</div>
                <div className="hint">だれに使う？</div>
                {s.players.filter(o => o.id !== p.id).map(o => (
                  <button key={o.id} style={{ borderColor: o.color }} onClick={() => play(picked, o.id)}>{displayName(o)}</button>
                ))}
                <button className="ghost" onClick={() => setCardIdx(null)}>やめる</button>
              </div>
            )}
          </>
        )}
        {s.phase !== 'turnStart' && s.dice.length > 0 && (
          <div className="dice" key={s.dice.join('-') + s.month + s.turn}>
            {s.dice.map((d, i) => <Die key={i} value={d} rolling />)}
          </div>
        )}
        {s.phase === 'moving' && (
          <div className="steps">のこり <b>{s.stepsLeft}</b> マス<div className="hint">{locked ? 'CPUが移動中…' : '光っている駅をクリック'}</div></div>
        )}
      </div>
    </>
  );
};

// ---------- ダイアログ ----------
const ICON_GLYPH: Record<PopupIcon, string> = { coin: '¥', loss: '－', card: 'カ', flag: '', jinx: '', level: '★', skull: '勝', info: '！' };

const Icon: React.FC<{ icon: PopupIcon }> = ({ icon }) => {
  if (icon === 'jinx') return <Sprite name="jinx" dot={6} className="wobble-html" />;
  if (icon === 'flag') return <Sprite name="flag" dot={7} />;
  return <div className={`glyph ${icon}`}>{ICON_GLYPH[icon]}</div>;
};

const FighterView: React.FC<{ f: Fighter; sprite: React.ReactNode; hit: boolean }> = ({ f, sprite, hit }) => (
  <div className="fighter">
    <div className={`fighter-sprite ${hit ? 'hit' : ''}`}>{sprite}</div>
    <b>{f.name}</b> <span className="tag">Lv{f.level}</span>
    <Bar value={f.hp} max={f.maxHp} className="hp" />
    <div className="sub">HP {f.hp}/{f.maxHp}・攻 {f.atk}・防 {f.def}・速 {f.spd}</div>
  </div>
);

const MOVE_HINT: Record<Move, string> = {
  attack: 'カウンターに強い', defend: 'こうげきを受け流す', special: 'ぼうぎょを貫く大技', counter: 'ひっさつを跳ね返す',
};
const SPOILS: Record<SpoilsChoice, string> = {
  money: 'お金を3割うばう', property: 'いちばん高い物件をうばう', card: 'カードを1枚うばう', nickname: 'へんなあだ名をつける',
};

export const Dialogs: React.FC<{ s: GameState; locked: boolean; dispatch: Dispatch; onQuit: () => void }> = ({ s, locked, dispatch, onQuit }) => {
  const p = currentPlayer(s);
  const actor = s.players[actorId(s)];
  const wait = locked ? <div className="hint">{actor.name}（CPU）が考え中…</div> : null;

  if (s.phase === 'event' && s.popup) {
    return (
      <div className="modal"><div className={`dialog popup ${s.popup.icon}`}>
        <Icon icon={s.popup.icon} />
        <h2>{s.popup.title}</h2>
        {s.popup.lines.map((l, i) => <p key={i}>{l}</p>)}
        <button className="big" onClick={() => dispatch({ type: 'ack' })}>OK</button>
      </div></div>
    );
  }

  if (s.phase === 'duelOffer') {
    return (
      <div className="modal"><div className="dialog">
        <h2>はちあわせ！</h2>
        <p>同じ駅に先客がいる。決闘を申し込む？</p>
        {s.duelTargets.map(id => (
          <button key={id} className="big danger" disabled={locked} onClick={() => dispatch({ type: 'duel', targetId: id })}>
            {displayName(s.players[id])} に決闘だ！（Lv{s.players[id].level}・HP{s.players[id].hp}）
          </button>
        ))}
        <button className="ghost" disabled={locked} onClick={() => dispatch({ type: 'skipDuel' })}>見のがしてやる</button>
        {wait}
      </div></div>
    );
  }

  if (s.phase === 'buy') {
    const st = stationById(p.pos);
    return (
      <div className="modal"><div className="dialog wide">
        <h2>{st.name}駅の物件</h2>
        <p className="sub">所持金 {yen(p.money)}・ぜんぶ買うと収益2倍</p>
        <table>
          <tbody>
            {st.properties.map(d => {
              const owner = s.owners[d.id];
              return (
                <tr key={d.id}>
                  <td>{d.name}</td><td className="num">{yen(d.price)}</td><td className="num">{d.rate}%</td>
                  <td>
                    {owner !== undefined
                      ? <span style={{ color: s.players[owner].color }}>{s.players[owner].name}</span>
                      : <button disabled={locked || p.money < d.price} onClick={() => dispatch({ type: 'buy', propertyId: d.id })}>買う</button>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <button className="ghost" disabled={locked} onClick={() => dispatch({ type: 'skipBuy' })}>おわる</button>
        {wait}
      </div></div>
    );
  }

  if (s.phase === 'shop') {
    return (
      <div className="modal"><div className="dialog wide">
        <h2>駅前のお店</h2>
        <p className="sub">ひと休みしてHPが全回復した。所持金 {yen(p.money)}</p>
        <table>
          <tbody>
            {SHOP_ITEMS.map(item => {
              const price = itemPrice(p, item);
              const full = !!item.card && p.cards.length >= HAND_MAX;
              return (
                <tr key={item.id}>
                  <td>{item.name}</td><td className="sub">{item.text}</td><td className="num">{yen(price)}</td>
                  <td><button disabled={locked || p.money < price || full} onClick={() => dispatch({ type: 'shopBuy', itemId: item.id })}>買う</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <button className="ghost" disabled={locked} onClick={() => dispatch({ type: 'leaveShop' })}>店を出る</button>
        {wait}
      </div></div>
    );
  }

  if (s.phase === 'battle' && s.battle) {
    const b = s.battle;
    const a = s.players[b.attacker];
    const d = b.defender !== null ? s.players[b.defender] : null;
    const fb: Fighter = d ? fighterOf(d) : b.monster!;
    const hidden = b.kind === 'pvp' && b.moveA !== null && !b.winner;
    return (
      <div className="modal"><div className={`dialog battle ${b.kind}`}>
        <h2>{b.kind === 'pvp' ? '決闘！' : b.kind === 'boss' ? '駅を占拠する魔物！' : '魔物があらわれた！'}</h2>
        <div className="arena" key={b.round}>
          <FighterView f={fighterOf(a)} hit={!!b.last} sprite={<Sprite name="train" color={a.color} dot={7} />} />
          <div className="vs">VS</div>
          <FighterView
            f={fb} hit={!!b.last}
            sprite={d ? <Sprite name="train" color={d.color} dot={7} flip /> : <Sprite name={b.monster!.sprite} dot={b.monster!.boss ? 7 : 8} />}
          />
        </div>
        {b.last && <div className="last">{MOVE_NAME[b.last.a]} <span>×</span> {MOVE_NAME[b.last.b]}</div>}
        <div className="battle-log">{b.log.slice(-4).map((l, i) => <div key={i}>{l}</div>)}</div>
        {b.winner ? (
          <button className="big" onClick={() => dispatch({ type: 'ack' })}>つぎへ</button>
        ) : (
          <>
            <div className="turn-name" style={{ color: actor.color }}>
              {actor.name} の手は？{hidden && actor.kind === 'human' ? '（相手は画面を見ないで！）' : ''}
            </div>
            <div className="moves">
              {(Object.keys(MOVE_NAME) as Move[]).map(m => (
                <button key={m} className={`move ${m}`} disabled={locked} onClick={() => dispatch({ type: 'battleMove', move: m })}>
                  <b>{MOVE_NAME[m]}</b><small>{MOVE_HINT[m]}</small>
                </button>
              ))}
            </div>
            {wait}
          </>
        )}
      </div></div>
    );
  }

  if (s.phase === 'battleSpoils' && s.spoils) {
    const w = s.players[s.spoils.winner], l = s.players[s.spoils.loser];
    const ok = availableSpoils(s);
    return (
      <div className="modal"><div className="dialog">
        <h2>{w.name} の勝ち！</h2>
        <p>{displayName(l)} から何をいただく？</p>
        {(Object.keys(SPOILS) as SpoilsChoice[]).map(c => (
          <button key={c} className="big danger" disabled={locked || !ok.includes(c)} onClick={() => dispatch({ type: 'spoils', choice: c })}>
            {SPOILS[c]}
          </button>
        ))}
        {wait}
      </div></div>
    );
  }

  if (s.phase === 'settlement' && s.settlement) {
    return (
      <div className="modal"><div className="dialog wide">
        <h2>{yearOf(s) - 1}年目の決算</h2>
        <table>
          <thead><tr><th /><th>物件収益</th><th>所持金</th><th>総資産</th></tr></thead>
          <tbody>
            {[...s.settlement].sort((x, y) => y.assets - x.assets).map((r, i) => (
              <tr key={r.playerId}>
                <td style={{ color: s.players[r.playerId].color }}>{i + 1}位 {displayName(s.players[r.playerId])}</td>
                <td className="num">+{yen(r.income)}</td><td className="num">{yen(r.money)}</td><td className="num">{yen(r.assets)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <button className="big" onClick={() => dispatch({ type: 'ack' })}>つぎの年へ</button>
      </div></div>
    );
  }

  if (s.phase === 'gameOver') {
    const rank = ranking(s);
    return (
      <div className="modal"><div className="dialog wide">
        <h2>しゅうてん！ 結果発表</h2>
        <div className="winner"><Sprite name="train" color={rank[0].color} dot={8} className="chug" /><b>{displayName(rank[0])} の優勝！</b></div>
        <table>
          <tbody>
            {rank.map((pl, i) => (
              <tr key={pl.id}>
                <td style={{ color: pl.color }}>{i + 1}位 {displayName(pl)}</td>
                <td className="num">{yen(totalAssets(s, pl.id))}</td>
                <td className="sub">Lv{pl.level}・物件{ownedProperties(s, pl.id).length}件
                  {ownedProperties(s, pl.id).length > 0 && `（${PROPERTY_INDEX[ownedProperties(s, pl.id)[0]].def.name} ほか）`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <button className="big" onClick={onQuit}>タイトルへ</button>
      </div></div>
    );
  }
  return null;
};
