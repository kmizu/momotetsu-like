import stationsData from '../data/stations.json';

type Direction = 'up' | 'down' | 'left' | 'right';

// Find the nearest reachable station in a given direction
export const findNearestStationInDirection = (
  currentStationId: string,
  reachableStations: Set<string>,
  direction: Direction
): string | null => {
  const currentStation = stationsData.stations.find(s => s.id === currentStationId);
  if (!currentStation) return null;

  const reachableStationsList = Array.from(reachableStations)
    .map(id => stationsData.stations.find(s => s.id === id))
    .filter((s): s is NonNullable<typeof s> => s !== undefined);

  if (reachableStationsList.length === 0) return null;

  // Calculate direction vectors
  const directionVectors = {
    up: { lat: 1, lng: 0 },    // North
    down: { lat: -1, lng: 0 },  // South
    right: { lat: 0, lng: 1 },  // East
    left: { lat: 0, lng: -1 }   // West
  };

  const vector = directionVectors[direction];

  // Find stations in the desired direction
  const stationsInDirection = reachableStationsList.map(station => {
    const latDiff = station.latitude - currentStation.latitude;
    const lngDiff = station.longitude - currentStation.longitude;
    
    // Calculate dot product to determine if station is in the right direction
    const dotProduct = (latDiff * vector.lat) + (lngDiff * vector.lng);
    
    // Calculate distance
    const distance = Math.sqrt(latDiff * latDiff + lngDiff * lngDiff);
    
    return {
      station,
      dotProduct,
      distance
    };
  }).filter(item => item.dotProduct > 0); // Only keep stations in the correct direction

  if (stationsInDirection.length === 0) {
    // If no stations in exact direction, find the closest one
    if (reachableStationsList.length === 0) return null;
    
    const closest = reachableStationsList.reduce((prev, curr) => {
      const prevDist = Math.sqrt(
        Math.pow(prev.latitude - currentStation.latitude, 2) +
        Math.pow(prev.longitude - currentStation.longitude, 2)
      );
      const currDist = Math.sqrt(
        Math.pow(curr.latitude - currentStation.latitude, 2) +
        Math.pow(curr.longitude - currentStation.longitude, 2)
      );
      return currDist < prevDist ? curr : prev;
    });
    return closest.id;
  }

  // Sort by how well aligned they are with the direction (higher dot product = better alignment)
  // Then by distance (closer is better)
  stationsInDirection.sort((a, b) => {
    const alignmentDiff = b.dotProduct - a.dotProduct;
    if (Math.abs(alignmentDiff) > 0.01) {
      return alignmentDiff;
    }
    return a.distance - b.distance;
  });

  return stationsInDirection[0]?.station.id || null;
};

// Get all reachable stations sorted by direction from current position
export const getReachableStationsByDirection = (
  currentStationId: string,
  reachableStations: Set<string>
): Map<Direction, string[]> => {
  const currentStation = stationsData.stations.find(s => s.id === currentStationId);
  if (!currentStation) return new Map();

  const directionMap = new Map<Direction, string[]>();
  const directions: Direction[] = ['up', 'down', 'left', 'right'];

  directions.forEach(direction => {
    const stationsInDirection: string[] = [];
    const tempReachable = new Set(reachableStations);
    
    while (tempReachable.size > 0) {
      const nearestId = findNearestStationInDirection(
        currentStationId,
        tempReachable,
        direction
      );
      
      if (nearestId) {
        stationsInDirection.push(nearestId);
        tempReachable.delete(nearestId);
      } else {
        break;
      }
    }
    
    directionMap.set(direction, stationsInDirection);
  });

  return directionMap;
};