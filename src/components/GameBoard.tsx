import React from 'react';
import { BoardSquare, Player } from '../types/Station';
import stationsData from '../data/stations.json';
import './GameBoard.css';

interface GameBoardProps {
  players: Player[];
  currentPlayerId: string;
  onSquareClick?: (squareId: string) => void;
}

const GameBoard: React.FC<GameBoardProps> = ({ players, currentPlayerId, onSquareClick }) => {
  // 駅データをボードマスに変換
  const boardSquares: BoardSquare[] = stationsData.stations.map((station, index) => {
    const angle = (index / stationsData.stations.length) * 2 * Math.PI;
    const radius = 300;
    const centerX = 400;
    const centerY = 400;
    
    return {
      id: `square-${station.id}`,
      stationId: station.id,
      position: {
        x: centerX + radius * Math.cos(angle),
        y: centerY + radius * Math.sin(angle)
      },
      connectedSquares: [],
      special: station.isCapital ? 'blue' : undefined
    };
  });

  // プレイヤーの位置を取得
  const getPlayersOnSquare = (squareId: string) => {
    return players.filter(player => player.currentSquareId === squareId);
  };

  return (
    <div className="game-board">
      <svg width="800" height="800" viewBox="0 0 800 800">
        {/* 路線の接続線 */}
        {stationsData.lines.map(line => {
          const stations = line.stations;
          return stations.slice(0, -1).map((stationId, index) => {
            const fromSquare = boardSquares.find(sq => sq.stationId === stationId);
            const toSquare = boardSquares.find(sq => sq.stationId === stations[index + 1]);
            
            if (!fromSquare || !toSquare) return null;
            
            return (
              <line
                key={`${line.id}-${index}`}
                x1={fromSquare.position.x}
                y1={fromSquare.position.y}
                x2={toSquare.position.x}
                y2={toSquare.position.y}
                stroke={line.color}
                strokeWidth="3"
                opacity="0.6"
              />
            );
          });
        })}
        
        {/* ボードマス */}
        {boardSquares.map(square => {
          const station = stationsData.stations.find(s => s.id === square.stationId);
          const playersHere = getPlayersOnSquare(square.id);
          
          return (
            <g key={square.id}>
              {/* マスの背景 */}
              <rect
                x={square.position.x - 40}
                y={square.position.y - 25}
                width="80"
                height="50"
                fill={square.special === 'blue' ? '#4169E1' : '#FFF'}
                stroke="#333"
                strokeWidth="2"
                rx="5"
                className="board-square"
                onClick={() => onSquareClick?.(square.id)}
              />
              
              {/* 駅名 */}
              <text
                x={square.position.x}
                y={square.position.y}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize="12"
                fill={square.special === 'blue' ? '#FFF' : '#333'}
                className="station-name"
              >
                {station?.name}
              </text>
              
              {/* プレイヤーコマ */}
              {playersHere.map((player, index) => (
                <circle
                  key={player.id}
                  cx={square.position.x + (index - playersHere.length / 2) * 15}
                  cy={square.position.y - 35}
                  r="8"
                  fill={player.color}
                  stroke={player.id === currentPlayerId ? '#FFD700' : '#333'}
                  strokeWidth={player.id === currentPlayerId ? '3' : '1'}
                />
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export default GameBoard;