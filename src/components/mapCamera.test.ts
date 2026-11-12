import { describe, expect, it } from "vitest";
import {
  cameraAt,
  cameraWindow,
  trackCamera,
  zoomCamera,
  DEFAULT_ZOOM,
} from "./mapCamera";

describe("landscape camera", () => {
  it("shows the entire country in overview even on a wide screen", () => {
    const view = cameraWindow({ x: 0, y: 0, zoom: 1 }, 0.5);
    expect(view.width).toBeGreaterThanOrEqual(1000);
    expect(view.height).toBeGreaterThanOrEqual(720);
  });
  it("starts close enough to see the landscape around a train", () => {
    expect(DEFAULT_ZOOM).toBeGreaterThanOrEqual(3.5);
    const c = cameraAt({ x: 625, y: 485 }, DEFAULT_ZOOM, 0.62);
    const view = cameraWindow(c, 0.62);
    expect(625).toBeGreaterThan(c.x + view.width * 0.2);
    expect(625).toBeLessThan(c.x + view.width * 0.8);
    expect(485).toBeGreaterThan(c.y + view.height * 0.2);
    expect(485).toBeLessThan(c.y + view.height * 0.8);
  });
  it("follows a train before it can leave the visible scene", () => {
    const c = cameraAt({ x: 500, y: 450 }, 4, 0.65);
    expect(trackCamera(c, { x: 500, y: 450 }, 0.65)).toEqual(c);
    const moved = trackCamera(c, { x: 850, y: 100 }, 0.65);
    const view = cameraWindow(moved, 0.65);
    expect(850).toBeGreaterThan(moved.x);
    expect(850).toBeLessThan(moved.x + view.width);
    expect(100).toBeGreaterThan(moved.y);
    expect(100).toBeLessThan(moved.y + view.height);
  });
  it("keeps the viewed center when zooming and bounds the scene at coast edges", () => {
    const c = cameraAt({ x: 500, y: 400 }, 4, 0.65);
    const z = zoomCamera(c, 1, 0.65);
    expect(z.x + cameraWindow(z, 0.65).width / 2).toBeCloseTo(
      c.x + cameraWindow(c, 0.65).width / 2,
    );
    for (const p of [
      { x: 0, y: 0 },
      { x: 1000, y: 720 },
    ]) {
      const edge = cameraAt(p, 4, 0.65),
        v = cameraWindow(edge, 0.65);
      expect(edge.x).toBeGreaterThanOrEqual(0);
      expect(edge.y).toBeGreaterThanOrEqual(0);
      expect(edge.x + v.width).toBeLessThanOrEqual(1000);
      expect(edge.y + v.height).toBeLessThanOrEqual(720);
    }
  });
});
