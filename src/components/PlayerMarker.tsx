import React from 'react';
import { Marker } from 'react-leaflet';
import L from 'leaflet';
import { Player } from '../types/Station';
import stationsData from '../data/stations.json';

interface PlayerMarkerProps {
  player: Player;
  isCurrentPlayer: boolean;
}

const PlayerMarker: React.FC<PlayerMarkerProps> = ({ player, isCurrentPlayer }) => {
  const stationId = player.currentSquareId.replace('square-', '');
  const station = stationsData.stations.find(s => s.id === stationId);
  
  if (!station) {
    console.warn(`Station not found for player ${player.id}: ${stationId}`);
    return null;
  }

  // カスタムアイコンを作成
  const customIcon = L.divIcon({
    className: 'custom-player-marker',
    html: `
      <div style="
        width: 24px;
        height: 24px;
        background-color: ${player.color};
        border-radius: 50%;
        border: ${isCurrentPlayer ? '3px solid #FFD700' : '2px solid #333'};
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        font-weight: bold;
        color: white;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.4);
        ${isCurrentPlayer ? 'animation: playerPulse 1.5s ease-in-out infinite;' : ''}
      ">
        ${player.id === 'player1' ? '1' : '2'}
      </div>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12]
  });

  const position: [number, number] = [station.latitude, station.longitude];

  return (
    <Marker
      position={position}
      icon={customIcon}
      zIndexOffset={1000} // 駅の上に表示
    />
  );
};

export default PlayerMarker;