import { useEffect, useMemo, useRef, useState } from 'react';
import { FastForward } from 'lucide-react';
import { Battle, GameState, Move } from '../game/types';
import { MOVE_NAME } from '../game/battle';
import { CARDS } from '../game/cards';
import { battleSound } from '../sound';
import { Bar } from './Common';
import { art } from './Sprite';
import { Beat, hpAt, timeline } from './exchange';
import Stage from './Stage';
import { Skin } from './Combatant';
import './Clash.css';

const specials: Partial<Record<Skin, string>> = {
  driver: '特急一閃',
  mage: '星降る夜行列車',
  trader: '千両乱れ投げ',
  ninja: '風切り手裏剣',
  ghost: '紫電の襲来',
  dragon: '黒煙のブレス',
  tanuki: '無賃突進',
  bat: '暗闇急降下',
  bug: '暴走アタック',
  crab: '踏切ばさみ',
};
function announce(beat: Beat | undefined, time: number, names: string[]) {
  if (!beat) return ['にらみ合い！', 'お互いの出方をうかがっている…'];
  const { from, opponent, move, reflected, response, blocked, special, contact, hit, target, damage, ko } =
    beat;
  const action = move === 'defend' ? '反撃' : MOVE_NAME[move];
  const title = names[from] + 'の' + action + '！';
  if (time < beat.start) return ['いざ、勝負！', ''];
  if (time < contact)
    return [
      title,
      response === 'counter'
        ? names[opponent] + 'はカウンターを狙っている！'
        : response === 'defend'
          ? names[opponent] + 'は身を守っている！'
          : '',
    ];
  const result = reflected
    ? '必殺をはね返した！'
    : blocked
      ? '盾で受け止めた！'
      : response === 'defend'
        ? '防御を貫いた！'
        : response === 'counter'
          ? 'カウンター失敗！'
          : title;
  if (time < hit) return [result, names[opponent] + 'のカウンター！'];
  return [
    ko && time > hit + 480 ? '勝負あり！' : result,
    names[target] + 'に' + damage + 'のダメージ' + (special ? '！' : ''),
  ];
}

function cues(beat: Beat, previous: number, time: number) {
  const at = (ms: number) => previous < ms && ms <= time;
  if (beat.special && at(beat.start)) battleSound('power');
  if (at(beat.launch)) battleSound('rush');
  if (beat.reflected && at(beat.contact)) battleSound('reflect');
  if (at(beat.hit)) battleSound(beat.blocked ? 'block' : beat.special || beat.ko ? 'heavy' : 'hit');
  if (beat.ko && at(beat.hit + 590)) battleSound('fall');
}

interface Props {
  before: GameState;
  battle: Battle;
  fast: boolean;
  sound: boolean;
  paused: boolean;
  finish: () => void;
}

export default function Clash({ before, battle, fast, sound, paused, finish }: Props) {
  const { beats, duration } = useMemo(() => timeline(battle), [battle]);
  const elapsed = useRef(0);
  const [time, seek] = useState(0);
  useEffect(() => {
    if (paused) return;
    let id: number,
      previous = performance.now();
    const frame = (now: number) => {
      const old = elapsed.current;
      // A tab coming back to the foreground must not skip the entire exchange.
      elapsed.current += Math.min(64, Math.max(0, now - previous)) * (fast ? 3 : 1);
      previous = now;
      if (sound) beats.forEach((b) => cues(b, old, elapsed.current));
      if (elapsed.current >= duration) {
        finish();
        return;
      }
      seek(elapsed.current);
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [beats, duration, fast, finish, paused, sound]);

  const a = before.players[battle.attacker];
  const d = battle.defender === null ? null : before.players[battle.defender];
  const fighters = [a, d || before.battle!.monster!];
  const skins = [a.job, d?.job || battle.monster!.sprite];
  const moves: Move[] = [battle.last!.a, battle.last!.b];
  const beat = beats.find((item) => item.end > time);
  const hp = hpAt(battle, beats, time);
  const [headline, detail] = announce(
    beat,
    time,
    fighters.map((f) => f.name),
  );
  const power = beat?.special && time >= beat.start && time < beat.hit + 160;
  return (
    <main
      className={'arena clash' + (power ? ' power' : '')}
      style={{ backgroundImage: 'url(' + art('battle') + ')' }}
    >
      <div className="rivals">
        {fighters.map((fighter, i) => {
          const card = battle.played?.[i];
          const heal = battle.exchange!.hp[i] - fighter.hp;
          return (
            <section key={i} className={'duel-vitals' + (i === beat?.from ? ' priority' : '')}>
              <div className="spread">
                <strong>{fighter.name}</strong>
                <small>Lv.{fighter.level}</small>
              </div>
              <div className="spread">
                <span>HP</span>
                <span>
                  {hp[i]} / {fighter.maxHp}
                </span>
              </div>
              <Bar value={hp[i]} max={fighter.maxHp} />
              <div className="move-label">{MOVE_NAME[moves[i]]}</div>
              {(card || heal > 0) && (
                <small className="boost-label">
                  {card && CARDS[card].name}
                  {heal > 0 ? ' ＋' + heal + ' HP' : ''}
                </small>
              )}
            </section>
          );
        })}
      </div>
      {beat && time >= beat.start && (
        <div className="technique" key={beat.start}>
          <small>第{battle.round - 1}戦</small>
          <b>
            {beat.reflected && time >= beat.contact
              ? '必殺返し'
              : beat.special
                ? specials[skins[beat.from]]
                : beat.move === 'defend'
                  ? '反撃！'
                  : beat.blocked && time >= beat.hit
                    ? 'ガード！'
                    : MOVE_NAME[beat.move]}
          </b>
        </div>
      )}
      <Stage {...{ skins, beat, moves, time }} />
      <div className="commentary">
        <div role="status">
          <strong>{headline}</strong>
          <div>{detail || '第' + (battle.round - 1) + '戦'}</div>
        </div>
        <button className="gold" onClick={finish}>
          <FastForward />
          スキップ
        </button>
      </div>
    </main>
  );
}
