export interface Camera {
  x: number;
  y: number;
  zoom: number;
}
export interface MapPoint {
  x: number;
  y: number;
}
export const DEFAULT_ZOOM = 3.8;
export function cameraWindow(c: Camera, aspect: number) {
  if (c.zoom === 1) return { width: 1000, height: 720 };
  return {
    width: 1000 / c.zoom,
    height: Math.min(720, (1000 / c.zoom) * aspect),
  };
}
export function boundCamera(c: Camera, aspect: number): Camera {
  const v = cameraWindow(c, aspect);
  return {
    ...c,
    x: Math.max(0, Math.min(1000 - v.width, c.x)),
    y: Math.max(0, Math.min(720 - v.height, c.y)),
  };
}
export function cameraAt(p: MapPoint, zoom: number, aspect: number): Camera {
  const v = cameraWindow({ x: 0, y: 0, zoom }, aspect);
  return boundCamera(
    { x: p.x - v.width * 0.55, y: p.y - v.height * 0.56, zoom },
    aspect,
  );
}
export function trackCamera(c: Camera, p: MapPoint, aspect: number): Camera {
  const v = cameraWindow(c, aspect);
  if (
    p.x > c.x + v.width * 0.25 &&
    p.x < c.x + v.width * 0.75 &&
    p.y > c.y + v.height * 0.25 &&
    p.y < c.y + v.height * 0.75
  )
    return c;
  return cameraAt(p, c.zoom, aspect);
}
export function zoomCamera(c: Camera, delta: number, aspect: number): Camera {
  const z = Math.max(1, Math.min(7, c.zoom + delta)),
    v = cameraWindow(c, aspect),
    n = cameraWindow({ ...c, zoom: z }, aspect);
  return boundCamera(
    {
      zoom: z,
      x: c.x + v.width / 2 - n.width / 2,
      y: c.y + v.height / 2 - n.height / 2,
    },
    aspect,
  );
}
