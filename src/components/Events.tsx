import { useState } from 'react';
import { Flag, Trophy, Coins, ShoppingBag, Skull, Swords } from 'lucide-react';
import { CARDS, HAND_MAX, SHOP_ITEMS } from '../game/cards';
import { BOOSTS, JOBS } from '../game/tactics';
import { stationById } from '../game/board';
import {
  actorId,
  availableSpoils,
  currentPlayer,
  displayName,
  itemPrice,
  ranking,
  stationIncome,
  totalAssets,
  yearOf,
} from '../game/reducer';
import { Panel, PlayProps, yen } from './Common';
import { Sprite } from './Sprite';

function Reaction({ s, dispatch, locked }: PlayProps) {
  const [chosen, set] = useState<number[]>([]);
  const { id, target } = s.threat!,
    p = s.players[target];
  const block = chosen.length === 2 || p.cards[chosen[0]] === 'guard';
  return (
    <Panel title="妨害が来た！">
      <div className="row">
        <Sprite name={currentPlayer(s).job} size={64} />
        <Swords />
        <Sprite name={p.job} size={64} />
      </div>
      <p>
        {currentPlayer(s).name}から{p.name}へ「{CARDS[id].name}」<small>{CARDS[id].text}</small>
      </p>
      {!locked && (
        <>
          <b>手札2枚か「星の結界」で防げるよ</b>
          <div className="pairs">
            {p.cards.map((card, i) => (
              <button
                disabled={block && !chosen.includes(i)}
                aria-pressed={chosen.includes(i)}
                key={i}
                onClick={() =>
                  set(
                    chosen.includes(i)
                      ? chosen.filter((n) => n !== i)
                      : card === 'guard'
                        ? [i]
                        : [...chosen, i],
                  )
                }
              >
                {CARDS[card].name}
              </button>
            ))}
          </div>
          <button
            className="gold"
            disabled={!block}
            onClick={() => dispatch({ type: 'react', discard: chosen })}
          >
            選んだカードで防ぐ
          </button>
          <button onClick={() => dispatch({ type: 'react', discard: [] })}>
            {id === 'challenge' ? '決闘を受ける' : '手札を温存して受ける'}
          </button>
        </>
      )}
    </Panel>
  );
}

