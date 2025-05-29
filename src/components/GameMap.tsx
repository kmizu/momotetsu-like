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
  movePath?: string[];
}

const GameMap: React.FC<GameMapProps> = ({ players, currentPlayerId, onStationClick, diceValue, reachableStations, selectedStation, movePath }) => {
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
    if (station.isCapital) return '#E74C3C';  // 赤系（県庁所在地）
    if (station.isMajor) return '#3498DB';     // 青系（主要駅）
    return '#27AE60';                          // 緑系（通常駅）
  };

  return (
    <div className="game-map-container">
      <MapContainer
        center={japanCenter}
        zoom={zoomLevel}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
        className="leaflet-map"
        keyboard={false}
        dragging={true}
        zoomControl={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* 移動パスの描画 */}
        {movePath && movePath.length > 1 && (
          <Polyline
            positions={movePath.map((stationId) => {
              const station = stationsData.stations.find(s => s.id === stationId);
              return station ? [station.latitude, station.longitude] as LatLngExpression : null;
            }).filter((pos): pos is LatLngExpression => pos !== null)}
            color="#FF1493"
            weight={6}
            opacity={0.8}
            dashArray="15, 10"
            lineCap="round"
          />
        )}

        {/* 路線の描画 */}
        {stationsData.lines.map(line => {
          const positions: LatLngExpression[] = line.stations
            .map(stationId => {
              const station = stationsData.stations.find(s => s.id === stationId);
              return station ? [station.latitude, station.longitude] as LatLngExpression : null;
            })
            .filter((pos): pos is LatLngExpression => pos !== null);

          // 新幹線と在来線で線のスタイルを変える
          const isShinkansen = line.name.includes('新幹線');
          
          return (
            <Polyline
              key={line.id}
              positions={positions}
              color={line.color}
              weight={isShinkansen ? 5 : 3}
              opacity={isShinkansen ? 0.8 : 0.6}
              dashArray={isShinkansen ? undefined : "5, 10"}
              lineCap="round"
              lineJoin="round"
            />
          );
        })}

        {/* 駅の描画 */}
        {stationsData.stations.map(station => {
          const playersHere = getPlayersAtStation(station.id);
          
          const isReachable = reachableStations?.has(station.id) || false;
          const isSelected = selectedStation === station.id;
          const hasPlayers = playersHere.length > 0;
          
          return (
            <CircleMarker
              key={station.id}
              center={[station.latitude, station.longitude]}
              radius={hasPlayers ? 14 : station.isCapital ? 11 : station.isMajor ? 9 : 7}
              fillColor={isSelected ? '#FFD700' : hasPlayers ? '#FF6B6B' : getStationColor(station)}
              color={isSelected ? '#FF0000' : hasPlayers ? '#FFD700' : isReachable ? '#FFD700' : '#FFF'}
              weight={isSelected ? 6 : hasPlayers ? 5 : isReachable ? 4 : 2}
              opacity={1}
              fillOpacity={isSelected ? 1 : hasPlayers ? 0.95 : isReachable ? 0.9 : 0.8}
              className={isReachable && !isSelected ? 'reachable-station' : ''}
              eventHandlers={{
                click: () => {
                  if (isReachable || !diceValue) {
                    onStationClick?.(station.id);
                  }
                },
                mouseover: (e) => {
                  if (isReachable) {
                    e.target.setRadius(e.target.getRadius() + 2);
                  }
                },
                mouseout: (e) => {
                  if (isReachable) {
                    const baseRadius = hasPlayers ? 14 : station.isCapital ? 11 : station.isMajor ? 9 : 7;
                    e.target.setRadius(baseRadius);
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