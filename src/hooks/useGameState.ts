import { useState, useCallback } from 'react';
import { GameState, Player } from '../types/Station';

const initialPlayers: Player[] = [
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
];

export const useGameState = () => {
  const [gameState, setGameState] = useState<GameState>({
    players: initialPlayers,
    currentPlayerId: 'player1',
    turn: 1,
    diceValue: null
  });

  // 現在のプレイヤーを取得
  const currentPlayer = gameState.players.find(p => p.id === gameState.currentPlayerId);
  const currentStationId = currentPlayer?.currentSquareId.replace('square-', '') || '';

  // プレイヤーを移動
  const movePlayer = useCallback((targetStationId: string) => {
    setGameState(prev => ({
      ...prev,
      players: prev.players.map(player =>
        player.id === prev.currentPlayerId
          ? { ...player, currentSquareId: `square-${targetStationId}` }
          : player
      ),
      diceValue: null
    }));
    
    console.log(`プレイヤー ${gameState.currentPlayerId} が ${targetStationId} に移動しました`);
  }, [gameState.currentPlayerId]);

  // ターンを終了
  const endTurn = useCallback(() => {
    setGameState(prev => ({
      ...prev,
      turn: prev.turn + 1,
      currentPlayerId: prev.currentPlayerId === 'player1' ? 'player2' : 'player1',
      diceValue: null
    }));
    
    console.log(`ターン終了: 次はプレイヤー${gameState.currentPlayerId === 'player1' ? '2' : '1'}の番`);
  }, [gameState.currentPlayerId]);

  // サイコロの値を設定
  const setDiceValue = useCallback((value: number | null) => {
    setGameState(prev => ({
      ...prev,
      diceValue: value
    }));
  }, []);

  return {
    gameState,
    currentPlayer,
    currentStationId,
    movePlayer,
    endTurn,
    setDiceValue
  };
};