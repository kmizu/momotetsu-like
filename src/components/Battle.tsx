import { Combatant, preloadBattle } from './Combatant';
import { useState, useEffect } from 'react';
import { Swords, Shield, Flame, RotateCcw, Layers, ArrowRight } from 'lucide-react';
import { CARDS } from '../game/cards';
import { MOVE_NAME } from '../game/battle';
import { actorId, fighterOf, MAX_ROUNDS } from '../game/reducer';
import { BOOSTS, JOBS, canSpecial, cost } from '../game/tactics';
import { Move, Player } from '../game/types';
import { PlayProps, Panel, Bar } from './Common';
import { Sprite, art } from './Sprite';

export function Hand({
  p,
  choose,
  close,
  selected,
}: {
  p: Player;
  choose: (i: number) => void;
  close: () => void;
  selected?: number;
}) {
  return (
    <Panel title="カードを重ねる" close={close}>
      <p>次の一手に1枚だけ追加。使ったカードはなくなるよ。</p>
      {p.cards.map((id, i) => (
        <button className="item" key={i} aria-pressed={i === selected} onClick={() => choose(i)}>
          <Sprite name="card" size={43} />
          <span>
            {CARDS[id].name}
            <small>
              戦闘　{BOOSTS[id].text}
              {p.job === 'mage' ? ' ＋ 星の魔法' : ''}
            </small>
            <small>旅　{CARDS[id].text}</small>
          </span>
        </button>
      ))}
      <button onClick={() => choose(-1)}>カードを使わない</button>
    </Panel>
  );
}
const commands = [
  ['attack', Swords, 'カウンターに強い'],
  ['defend', Shield, '攻撃を軽減・気力＋2'],
  ['special', Flame, '防御を貫く'],
  ['counter', RotateCcw, '必殺をはね返す'],
] as const;
const hint = {
  attack: '防御で受け流せる',
  defend: '必殺なら貫通！',
  special: 'カウンターのチャンス！',
  counter: '通常攻撃のチャンス！',
};
export default function Battle({ s, locked, dispatch }: PlayProps) {
  useEffect(preloadBattle, []);
  const b = s.battle!,
    a = s.players[b.attacker],
    d = b.defender !== null ? s.players[b.defender] : null;
  const actor = s.players[actorId(s)];
  const [open, show] = useState(false),
    [card, pick] = useState<number>();
  const label = b.kind === 'boss' ? '駅奪還戦' : d ? '決闘！' : '魔物戦';
  const win = b.winner === 'a' ? a.name : (d || b.monster!).name;
  const move = (m: Move) => dispatch({ type: 'battleMove', move: m, card });
  return (
    <main className="arena" style={{ backgroundImage: 'url(' + art('battle') + ')' }}>
      <div className="battle-header">
        <h2 className="banner">
          <Swords />
          {label}
        </h2>
        <strong>
          第{Math.min(b.round - (b.winner ? 1 : 0), MAX_ROUNDS)}戦 ／ {MAX_ROUNDS}
        </strong>
      </div>
      <div className="fighters">
        {([a, d] as const).map((p, i) => {
          const f = p ? fighterOf(p) : b.monster!,
            isLost = b.winner === (i === 0 ? 'b' : 'a');
          const hp = b.verdict?.[i] ?? (isLost ? 0 : f.hp);
          const played = b.played?.[i];
          return (
            <section key={i} className={p?.id === actor.id ? 'fighter active' : 'fighter'}>
              <div className={isLost && !b.verdict ? 'hero ko' : 'hero'}>
                <div className={p && i ? 'mirror' : ''}>
                  <Combatant
                    skin={p ? p.job : b.monster!.sprite}
                    pose={!b.winner ? 'idle' : !isLost ? 'cheer' : b.verdict ? 'wind' : 'down'}
                  />
                </div>
                {played && <small className="used">{CARDS[played].name}</small>}
              </div>
              <div className="plate">
                <strong>
                  {f.name} <small>Lv.{f.level}</small>
                </strong>
                <div className="spread">
                  <span>HP</span>
                  <span>
                    {hp} / {f.maxHp}
                  </span>
                </div>
                <Bar value={hp} max={f.maxHp} />
                {p ? (
                  <div className="spread">
                    <small>{JOBS[p.job].name}</small>
                    <span className="energy">
                      気力{' '}
                      {[1, 2, 3].map((n) => (
                        <i key={n} className={n <= b.charge[i] ? 'lit' : ''} />
                      ))}
                    </span>
                  </div>
                ) : (
                  <small>
                    気力 {b.charge[1]}/3　{b.monster!.gold}万円 ・ 経験値 {b.monster!.exp}
                  </small>
                )}
              </div>
            </section>
          );
        })}
      </div>
      <div className="battle-center">
        {b.winner ? (
          <strong>
            {b.verdict ? '判定！ ' : ''}
            {win}の勝ち！
          </strong>
        ) : (
          <>
            <b>
              {actor.name}の一手{locked ? ' …' : ''}
            </b>
            {b.intent ? (
              <div>
                予兆　{MOVE_NAME[b.intent]}
                <small>
                  {b.charge[1] >= 3 ? '暴走！ 攻撃＋' + (b.kind === 'boss' ? 5 : 3) : hint[b.intent]}
                </small>
              </div>
            ) : (
              <div>{b.last ? '気力を読んで勝負！' : '相手の気力に注目！'}</div>
            )}
            {card !== undefined && (
              <small>
                {CARDS[actor.cards[card]].name}　{BOOSTS[actor.cards[card]].text}
              </small>
            )}
          </>
        )}
      </div>
      <div className="battle-bottom">
        {b.winner ? (
          <div className="result plate">
            <div>
              {b.log.slice(-5).map((v, i) => (
                <small key={i}>{v}</small>
              ))}
            </div>
            <button disabled={locked} className="gold" onClick={() => dispatch({ type: 'ack' })}>
              {d ? '戦利品へ' : '旅に戻る'}
              <ArrowRight />
            </button>
          </div>
        ) : (
          <>
            <div className="feedback">
              {b.last
                ? MOVE_NAME[b.last.a] +
                  ' 対 ' +
                  MOVE_NAME[b.last.b] +
                  '　' +
                  ((b.last.a === 'special' && b.last.b === 'counter') ||
                  (b.last.a === 'counter' && b.last.b === 'special')
                    ? '必殺を反射！'
                    : b.damage?.[0] || b.damage?.[1]
                      ? ''
                      : 'にらみ合い！') +
                  [a, d || b.monster!]
                    .map((fighter, i) => (b.damage?.[i] ? fighter.name + ' −' + b.damage[i] : ''))
                    .filter(Boolean)
                    .join(' ／ ')
                : JOBS[actor.job].desc}
            </div>
            <div className="commands">
              {commands.map(([id, Icon, note]) => (
                <button
                  key={id}
                  className="gold"
                  disabled={locked || (id === 'special' && !canSpecial(b, actor))}
                  onClick={() => move(id)}
                >
                  <Icon />
                  <span>
                    {MOVE_NAME[id]}
                    <small>{id === 'special' ? note + '・気力−' + cost(actor) : note}</small>
                  </span>
                </button>
              ))}
              <button disabled={locked || !actor.cards.length} className="blue" onClick={() => show(true)}>
                <Layers />
                {card !== undefined ? '変更' : 'カード'}（{actor.cards.length}）
              </button>
            </div>
          </>
        )}
      </div>
      {open && (
        <Hand
          p={actor}
          choose={(i) => {
            pick(i < 0 ? undefined : i);
            show(false);
          }}
          selected={card}
          close={() => show(false)}
        />
      )}
    </main>
  );
}
