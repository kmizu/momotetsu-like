import { useState, useEffect, useCallback } from 'react';
import './App.css';
import GameMap from './components/GameMap';
import DirectionalControl from './components/DirectionalControl';
import DiceAnimation from './components/DiceAnimation';
import { GameState } from './types/Station';
import { getReachableStations } from './utils/gameLogic';
import { findNearestStationInDirection } from './utils/navigationHelper';
import stationsData from './data/stations.json';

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
  const [reachableStations, setReachableStations] = useState<Set<string>>(new Set());
  const [selectedStation, setSelectedStation] = useState<string | null>(null);

  const rollDice = () => {
    setDiceRolling(true);
    setTimeout(() => {
      const value = Math.floor(Math.random() * 6) + 1;
      setGameState(prev => ({ ...prev, diceValue: value }));
      setDiceRolling(false);
      
      // 移動可能な駅を計算
      const currentPlayer = gameState.players.find(p => p.id === gameState.currentPlayerId);
      if (currentPlayer) {
        const stationId = currentPlayer.currentSquareId.replace('square-', '');
        const reachable = getReachableStations(stationId, value);
        setReachableStations(reachable);
        // 最初の移動可能駅を選択
        if (reachable.size > 0) {
          setSelectedStation(Array.from(reachable)[0]);
        }
      }
    }, 1000);
  };

  const handleStationClick = useCallback((stationId: string) => {
    if (!gameState.diceValue || !reachableStations.has(stationId)) {
      return;
    }
    
    console.log('Moving player to:', stationId); // デバッグ用
    
    // プレイヤーを移動
    setGameState(prev => {
      const newState = {
        ...prev,
        players: prev.players.map(player => 
          player.id === prev.currentPlayerId
            ? { ...player, currentSquareId: `square-${stationId}` }
            : player
        ),
        diceValue: null,
        turn: prev.turn + 1,
        currentPlayerId: prev.currentPlayerId === 'player1' ? 'player2' : 'player1'
      };
      console.log('New player positions:', newState.players.map(p => ({ id: p.id, square: p.currentSquareId }))); // デバッグ用
      return newState;
    });
    
    // 移動可能駅をクリア
    setReachableStations(new Set());
    setSelectedStation(null);
  }, [gameState.diceValue, reachableStations]);

  const handleDirectionMove = useCallback((direction: 'up' | 'down' | 'left' | 'right') => {
    if (!gameState.diceValue || reachableStations.size === 0) {
      return;
    }

    const currentPlayer = gameState.players.find(p => p.id === gameState.currentPlayerId);
    if (!currentPlayer) return;

    const baseStationId = selectedStation || currentPlayer.currentSquareId.replace('square-', '');
    const targetStationId = findNearestStationInDirection(
      baseStationId,
      reachableStations,
      direction
    );

    if (targetStationId) {
      setSelectedStation(targetStationId);
      // 自動的に移動
      setTimeout(() => {
        handleStationClick(targetStationId);
      }, 300);
    }
  }, [gameState.diceValue, gameState.currentPlayerId, gameState.players, reachableStations, selectedStation, handleStationClick]);

  // Keyboard event handler
  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      if (!gameState.diceValue || reachableStations.size === 0) {
        return;
      }

      switch (event.key) {
        case 'ArrowUp':
          event.preventDefault();
          handleDirectionMove('up');
          break;
        case 'ArrowDown':
          event.preventDefault();
          handleDirectionMove('down');
          break;
        case 'ArrowLeft':
          event.preventDefault();
          handleDirectionMove('left');
          break;
        case 'ArrowRight':
          event.preventDefault();
          handleDirectionMove('right');
          break;
        case 'Enter':
        case ' ':
          event.preventDefault();
          if (selectedStation && reachableStations.has(selectedStation)) {
            handleStationClick(selectedStation);
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [gameState.diceValue, reachableStations, selectedStation, handleDirectionMove]);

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
            {currentPlayer && (
              <div className="current-station">
                現在地: {(() => {
                  const stationId = currentPlayer.currentSquareId.replace('square-', '');
                  const station = stationsData.stations.find(s => s.id === stationId);
                  return station?.name || '不明';
                })()}
              </div>
            )}
          </div>
          
          <div className="dice-section">
            <DiceAnimation 
              value={gameState.diceValue}
              isRolling={diceRolling}
            />
            <button 
              onClick={rollDice} 
              disabled={diceRolling}
              className="dice-button"
            >
              {diceRolling ? 'サイコロを振っています...' : 'サイコロを振る'}
            </button>
          </div>
          
          {gameState.diceValue && reachableStations.size > 0 && (
            <>
              <DirectionalControl
                onDirectionClick={handleDirectionMove}
                disabled={reachableStations.size === 0}
              />
              <div className="navigation-hint">
                矢印キーで駅を選択すると自動的に移動します
              </div>
              {selectedStation && (
                <div className="selected-station">
                  選択中: {(() => {
                    const station = stationsData.stations.find(s => s.id === selectedStation);
                    return station?.name || '不明';
                  })()}
                </div>
              )}
            </>
          )}
        </div>
        
        <GameMap 
          players={gameState.players}
          currentPlayerId={gameState.currentPlayerId}
          onStationClick={handleStationClick}
          diceValue={gameState.diceValue}
          reachableStations={reachableStations}
          selectedStation={selectedStation}
        />
      </div>
    </div>
  );
}

export default App;
