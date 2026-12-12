# 鉄道すごろく＋友情破壊（PvP） Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 既存の「動くだけ」のすごろくを、物件・目的地・決算・カード・決闘・魔物・レベル・疫病神・CPUを備えたドット絵調SVGのゲームにする。

**Architecture:** ルールは `src/game/` の純粋な reducer（`reduce(state, action) → state`）に置き、React は状態を描いて action を送るだけにする。乱数は state 内のシード付き生成器から引くのでテストが決定的になる。CPU は「今の state で送るべき action」を返す関数で、人間と同じ経路を通る。

**Tech Stack:** React 19 / TypeScript 4.9 / Create React App 5 / Jest。追加の依存なし。Leaflet は削除。

**Spec:** `docs/superpowers/specs/2026-12-12-pvp-railway-game-design.md`

## Global Constraints

- 既存作品のキャラ・名称・カード名・絵を使わない。すべてオリジナル。
- `src/game/` は React を import しない。
- `Math.random()` を `src/game/` で直接呼ばない（`rng.ts` 経由のみ）。
- プレイヤーは2〜4人、各席は `human` か `cpu`。
- 金額の単位は「万円」の整数。
- `npm run build` が警告なしで通ること（CRA は CI で警告をエラー扱いする）。

## Review Focus

- CPU の手番でどの phase でも必ず action が返り、進行が止まらない（全席CPUで最終年まで完走するテスト）。
- 所持金マイナス・物件ゼロ・手札ゼロの相手に「奪う」系の効果を当てても落ちない。
- 目的地にいる／同じマスに3人以上いる状態での決闘とターン送り。
- 行き止まりの駅で残り歩数がある時の移動（引き返しを許す）。
- 疫病神が憑いた人が決闘で負けて1回休みの時の、月送りと決算の順序。

---

## File Structure

| ファイル | 責務 |
|---|---|
| `src/game/types.ts` | 全ての型（`GameState` `Player` `Station` `Phase` `Action` `Card` `Monster` `Battle`） |
| `src/game/rng.ts` | シード付き乱数。`next(state) → [number, state]` |
| `src/game/board.ts` | 駅・路線・物件データと、隣接・最短距離の関数 |
| `src/game/cards.ts` | カード定義と抽選 |
| `src/game/monsters.ts` | 魔物定義と地方ごとの出現表 |
| `src/game/battle.ts` | 4択の戦闘解決、経験値、レベルアップ |
| `src/game/reducer.ts` | `createGame` と `reduce`。手番・マス処理・決算・疫病神 |
| `src/game/cpu.ts` | `chooseAction(state) → Action` |
| `src/components/sprites/*.tsx` | ドット絵SVG（列車・魔物・疫病神・サイコロ・カード・マス） |
| `src/components/Board.tsx` | 日本列島と路線・駅・コマの描画、パン／ズーム |
| `src/components/Hud.tsx` | プレイヤー一覧、年月、目的地、ログ |
| `src/components/dialogs/*.tsx` | タイトル、物件購入、店、カード、戦闘、決算、結果 |
| `src/App.tsx` | state 保持、CPU の自動進行、画面の切り替え |

削除: `App.old.tsx` `App.new.tsx` `components/GameMap.*` `GameBoard.*` `PlayerMarker.tsx` `DirectionPanel.*` `DirectionalControl.*` `DiceAnimation.*` `DiceController.*` `hooks/*` `utils/*` `types/Station.ts` `data/stations.json` `logo.svg`、依存 `leaflet` `react-leaflet` `@types/leaflet`。

---

### Task 1: 型・乱数・盤面

**Files:** Create `src/game/types.ts` `src/game/rng.ts` `src/game/board.ts`, Test `src/game/board.test.ts`

