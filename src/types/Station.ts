// 駅の基本情報
export interface Station {
  id: string;
  name: string;
  nameKana: string;
  prefecture: string;
  region: string;
  latitude: number;
  longitude: number;
  lines: string[]; // 通っている路線
  isCapital?: boolean; // 県庁所在地かどうか
  isMajor?: boolean; // 主要駅かどうか
}

// 路線情報
export interface RailwayLine {
  id: string;
  name: string;
  stations: string[]; // 駅のIDの配列
  color: string; // 路線カラー
}

// ゲームボード上のマス
export interface BoardSquare {
  id: string;
  stationId: string;
  position: {
    x: number;
    y: number;
  };
  connectedSquares: string[]; // 隣接するマスのID
  special?: 'blue' | 'red' | 'yellow'; // 特殊マスの種類
}

// プレイヤー情報
export interface Player {
  id: string;
  name: string;
  color: string;
  currentSquareId: string;
  money: number;
  properties: string[]; // 所有物件のID
}

// ゲーム状態
export interface GameState {
  players: Player[];
  currentPlayerId: string;
  turn: number;
  diceValue: number | null;
}