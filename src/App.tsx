import React, { useState, useCallback, useEffect } from 'react';
import './App.css';
import GameMap from './components/GameMap';
import DiceController from './components/DiceController';
import DirectionalControl from './components/DirectionalControl';
import { useGameState } from './hooks/useGameState';
import { useDiceMovement } from './hooks/useDiceMovement';
import { findNearestStationInDirection } from './utils/navigationHelper';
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
    movePath,
    rollDice: rollDiceBase,
    selectStation,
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

  // 方向キーでの移動
  const handleDirectionMove = useCallback((direction: 'up' | 'down' | 'left' | 'right') => {
    if (!isMoving || reachableStations.size === 0) {
      return;
    }

    const baseStationId = selectedStation || effectiveStationId;
    const targetStationId = findNearestStationInDirection(
      baseStationId,
      reachableStations,
      direction
    );

    if (targetStationId) {
      selectStation(targetStationId);
      // 自動的に移動
      setTimeout(() => {
        setTempPosition(targetStationId);
        moveToStationBase(targetStationId);
      }, 300);
    }
  }, [isMoving, reachableStations, selectedStation, effectiveStationId, selectStation, moveToStationBase]);

  // キーボードイベント
  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      if (!isMoving || reachableStations.size === 0) {
        return;
      }

      // Leafletのマップ操作を無効化
      event.preventDefault();
      event.stopPropagation();

      switch (event.key) {
        case 'ArrowUp':
          handleDirectionMove('up');
          break;
        case 'ArrowDown':
          handleDirectionMove('down');
          break;
        case 'ArrowLeft':
          handleDirectionMove('left');
          break;
        case 'ArrowRight':
          handleDirectionMove('right');
          break;
      }
    };

    // captureフェーズでイベントをキャッチ
    window.addEventListener('keydown', handleKeyPress, true);
    return () => window.removeEventListener('keydown', handleKeyPress, true);
  }, [isMoving, reachableStations, handleDirectionMove]);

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
          
          {isMoving && reachableStations.size > 0 && (
            <>
              <DirectionalControl
                onDirectionClick={handleDirectionMove}
                disabled={false}
              />
              <div className="navigation-hint">
                矢印キーで駅を選択して移動
              </div>
            </>
          )}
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
          movePath={movePath}
        />
      </div>
    </div>
  );
}

export default App;