**Produces:**
- `Station { id; name; x; y; region: Region; kind: 'property'|'blue'|'red'|'yellow'|'shop'|'wild'; properties?: PropertyDef[] }`、`PropertyDef { id; name; price; rate }`（rate は％）
- `STATIONS: Station[]`（60前後、座標は 0〜1000 × 0〜1000）、`EDGES: [string, string][]`
- `neighbors(id): string[]`、`distance(a, b): number`（BFS、結果はキャッシュ）、`stationById(id): Station`
- `rngNext(seed: number): [value: number /* 0..1 */, nextSeed: number]`

- [ ] テスト: 全駅が連結、`EDGES` の両端が実在、id が一意、物件駅が20以上、`distance` が対称で `distance(a,a) === 0`、環状（駅を1つ除いても連結な部分）が存在
- [ ] 実装してテストを通す

### Task 2: 手番の骨格（サイコロ・移動・マス処理・月送り）

**Files:** Create `src/game/reducer.ts`, Test `src/game/reducer.test.ts`

**Produces:**
- `createGame(opts: { seats: { name: string; kind: 'human'|'cpu' }[]; years: number; seed: number }): GameState`
- `reduce(state: GameState, action: Action): GameState`
- `Phase`: `'turnStart' | 'moving' | 'buy' | 'shop' | 'battle' | 'battleSpoils' | 'event' | 'settlement' | 'gameOver'`
- `Action`: `roll` / `step {to}` / `buy {propertyId}` / `skipBuy` / `ack` / `useCard {index, targetId?}` / `battleMove {move}` / `spoils {choice}` / `shopBuy {itemId}` / `leaveShop`
- 初期所持金 1000、開始駅は全員同じ、開始月は4月

- [ ] テスト: `roll` で `moving` になり `stepsLeft` が 1〜6／`step` は隣接駅のみ受け付け、直前の駅へは行き止まり以外戻れない／歩数ゼロでマス処理／青で増え赤で減る／全員が動くと月が進む／3月の後に `settlement`／規定年数後に `gameOver`
- [ ] 不正な action は state をそのまま返す（例外を投げない）テスト
- [ ] 実装してテストを通す

### Task 3: 物件・目的地・決算・破産処理

**Files:** Modify `src/game/reducer.ts`, Test `src/game/economy.test.ts`

**Produces:** `totalAssets(state, playerId): number`、`state.destination: string`、`state.owners: Record<propertyId, playerId>`

- [ ] テスト: 買うと所持金が減り `owners` に入る／所持金不足では買えない／決算で `price*rate/100` が入る／駅の全物件を持つと2倍／目的地ぴったりで賞金、新しい目的地が別の駅に決まる／所持金マイナスで安い順に半額売却
- [ ] 実装してテストを通す

### Task 4: 戦闘・魔物・レベル

**Files:** Create `src/game/battle.ts` `src/game/monsters.ts`, Modify `src/game/reducer.ts`, Test `src/game/battle.test.ts`

**Produces:**
- `Move = 'attack' | 'defend' | 'special' | 'counter'`
- `resolveRound(a: Fighter, b: Fighter, ma: Move, mb: Move, seed): { a: Fighter; b: Fighter; log: string[]; seed }`
- `Fighter { name; level; hp; maxHp; atk; def; spd }`
- `gainExp(player, amount, seed): { player; leveledUp: boolean; seed }`、必要経験値は `level * 20`
- 相性: 攻撃 < 防御（ダメージ大幅減）、必殺は防御を貫くがカウンターで倍返し、カウンターは攻撃に素通しされる
- `wild` マスで地方別の魔物と戦闘。月初に一定確率でボスが物件駅を占拠（`state.occupied: Record<stationId, Monster>`）、占拠中は決算の収益ゼロ
- プレイヤーのいる駅に止まると決闘。勝者は `spoils` で `money | property | card | nickname` を選ぶ
- 負けた側は1回休み＋HP全回復

