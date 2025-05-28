import stationsData from '../data/stations.json';

interface Connection {
  from: string;
  to: string;
  line: string;
}

// 路線データから駅間の接続を生成
export const getStationConnections = (): Connection[] => {
  const connections: Connection[] = [];
  
  stationsData.lines.forEach(line => {
    for (let i = 0; i < line.stations.length - 1; i++) {
      connections.push({
        from: line.stations[i],
        to: line.stations[i + 1],
        line: line.id
      });
      // 双方向の接続を追加
      connections.push({
        from: line.stations[i + 1],
        to: line.stations[i],
        line: line.id
      });
    }
  });
  
  return connections;
};

// 現在の駅から指定された歩数で到達可能な駅を取得
export const getReachableStations = (currentStationId: string, steps: number): Set<string> => {
  const connections = getStationConnections();
  const visited = new Set<string>();
  const queue: { stationId: string; remainingSteps: number }[] = [
    { stationId: currentStationId, remainingSteps: steps }
  ];
  
  while (queue.length > 0) {
    const { stationId, remainingSteps } = queue.shift()!;
    
    if (remainingSteps >= 0) {
      visited.add(stationId);
      
      if (remainingSteps > 0) {
        // この駅から行ける次の駅を探す
        const nextStations = connections
          .filter(conn => conn.from === stationId)
          .map(conn => conn.to);
        
        for (const nextStation of nextStations) {
          queue.push({
            stationId: nextStation,
            remainingSteps: remainingSteps - 1
          });
        }
      }
    }
  }
  
  // 現在地は除外
  visited.delete(currentStationId);
  return visited;
};

// 2つの駅間の最短経路を取得
export const getShortestPath = (from: string, to: string): string[] => {
  const connections = getStationConnections();
  const queue: { stationId: string; path: string[] }[] = [
    { stationId: from, path: [from] }
  ];
  const visited = new Set<string>();
  
  while (queue.length > 0) {
    const { stationId, path } = queue.shift()!;
    
    if (stationId === to) {
      return path;
    }
    
    if (!visited.has(stationId)) {
      visited.add(stationId);
      
      const nextStations = connections
        .filter(conn => conn.from === stationId)
        .map(conn => conn.to);
      
      for (const nextStation of nextStations) {
        if (!visited.has(nextStation)) {
          queue.push({
            stationId: nextStation,
            path: [...path, nextStation]
          });
        }
      }
    }
  }
  
  return [];
};