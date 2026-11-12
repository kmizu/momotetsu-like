import japan from "../game/japan.json";
import { STATIONS } from "../game/data";
import type { MapPoint } from "./mapCamera";
export const point = (lon: number, lat: number): MapPoint => ({
  x: (lon - 128.2) * 54,
  y: (46 - lat) * 47,
});
const polygons = (japan.coordinates as number[][][][]).map((poly) =>
  poly.map((ring) => ring.map(([lon, lat]) => point(lon, lat))),
);
export const coast = polygons
  .map((poly) =>
    poly
      .map(
        (ring) =>
          ring
            .map(
              (p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`,
            )
            .join(" ") + "Z",
      )
      .join(" "),
  )
  .join(" ");
export const positions = Object.fromEntries(
  STATIONS.map((s) => [s.id, point(s.lon, s.lat)]),
);
const land = polygons.map((rings) => ({
  rings,
  minX: Math.min(...rings[0].map((p) => p.x)),
  maxX: Math.max(...rings[0].map((p) => p.x)),
  minY: Math.min(...rings[0].map((p) => p.y)),
  maxY: Math.max(...rings[0].map((p) => p.y)),
}));
function inRing(p: MapPoint, ring: MapPoint[]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i],
      b = ring[j];
    if (
      a.y > p.y !== b.y > p.y &&
      p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x
    )
      inside = !inside;
  }
  return inside;
}
export function onLand(p: MapPoint) {
  return land.some(
    (poly) =>
      p.x >= poly.minX &&
      p.x <= poly.maxX &&
      p.y >= poly.minY &&
      p.y <= poly.maxY &&
      inRing(p, poly.rings[0]) &&
      !poly.rings.slice(1).some((r) => inRing(p, r)),
  );
}
