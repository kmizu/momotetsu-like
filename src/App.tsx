import React, { useCallback, useEffect, useState } from 'react';
import './App.css';
import Board from './components/Board';
import { Dialogs, Hud, Title } from './components/Ui';
import { chooseAction } from './game/cpu';
import { actorId, createGame, currentPlayer, reduce } from './game/reducer';
import { Action, GameState } from './game/types';

/** CPUが次の手を出すまでの待ち時間（人が読めるように場面ごとに変える） */
const cpuDelay = (s: GameState): number => {
  if (s.phase === 'moving') return 300;
  if (s.phase === 'event') return 2200;
  if (s.phase === 'battle') return s.battle && s.battle.winner ? 2400 : 1100;
  return 900;
};

function App() {
  const [game, setGame] = useState<GameState | null>(null);
  const dispatch = useCallback((a: Action) => setGame(g => (g ? reduce(g, a) : g)), []);

  const actor = game ? game.players[actorId(game)] : null;
  const anyHuman = !!game && game.players.some(p => p.kind === 'human');
  // 決算は人がいれば人が読んでから進める
  const cpuActs = !!game && !!actor && actor.kind === 'cpu' && game.phase !== 'gameOver' &&
    !(game.phase === 'settlement' && anyHuman);

  useEffect(() => {
    if (!game || !cpuActs) return;
    const t = setTimeout(() => setGame(g => (g ? reduce(g, chooseAction(g)) : g)), cpuDelay(game));
    return () => clearTimeout(t);
  }, [game, cpuActs]);

  if (!game) return <Title onStart={opts => setGame(createGame(opts))} />;

  const locked = cpuActs;
  return (
    <div className="game">
      <Board
        s={game}
        focusId={currentPlayer(game).pos}
        canStep={!locked}
        onStep={to => dispatch({ type: 'step', to })}
      />
      <Hud s={game} locked={locked} dispatch={dispatch} />
      <Dialogs s={game} locked={locked} dispatch={dispatch} onQuit={() => setGame(null)} />
    </div>
  );
}

export default App;
