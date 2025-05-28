import { useState } from 'react';
import './App.css';
import GameMap from './components/GameMap';
import { GameState } from './types/Station';

function App() {
  const [gameState, setGameState] = useState<GameState>({
    players: [
      {
        id: 'player1',
        name: 'プレイヤー1',
        color: '#FF6B6B',
        currentSquareId: 'square-tokyo',
        money: 10000,
        properties: []
      },
      {
        id: 'player2',
        name: 'プレイヤー2',
        color: '#4ECDC4',
        currentSquareId: 'square-tokyo',
        money: 10000,
        properties: []
      }
    ],
    currentPlayerId: 'player1',
    turn: 1,
    diceValue: null
  });

  const [diceRolling, setDiceRolling] = useState(false);

  const rollDice = () => {
    setDiceRolling(true);
    setTimeout(() => {
      const value = Math.floor(Math.random() * 6) + 1;
      setGameState(prev => ({ ...prev, diceValue: value }));
      setDiceRolling(false);
    }, 1000);
  };

  const handleStationClick = (stationId: string) => {
    console.log('Clicked station:', stationId);
  };

  const currentPlayer = gameState.players.find(p => p.id === gameState.currentPlayerId);

  return (
    <div className="App">
      <header className="App-header">
        <h1>桃太郎電鉄風すごろくゲーム</h1>
      </header>
      
      <div className="game-container">
        <div className="game-info">
          <h2>ターン {gameState.turn}</h2>
          <div className="current-player">
            <h3>現在のプレイヤー</h3>
            <div style={{ color: currentPlayer?.color }}>
              {currentPlayer?.name}
            </div>
            <div>所持金: ¥{currentPlayer?.money.toLocaleString()}</div>
          </div>
          
          <div className="dice-section">
            <button 
              onClick={rollDice} 
              disabled={diceRolling}
              className="dice-button"
            >
              {diceRolling ? 'サイコロを振っています...' : 'サイコロを振る'}
            </button>
            {gameState.diceValue && (
              <div className="dice-value">出た目: {gameState.diceValue}</div>
            )}
          </div>
        </div>
        
        <GameMap 
          players={gameState.players}
          currentPlayerId={gameState.currentPlayerId}
          onStationClick={handleStationClick}
        />
      </div>
    </div>
  );
}

export default App;
