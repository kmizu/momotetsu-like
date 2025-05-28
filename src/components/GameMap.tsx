import React from 'react';
import { MapContainer, TileLayer, CircleMarker, Polyline, Tooltip } from 'react-leaflet';
import { LatLngExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Player } from '../types/Station';
import stationsData from '../data/stations.json';
import PlayerMarker from './PlayerMarker';
import './GameMap.css';
import '../utils/leafletIconFix';

interface GameMapProps {
  players: Player[];
  currentPlayerId: string;
  onStationClick?: (stationId: string) => void;
  diceValue: number | null;
  reachableStations?: Set<string>;
  selectedStation?: string | null;
}

const GameMap: React.FC<GameMapProps> = ({ players, currentPlayerId, onStationClick, diceValue, reachableStations, selectedStation }) => {
  const japanCenter: LatLngExpression = [36.5, 138.0];
  const zoomLevel = 5;
  
  // デバッグ用: playersの変更を監視
  React.useEffect(() => {
    console.log('GameMap players updated:', players.map(p => ({ id: p.id, square: p.currentSquareId })));
  }, [players]);

  const getPlayersAtStation = (stationId: string) => {
    const result = players.filter(player => {
      const squareId = player.currentSquareId;
      return squareId === `square-${stationId}`;
    });
    if (result.length > 0) {
      console.log(`Players at station ${stationId}:`, result.map(p => p.id)); // デバッグ用
    }
    return result;
  };

  const getStationColor = (station: any) => {
    if (station.isCapital) return '#FF6B6B';
    if (station.isMajor) return '#4169E1';
    return '#2ECC71';
  };

  return (
    <div className="game-map-container">
      <MapContainer
        center={japanCenter}
        zoom={zoomLevel}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
        className="leaflet-map"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* 路線の描画 */}
        {stationsData.lines.map(line => {
          const positions: LatLngExpression[] = line.stations
            .map(stationId => {
              const station = stationsData.stations.find(s => s.id === stationId);
              return station ? [station.latitude, station.longitude] as LatLngExpression : null;
            })
            .filter((pos): pos is LatLngExpression => pos !== null);

          return (
            <Polyline
              key={line.id}
              positions={positions}
              color={line.color}
              weight={3}
              opacity={0.6}
            />
          );
        })}

        {/* 駅の描画 */}
        {stationsData.stations.map(station => {
          const playersHere = getPlayersAtStation(station.id);
          
          return (
            <CircleMarker
              key={station.id}
              center={[station.latitude, station.longitude]}
              radius={playersHere.length > 0 ? 10 : station.isCapital ? 8 : station.isMajor ? 6 : 5}
              fillColor={selectedStation === station.id ? '#FFD700' : playersHere.length > 0 ? '#FF6B6B' : getStationColor(station)}
              color={selectedStation === station.id ? '#FF0000' : playersHere.length > 0 ? '#FFD700' : reachableStations?.has(station.id) ? '#FFD700' : '#333'}
              weight={selectedStation === station.id ? 4 : playersHere.length > 0 ? 4 : reachableStations?.has(station.id) ? 3 : 2}
              opacity={1}
              fillOpacity={selectedStation === station.id ? 1 : reachableStations?.has(station.id) ? 1 : 0.8}
              eventHandlers={{
                click: () => {
                  if (reachableStations?.has(station.id) || !diceValue) {
                    onStationClick?.(station.id);
                  }
                }
              }}
            >
              <Tooltip permanent={station.isCapital || playersHere.length > 0}>
                <div className="station-tooltip">
                  <div className="station-name">{station.name}</div>
                  {playersHere.length > 0 && (
                    <div className="players-here">
                      {playersHere.map(player => (
                        <div
                          key={player.id}
                          className="player-marker"
                          style={{ 
                            backgroundColor: player.color,
                            border: player.id === currentPlayerId ? '2px solid #FFD700' : 'none'
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </Tooltip>
            </CircleMarker>
          );
        })}
        
        {/* プレイヤーマーカー */}
        {players.map(player => (
          <PlayerMarker
            key={player.id}
            player={player}
            isCurrentPlayer={player.id === currentPlayerId}
          />
        ))}
      </MapContainer>
    </div>
  );
};

export default GameMap;