export function Events({ s, dispatch, locked, quit }: PlayProps & { quit: () => void }) {
  const p = currentPlayer(s),
    st = stationById(p.pos);
  const next = (
    <button className="gold" disabled={locked} onClick={() => dispatch({ type: 'ack' })}>
      {locked ? 'CPUの手番' : '次へ'}
    </button>
  );
  switch (s.phase) {
    case 'reaction':
      return <Reaction {...{ s, dispatch, locked }} />;
    case 'event': {
      const e = s.popup!;
      const Icon = {
        coin: Coins,
        loss: Coins,
        flag: Flag,
        skull: Skull,
        level: Trophy,
        card: Coins,
        jinx: Skull,
        info: Flag,
      }[e.icon];
      return (
        <Panel title={e.title}>
          {e.icon === 'jinx' || e.icon === 'card' ? (
            <Sprite name={e.icon} size={88} />
          ) : (
            <Icon className="event-icon" />
          )}
          {e.lines.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
          {next}
        </Panel>
      );
    }
    case 'buy':
      return (
        <Panel title={st.name + '駅の物件'}>
          <div className="row">
            <Sprite name={p.job} size={50} />
            {p.name}　{yen(p.money)}
          </div>
          <small>決算の収益は年{yen(stationIncome(s, p.id, p.pos))}。独占で2倍！</small>
          {st.properties.map((d) => {
            const owner = s.players[s.owners[d.id]];
            return (
              <button
                className="item"
                key={d.id}
                disabled={locked || !!owner || d.price > p.money}
                onClick={() => dispatch({ type: 'buy', propertyId: d.id })}
              >
                <span>
                  {d.name}
                  <small>
                    年{d.rate}%　＋{yen((d.price * d.rate) / 100)}
                  </small>
                </span>
                <b>{owner ? owner.name + ' 所有' : yen(d.price)}</b>
              </button>
            );
          })}
          <button className="gold" disabled={locked} onClick={() => dispatch({ type: 'skipBuy' })}>
            買い物を終える
          </button>
        </Panel>
      );
    case 'shop':
      return (
        <Panel title={st.name + '駅の売店'}>
          <div className="row">
            <ShoppingBag />
            {p.name}　{yen(p.money)}　HP全回復！
          </div>
          <small>
            装備　攻撃＋{p.weapon}　防御＋{p.armor}　手札 {p.cards.length}/{HAND_MAX}
          </small>
          {SHOP_ITEMS.map((item) => (
            <button
              className="item"
              key={item.id}
              disabled={locked || itemPrice(p, item) > p.money || !!(item.card && p.cards.length >= HAND_MAX)}
              onClick={() => dispatch({ type: 'shopBuy', itemId: item.id })}
            >
              <span>
                {item.name}
                <small>{item.text}</small>
                {item.card && <small>戦闘　{BOOSTS[item.card].text}</small>}
              </span>
              <b>{yen(itemPrice(p, item))}</b>
            </button>
          ))}
          <button className="gold sticky" disabled={locked} onClick={() => dispatch({ type: 'leaveShop' })}>
            店を出る
          </button>
        </Panel>
      );
    case 'duelOffer':
      return (
        <Panel title={st.name + '駅で遭遇！'}>
          <p>勝てば戦利品を奪えるよ。負けると1回休み。</p>
          {s.duelTargets.map((id) => {
            const q = s.players[id];
            return (
              <button
                className="item"
                key={id}
                disabled={locked}
                onClick={() => dispatch({ type: 'duel', targetId: id })}
              >
                <Sprite name={q.job} size={54} />
                <span>
                  {q.name}に挑む
                  <small>
                    {JOBS[q.job].name} Lv.{q.level}　HP {q.hp}/{q.maxHp}
                  </small>
                </span>
                <Swords />
              </button>
            );
          })}
          <button className="gold" disabled={locked} onClick={() => dispatch({ type: 'skipDuel' })}>
            戦わずに駅へ
          </button>
        </Panel>
      );
    case 'battleSpoils': {
      const winner = s.players[actorId(s)],
        loser = s.players[s.spoils!.loser];
      const choices = {
        money: '現金を奪う（' + yen(Math.floor(loser.money * 0.3)) + '）',
        property: '一番高い物件を奪う',
        card: '手札を1枚奪う',
        nickname: 'あだ名を付ける',
      };
      return (
        <Panel title="戦利品を選ぼう">
          <p>
            {winner.name}の勝利！　{loser.name}に何をする？
          </p>
          {availableSpoils(s).map((choice) => (
            <button disabled={locked} key={choice} onClick={() => dispatch({ type: 'spoils', choice })}>
              {choices[choice]}
            </button>
          ))}
        </Panel>
      );
    }
    case 'settlement':
    case 'gameOver': {
      const final = s.phase === 'gameOver',
        rank = ranking(s),
        high = totalAssets(s, rank[0].id);
      return (
        <Panel title={final ? '最終結果' : yearOf(s) - 1 + '年目の決算'}>
          {final ? (
            <>
              <Trophy className="event-icon" />
              <strong>
                {rank
                  .filter((q) => totalAssets(s, q.id) === high)
                  .map(displayName)
                  .join('・')}{' '}
                が優勝！
              </strong>
            </>
          ) : (
            <p>収益を受け取って全員のHPが全回復！</p>
          )}
          {rank.map((q) => (
            <div key={q.id} className="item summary">
              <b>{rank.findIndex((r) => totalAssets(s, q.id) === totalAssets(s, r.id)) + 1}位</b>
              <Sprite name={q.job} size={55} />
              <span>
                {displayName(q)}
                <small>
                  {final
                    ? '到着 ' + q.goals + '回 ／ ' + q.wins + '勝'
                    : '収益 ＋' + yen(s.settlement![q.id].income)}
                </small>
              </span>
              <b>{yen(totalAssets(s, q.id))}</b>
            </div>
          ))}
          {final ? (
            <button className="gold" onClick={quit}>
              タイトルへ
            </button>
          ) : (
            next
          )}
        </Panel>
      );
    }
    default:
      return null;
  }
}
