import { test, expect, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { createGame } from "../src/game/engine";
import { PROPERTIES } from "../src/game/data";
import type { GameState } from "../src/game/types";
import { SAVE_KEY } from "../src/game/persistence";

const config = {
  years: 1,
  players: [
    { name: "あなた", cpu: false },
    { name: "あかね", cpu: false },
  ],
};
const output =
  process.env.SCREENSHOT_DIR || resolve(process.cwd(), "../qa-output");
mkdirSync(output, { recursive: true });
async function resume(page: Page, state: GameState) {
  await page.addInitScript(
    ({ key, s }) => localStorage.setItem(key, JSON.stringify(s)),
    { key: SAVE_KEY, s: state },
  );
  await page.goto("/");
  await page.getByRole("button", { name: /つづきから/ }).click();
}
test("setup, exact movement, save and resume", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page).toHaveTitle(/にっぽん鉄道旅/);
  await page.screenshot({
    path: `${output}/setup-desktop.png`,
    fullPage: true,
  });
  await page.getByLabel("2Pの操作").selectOption("human");
  await page.getByLabel("3Pの操作").selectOption("human");
  await page.getByLabel("4Pの操作").selectOption("human");
  await page.getByRole("button", { name: "このメンバーで出発" }).click();
  const trainBox = await page.locator(".train-token").first().boundingBox();
  expect(trainBox!.width).toBeLessThan(130);
  await page.screenshot({ path: `${output}/game-desktop.png`, fullPage: true });
  await page.getByRole("button", { name: "サイコロを振る" }).click();
  await expect(page.locator(".move-options")).toBeVisible();
  const rolled = await page.locator(".dice-row b").innerText();
  let steps = 0;
  while (await page.locator(".move-option").count()) {
    await page.locator(".move-option").first().click();
    steps++;
  }
  expect(steps).toBe(Number(rolled));
  await expect(page.getByRole("button", { name: "次の社長へ" })).toBeVisible();
  const saved = await page.evaluate(
    (key) => localStorage.getItem(key),
    SAVE_KEY,
  );
  await page.reload();
  await page.getByRole("button", { name: /つづきから/ }).click();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY),
  ).toBe(saved);
  await expect(page.getByRole("button", { name: "次の社長へ" })).toBeVisible();
  await page.getByRole("button", { name: "次の社長へ" }).click();
  await expect(page.getByRole("heading", { name: "あかねの番" })).toBeVisible();
  expect(errors).toEqual([]);
});
test("sabotage target and one-turn consumption", async ({ page }) => {
  await resume(page, createGame(config, 12));
  await page.getByRole("button", { name: "手札を開く" }).click();
  await page.getByRole("button", { name: "足止めカードを使う" }).click();
  await page.getByRole("button", { name: "あかねを対象にする" }).click();
  await expect(page.getByRole("button", { name: "次の社長へ" })).toBeVisible();
  await page.getByRole("button", { name: "次の社長へ" }).click();
  await expect(page.getByText("今月はひと休み。")).toBeVisible();
  await page.getByRole("button", { name: "次の社長へ" }).click();
  await expect(page.getByRole("heading", { name: "あなたの番" })).toBeVisible();
  await expect(page.locator(".game-date")).toContainText("5月");
});
test("property purchase changes ownership and keeps total assets", async ({
  page,
}) => {
  const s = createGame(config, 12);
  s.phase = "landed";
  await resume(page, s);
  const first = page.locator(".property-row").filter({ hasText: "深川めし店" });
  await first.getByRole("button", { name: "購入" }).click();
  await expect(first.getByText("あなた", { exact: true })).toBeVisible();
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    SAVE_KEY,
  );
  expect(
    saved.owners[PROPERTIES.find((p) => p.name === "深川めし店")!.id],
  ).toBe(0);
  expect(saved.players[0].cash).toBe(900);
  await page.getByRole("button", { name: "あなたの資産を見る" }).click();
  await expect(page.getByRole("dialog")).toContainText("1,000万円");
});
test("final March settlement and ranking appear in browser", async ({
  page,
}) => {
  const s = createGame(config, 22);
  s.current = 1;
  s.month = 3;
  s.phase = "landed";
  s.owners["tokyo-0"] = 0;
  s.owners["tokyo-1"] = 0;
  s.owners["tokyo-2"] = 0;
  await resume(page, s);
  await page.getByRole("button", { name: "次の社長へ" }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "1年間の旅、おつかれさま！",
  );
  await page.screenshot({
    path: `${output}/results-desktop.png`,
    fullPage: true,
  });
  await expect(page.locator(".ranking-row").first()).toContainText("あなた");
  await page.getByRole("button", { name: "閉じる" }).click();
  await expect(page.getByRole("heading", { name: "旅の終着駅" })).toBeVisible();
});
test("CPU only match completes in real browser", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const s = createGame(
    { ...config, players: config.players.map((p) => ({ ...p, cpu: true })) },
    42,
  );
  await resume(page, s);
  await page.getByRole("button", { name: "通常速度" }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "1年間の旅、おつかれさま！",
    { timeout: 85000 },
  );
  expect(errors).toEqual([]);
});
test("mobile vector board, cards and dialogs fit the viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.screenshot({ path: `${output}/setup-mobile.png`, fullPage: true });
  await page.getByRole("button", { name: "このメンバーで出発" }).click();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.screenshot({ path: `${output}/game-mobile.png`, fullPage: true });
  await page.getByRole("button", { name: "カードを使う" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  const box = await page.getByRole("dialog").boundingBox();
  expect(box!.width).toBeLessThan(390);
  await page.getByRole("button", { name: "閉じる" }).click();
  await page.getByRole("button", { name: "サイコロを振る" }).click();
  await expect(page.locator(".move-option").first()).toBeVisible();
  await page.screenshot({ path: `${output}/move-mobile.png`, fullPage: true });
  await page.locator(".move-option").first().click();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test("landscape starts enlarged and follows the train while overview remains available", async ({
  page,
}) => {
  const s = createGame(config, 12);
  await resume(page, s);
  const map = page.locator(".japan-map");
  expect(Number(await map.getAttribute("data-zoom"))).toBeGreaterThanOrEqual(
    3.5,
  );
  expect(await page.locator(".landscape use").count()).toBeGreaterThan(100);
  await page.getByRole("button", { name: "全国", exact: true }).click();
  await expect(map).toHaveAttribute("data-zoom", "1.0");
  await page.getByRole("button", { name: "列車を追う", exact: true }).click();
  expect(Number(await map.getAttribute("data-zoom"))).toBeGreaterThanOrEqual(
    3.5,
  );
  await page.getByRole("button", { name: "サイコロを振る" }).click();
  await page.locator(".move-option").filter({ hasText: "甲府" }).click();
  await page.locator(".move-option").filter({ hasText: "松本" }).click();
  await expect(page.locator(".scenery-caption")).toContainText("松本周辺");
  const box = (await map.boundingBox())!;
  const train = (await page
    .getByRole("button", { name: "松本の駅情報" })
    .boundingBox())!;
  expect(train.x + train.width / 2).toBeGreaterThan(box.x + box.width * 0.2);
  expect(train.x + train.width / 2).toBeLessThan(box.x + box.width * 0.8);
  await page.screenshot({
    path: `${output}/landscape-tracking.png`,
    fullPage: true,
  });
});
