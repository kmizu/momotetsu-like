import React from 'react';
import { MapContainer, TileLayer, CircleMarker, Polyline, Tooltip } from 'react-leaflet';
import { LatLngExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Player } from '../types/Station';
import stationsData from '../data/stations.json';
import './GameMap.css';
import '../utils/leafletIconFix';

interface GameMapProps {
  players: Player[];
  currentPlayerId: string;
  onStationClick?: (stationId: string) => void;
}

const GameMap: React.FC<GameMapProps> = ({ players, currentPlayerId, onStationClick }) => {
  const japanCenter: LatLngExpression = [36.5, 138.0];
  const zoomLevel = 5;

  const getPlayersAtStation = (stationId: string) => {
    return players.filter(player => {
      const squareId = player.currentSquareId;
      return squareId === `square-${stationId}`;
    });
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
        scrollWheelZoom={false}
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
              radius={station.isCapital ? 12 : station.isMajor ? 10 : 8}
              fillColor={getStationColor(station)}
              color="#333"
              weight={2}
              opacity={1}
              fillOpacity={0.8}
              eventHandlers={{
                click: () => onStationClick?.(station.id)
              }}
            >
              <Tooltip permanent={station.isCapital || station.isMajor}>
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
      </MapContainer>
    </div>
  );
};

export default GameMap;