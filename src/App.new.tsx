import React, { useState, useCallback } from 'react';
import './App.css';
import GameMap from './components/GameMap';
import DiceController from './components/DiceController';
import { useGameState } from './hooks/useGameState';
import { useDiceMovement } from './hooks/useDiceMovement';
import stationsData from './data/stations.json';

function App() {
  const { gameState, currentPlayer, currentStationId, movePlayer, endTurn } = useGameState();
  const [isRolling, setIsRolling] = useState(false);
  const [tempPosition, setTempPosition] = useState<string | null>(null);
  
  // 移動完了時の処理
  const handleMoveComplete = useCallback((targetStationId: string) => {
    movePlayer(targetStationId);
    setTempPosition(null);
    endTurn();
  }, [movePlayer, endTurn]);

  // 現在位置（一時的な位置がある場合はそちらを使用）
  const effectiveStationId = tempPosition || currentStationId;
  
  const {
    diceValue,
    remainingSteps,
    isMoving,
    reachableStations,
    selectedStation,
    rollDice: rollDiceBase,
    moveToStation: moveToStationBase
  } = useDiceMovement({
    currentStationId: effectiveStationId,
    onMoveComplete: handleMoveComplete
  });

  // サイコロを振る
  const rollDice = useCallback(() => {
    setIsRolling(true);
    setTimeout(() => {
      rollDiceBase();
      setIsRolling(false);
    }, 1000);
  }, [rollDiceBase]);

  // 駅をクリック
  const handleStationClick = useCallback((stationId: string) => {
    if (!isMoving || !reachableStations.has(stationId)) {
      return;
    }
    
    // 一時的に位置を更新
    setTempPosition(stationId);
    moveToStationBase(stationId);
  }, [isMoving, reachableStations, moveToStationBase]);

  // 現在の駅名を取得
  const getCurrentStationName = () => {
    const station = stationsData.stations.find(s => s.id === effectiveStationId);
    return station?.name || '不明';
  };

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
            <div className="current-station">
              現在地: {getCurrentStationName()}
            </div>
          </div>
          
          <DiceController
            diceValue={diceValue}
            remainingSteps={remainingSteps}
            isRolling={isRolling}
            isMoving={isMoving}
            onRollDice={rollDice}
          />
        </div>
        
        <GameMap 
          players={gameState.players.map(p => 
            p.id === gameState.currentPlayerId && tempPosition
              ? { ...p, currentSquareId: `square-${tempPosition}` }
              : p
          )}
          currentPlayerId={gameState.currentPlayerId}
          onStationClick={handleStationClick}
          diceValue={diceValue}
          reachableStations={reachableStations}
          selectedStation={selectedStation}
        />
      </div>
    </div>
  );
}

export default App;