- [ ] テスト: 相性4組／HP0で決着／勝利で経験値、しきい値でレベルと能力値が上がる／占拠駅は収益ゼロ、討伐で解除と報酬／spoils 各選択の結果、相手が何も持っていない時も落ちない／3人同じ駅の時は相手を1人選ぶ
- [ ] 実装してテストを通す

### Task 5: カード・店・疫病神

**Files:** Create `src/game/cards.ts`, Modify `src/game/reducer.ts`, Test `src/game/cards.test.ts`

**Produces:**
- `CARDS: Record<CardId, CardDef { id; name; text; kind: 'move'|'attack'; needsTarget: boolean; rarity: 1|2|3 }>`
- 移動系: 急行（サイコロ2個）、特急（3個）、目的地近くへワープ
- 妨害系: 吹っ飛ばし、足止め（2回休み）、借金押し付け、物件乗っ取り、手札破壊、疫病神なすりつけ
- 手札上限 6。黄マスで1枚抽選、総資産最下位は rarity 3 の重みが3倍
- 店: カード・武器・防具の購入とHP全回復
- 疫病神: `state.jinx: playerId | null`。目的地到着時に最遠の人へ。憑かれた人の手番終了時に悪さを1つ。移動中に他人の駅を通るとなすりつけ

- [ ] テスト: 各カードの効果／対象不正は無効／上限超過で引けない／最下位の重み／疫病神の付与・悪さ・なすりつけ
- [ ] 実装してテストを通す

### Task 6: CPU

**Files:** Create `src/game/cpu.ts`, Test `src/game/cpu.test.ts`

**Produces:** `chooseAction(state: GameState): Action`（現在 action を出すべき席が CPU の時に呼ぶ）

- 移動: 目的地までの距離が縮む隣を選ぶ。HPが3割未満なら店を優先
- 購入: 買える物件を rate の高い順
- カード: 妨害は総資産1位（自分以外）へ。自分が目的地から遠ければ移動カード
- 戦闘: 相手HPが少なければ攻撃、自分が瀕死なら防御寄り、それ以外は重み付き乱数
- spoils: 相手に物件があれば物件、なければ現金

- [ ] テスト: 全 phase で `reduce` が受け付ける action を返す／**全席CPU・3年設定で `gameOver` まで完走し、5000 action 以内に終わる**（シード3種）
- [ ] 実装してテストを通す

### Task 7: ドット絵スプライトと盤面

**Files:** Create `src/components/sprites/*.tsx` `src/components/Board.tsx` `src/components/Board.css`

- スプライトは文字列のドットマップ（1文字＝1色）から `<rect>` を並べる共通部品 `PixelSprite` で描く。`shape-rendering="crispEdges"`
- 日本列島は粗いグリッドの陸地マップをドットで描画、海は波のアニメーション
- 路線、駅（種別ごとの絵）、物件の所有者色、占拠中の魔物、目的地の旗、列車コマ（プレイヤー色）
- 移動可能な隣駅をハイライトしクリックで `step`。現在のプレイヤーに追従するカメラ、ドラッグでパン、ホイールでズーム

- [ ] 実装し、`npm start` で盤面が表示され駅をクリックして進めることを確認

### Task 8: HUD・ダイアログ・App の結線

**Files:** Create `src/components/Hud.tsx` `src/components/dialogs/*.tsx`, Rewrite `src/App.tsx` `src/App.css` `src/App.test.tsx`、旧ファイルと Leaflet 依存を削除

- タイトル（人数、各席の人間／CPU、年数）→ ゲーム → 結果
- 戦闘画面は両者のドット絵、HPバー、4択、ログ。人間同士は順番に手を隠して入力
- App は CPU の番なら 600ms 後に `chooseAction` を dispatch
- `App.test.tsx`: タイトルが出る／開始ボタンで盤面が出る

- [ ] 実装、`CI=true npm test`、`npm run build` が通る
- [ ] ブラウザで人間1＋CPU3の1年を最後まで遊び、決闘・魔物・カード・決算・結果を目で確認
