import { useState, useCallback } from 'react';
import { getReachableStations } from '../utils/gameLogic';

interface UseDiceMovementProps {
  currentStationId: string;
  onMoveComplete: (targetStationId: string) => void;
}

interface UseDiceMovementReturn {
  diceValue: number | null;
  remainingSteps: number;
  isMoving: boolean;
  reachableStations: Set<string>;
  selectedStation: string | null;
  movePath: string[];
  rollDice: () => void;
  selectStation: (stationId: string) => void;
  moveToStation: (stationId: string) => void;
}

export const useDiceMovement = ({ 
  currentStationId, 
  onMoveComplete 
}: UseDiceMovementProps): UseDiceMovementReturn => {
  const [diceValue, setDiceValue] = useState<number | null>(null);
  const [remainingSteps, setRemainingSteps] = useState<number>(0);
  const [isMoving, setIsMoving] = useState<boolean>(false);
  const [reachableStations, setReachableStations] = useState<Set<string>>(new Set());
  const [selectedStation, setSelectedStation] = useState<string | null>(null);
  const [movePath, setMovePath] = useState<string[]>([]);  // 移動パスを記録

  // サイコロを振る
  const rollDice = useCallback(() => {
    const value = Math.floor(Math.random() * 6) + 1;
    setDiceValue(value);
    setRemainingSteps(value);
    setIsMoving(true);
    
    // 移動パスを初期化（開始地点を含む）
    setMovePath([currentStationId]);
    
    // 移動可能な駅を計算（1歩ずつ移動する場合は1、全範囲を表示する場合はvalue）
    const reachable = getReachableStations(currentStationId, 1);
    setReachableStations(reachable);
    
    console.log(`サイコロ: ${value}, 現在地: ${currentStationId}, 移動可能駅数: ${reachable.size}`);
  }, [currentStationId]);

  // 駅を選択
  const selectStation = useCallback((stationId: string) => {
    if (reachableStations.has(stationId)) {
      setSelectedStation(stationId);
    }
  }, [reachableStations]);

  // 駅に移動
  const moveToStation = useCallback((stationId: string) => {
    if (!reachableStations.has(stationId)) {
      console.error(`駅 ${stationId} は移動可能範囲にありません`);
      return;
    }

    // 現在位置（パスの最後）
    const currentPos = movePath[movePath.length - 1];
    let newRemainingSteps: number;
    let newMovePath: string[];
    
    // 直前の駅に戻る場合のみ歩数を回復
    if (movePath.length >= 2 && stationId === movePath[movePath.length - 2]) {
      // 1つ前の駅に戻る
      newMovePath = movePath.slice(0, -1);
      newRemainingSteps = remainingSteps + 1;
      console.log(`戻り移動: ${currentPos} → ${stationId}, 残り歩数: ${newRemainingSteps}`);
    } else {
      // 前進または横移動
      newMovePath = [...movePath, stationId];
      newRemainingSteps = remainingSteps - 1;
      console.log(`前進移動: ${currentPos} → ${stationId}, 残り歩数: ${newRemainingSteps}`);
    }
    
    setRemainingSteps(newRemainingSteps);
    setMovePath(newMovePath);

    if (newRemainingSteps > 0) {
      // まだ移動できる場合、新しい位置からの移動可能駅を計算
      const newReachable = getReachableStations(stationId, 1);
      setReachableStations(newReachable);
      setSelectedStation(null);
    } else {
      // 移動完了
      setDiceValue(null);
      setIsMoving(false);
      setReachableStations(new Set());
      setSelectedStation(null);
      setMovePath([]);
      onMoveComplete(stationId);
    }
  }, [remainingSteps, reachableStations, movePath, onMoveComplete]);

  return {
    diceValue,
    remainingSteps,
    isMoving,
    reachableStations,
    selectedStation,
    movePath,
    rollDice,
    selectStation,
    moveToStation
  };
};