import { PropertyDef, Region, Station, StationKind } from './types';

export const BOARD_W = 1500;
export const BOARD_H = 1200;

// 経度・緯度（見やすさのため少しずらしてある）を盤面座標へ
const px = (lon: number) => Math.round((lon - 129.2) * 95);
const py = (lat: number) => Math.round((46 - lat) * 80);

type Row = [id: string, name: string, lon: number, lat: number, region: Region, kind: StationKind, tier?: number, props?: string[]];

const ROWS: Row[] = [
  // 北海道
  ['wakkanai', '稚内', 141.7, 45.4, 'hokkaido', 'wild'],
  ['asahikawa', '旭川', 142.4, 43.9, 'hokkaido', 'property', 1, ['しょうゆラーメン店', '家具工房', '雪の動物園']],
  ['abashiri', '網走', 144.3, 44.0, 'hokkaido', 'blue'],
  ['kushiro', '釧路', 144.4, 43.0, 'hokkaido', 'property', 1, ['炉端焼き屋', '湿原カヌー乗り場', '水産加工場']],
  ['obihiro', '帯広', 143.2, 42.9, 'hokkaido', 'yellow'],
  ['sapporo', '札幌', 141.35, 43.1, 'hokkaido', 'property', 3, ['みそラーメン横丁', 'ビール醸造所', '雪像ドーム']],
  ['otaru', '小樽', 140.75, 43.3, 'hokkaido', 'red'],
  ['tomakomai', '苫小牧', 141.7, 42.5, 'hokkaido', 'shop'],
  ['hakodate', '函館', 140.7, 41.8, 'hokkaido', 'property', 2, ['朝市のイカ飯屋', '夜景ロープウェイ', '赤レンガ倉庫']],
  // 東北
  ['aomori', '青森', 140.7, 40.8, 'tohoku', 'property', 1, ['りんご農園', 'ねぶた工房', 'ホタテ養殖場']],
  ['hachinohe', '八戸', 141.6, 40.5, 'tohoku', 'blue'],
  ['akita', '秋田', 140.1, 39.7, 'tohoku', 'property', 1, ['きりたんぽ鍋屋', '酒蔵', '竿燈の提灯屋']],
  ['morioka', '盛岡', 141.2, 39.7, 'tohoku', 'shop'],
  ['yamagata', '山形', 140.25, 38.5, 'tohoku', 'yellow'],
  ['sendai', '仙台', 141.0, 38.3, 'tohoku', 'property', 2, ['牛タン焼き店', 'ずんだ餅本舗', '七夕アーケード']],
  ['fukushima', '福島', 140.5, 37.6, 'tohoku', 'wild'],
  ['aizu', '会津', 139.8, 37.4, 'tohoku', 'red'],
  // 関東
  ['utsunomiya', '宇都宮', 139.95, 36.75, 'kanto', 'blue'],
  ['mito', '水戸', 140.6, 36.4, 'kanto', 'property', 1, ['納豆工場', '梅園', 'あんこう鍋屋']],
  ['takasaki', '高崎', 139.1, 36.4, 'kanto', 'shop'],
  ['tokyo', '東京', 139.85, 35.8, 'kanto', 'property', 3, ['もんじゃ焼き屋', '電気街ビル', '巨大電波塔']],
  ['chiba', '千葉', 140.45, 35.5, 'kanto', 'property', 2, ['落花生農園', '潮干狩り場', '海辺の遊園地']],
  ['tateyama', '館山', 140.0, 34.9, 'kanto', 'wild'],
  ['yokohama', '横浜', 139.45, 35.3, 'kanto', 'property', 3, ['シウマイ弁当屋', '中華街の大店', '港の観覧車']],
  // 中部
  ['niigata', '新潟', 139.05, 37.9, 'chubu', 'property', 2, ['笹だんご屋', '米どころ精米所', '日本酒ミュージアム']],
  ['nagano', '長野', 138.2, 36.7, 'chubu', 'property', 1, ['おやき屋', 'そば打ち道場', 'スキー場']],
  ['matsumoto', '松本', 137.85, 36.1, 'chubu', 'red'],
  ['kofu', '甲府', 138.6, 35.6, 'chubu', 'wild'],
  ['toyama', '富山', 137.2, 36.75, 'chubu', 'blue'],
  ['kanazawa', '金沢', 136.55, 36.5, 'chubu', 'property', 2, ['金箔ソフト屋', '海鮮市場', '加賀友禅工房']],
  ['fukui', '福井', 136.15, 35.95, 'chubu', 'wild'],
  ['takayama', '高山', 137.2, 36.05, 'chubu', 'yellow'],
  ['shizuoka', '静岡', 138.4, 34.9, 'chubu', 'property', 2, ['お茶農園', 'わさび田', 'プラモデル工場']],
  ['hamamatsu', '浜松', 137.7, 34.65, 'chubu', 'blue'],
  ['nagoya', '名古屋', 136.9, 35.2, 'chubu', 'property', 3, ['味噌カツ屋', 'ういろう本舗', '自動車工場']],
  // 関西
  ['tsu', '津', 136.5, 34.6, 'kansai', 'red'],
  ['kyoto', '京都', 135.75, 35.1, 'kansai', 'property', 3, ['八つ橋屋', '抹茶パフェ茶房', '舞妓さん衣装館']],
  ['maizuru', '舞鶴', 135.3, 35.6, 'kansai', 'wild'],
  ['nara', '奈良', 135.95, 34.5, 'kansai', 'yellow'],
  ['osaka', '大阪', 135.35, 34.6, 'kansai', 'property', 3, ['たこ焼き屋台', 'お好み焼き横丁', 'お笑い劇場']],
  ['wakayama', '和歌山', 135.15, 34.05, 'kansai', 'blue'],
  ['shingu', '新宮', 135.95, 33.7, 'kansai', 'wild'],
  ['kobe', '神戸', 134.85, 34.85, 'kansai', 'property', 2, ['豚まん屋', '洋菓子工房', '牛ステーキ館']],
  ['himeji', '姫路', 134.3, 35.0, 'kansai', 'shop'],
  // 中国
  ['tottori', '鳥取', 134.2, 35.6, 'chugoku', 'blue'],
  ['okayama', '岡山', 133.75, 34.8, 'chugoku', 'property', 1, ['きびだんご屋', '白桃農園', 'デニム工房']],
  ['matsue', '松江', 133.05, 35.5, 'chugoku', 'property', 1, ['しじみ汁屋', '和菓子司', '湖畔の温泉宿']],
  ['hamada', '浜田', 132.1, 34.95, 'chugoku', 'wild'],
  ['hiroshima', '広島', 132.6, 34.4, 'chugoku', 'property', 2, ['もみじまんじゅう屋', 'お好み焼きビル', '牡蠣いかだ']],
  ['yamaguchi', '山口', 131.6, 34.25, 'chugoku', 'yellow'],
  ['shimonoseki', '下関', 131.0, 34.05, 'chugoku', 'red'],
  // 四国
  ['takamatsu', '高松', 134.15, 34.2, 'shikoku', 'property', 1, ['うどん屋', 'オリーブ農園', '盆栽園']],
  ['tokushima', '徳島', 134.7, 33.95, 'shikoku', 'blue'],
  ['kochi', '高知', 133.55, 33.45, 'shikoku', 'property', 1, ['カツオのたたき屋', 'ゆず農園', '日曜市']],
  ['matsuyama', '松山', 132.75, 33.8, 'shikoku', 'property', 2, ['みかん農園', '坊っちゃん団子屋', '古湯の温泉本館']],
  ['uwajima', '宇和島', 132.6, 33.15, 'shikoku', 'wild'],
  // 九州
  ['fukuoka', '福岡', 130.4, 33.65, 'kyushu', 'property', 3, ['豚骨ラーメン屋台', '明太子工場', 'もつ鍋ビル']],
  ['nagasaki', '長崎', 129.8, 32.85, 'kyushu', 'property', 2, ['カステラ本舗', 'ちゃんぽん屋', '坂の上の洋館']],
  ['oita', '大分', 131.6, 33.25, 'kyushu', 'shop'],
  ['kumamoto', '熊本', 130.75, 32.8, 'kyushu', 'property', 2, ['からし蓮根屋', 'すいか農園', '火山ロープウェイ']],
  ['hitoyoshi', '人吉', 130.8, 32.2, 'kyushu', 'wild'],
  ['miyazaki', '宮崎', 131.45, 31.9, 'kyushu', 'yellow'],
  ['kagoshima', '鹿児島', 130.55, 31.55, 'kyushu', 'property', 2, ['さつまあげ屋', '黒豚しゃぶ亭', '芋焼酎の蔵']],
];

const PRICE = [40, 160, 500];
const RATE = [50, 20, 8];

export const STATIONS: Station[] = ROWS.map(([id, name, lon, lat, region, kind, tier, props]) => ({
  id,
  name,
  x: px(lon),
  y: py(lat),
  region,
  kind,
  properties: (props || []).map((pname, i): PropertyDef => ({
    id: `${id}-${i}`,
    name: pname,
    price: PRICE[i] * (tier || 1),
    rate: RATE[i],
  })),
}));

// [駅, 駅, 海を渡るか]
type EdgeRow = [string, string, boolean?];
const EDGE_ROWS: EdgeRow[] = [
  ['wakkanai', 'asahikawa'], ['asahikawa', 'abashiri'], ['abashiri', 'kushiro'], ['kushiro', 'obihiro'],
  ['obihiro', 'tomakomai'], ['asahikawa', 'sapporo'], ['sapporo', 'otaru'], ['sapporo', 'tomakomai'],
  ['tomakomai', 'hakodate'], ['otaru', 'hakodate'], ['hakodate', 'aomori', true],
  ['aomori', 'hachinohe'], ['hachinohe', 'morioka'], ['aomori', 'akita'], ['akita', 'morioka'],
  ['morioka', 'sendai'], ['akita', 'yamagata'], ['yamagata', 'sendai'], ['sendai', 'fukushima'],
  ['yamagata', 'niigata'], ['fukushima', 'aizu'], ['aizu', 'niigata'],
  ['fukushima', 'utsunomiya'], ['fukushima', 'mito'], ['utsunomiya', 'tokyo'], ['utsunomiya', 'takasaki'],
  ['mito', 'tokyo'], ['mito', 'chiba'], ['tokyo', 'chiba'], ['chiba', 'tateyama'],
  ['takasaki', 'tokyo'], ['takasaki', 'niigata'], ['takasaki', 'nagano'], ['niigata', 'nagano'],
  ['tokyo', 'yokohama'], ['tokyo', 'kofu'], ['yokohama', 'shizuoka'], ['kofu', 'shizuoka'],
  ['kofu', 'matsumoto'], ['matsumoto', 'nagano'], ['matsumoto', 'takayama'], ['takayama', 'toyama'],
  ['takayama', 'nagoya'], ['niigata', 'toyama'], ['toyama', 'kanazawa'], ['kanazawa', 'fukui'],
  ['shizuoka', 'hamamatsu'], ['hamamatsu', 'nagoya'], ['fukui', 'kyoto'], ['fukui', 'maizuru'],
  ['nagoya', 'kyoto'], ['nagoya', 'tsu'], ['tsu', 'nara'], ['tsu', 'shingu'], ['shingu', 'wakayama'],
  ['wakayama', 'osaka'], ['nara', 'osaka'], ['nara', 'kyoto'], ['kyoto', 'osaka'], ['kyoto', 'maizuru'],
  ['osaka', 'kobe'], ['kobe', 'himeji'], ['maizuru', 'tottori'], ['himeji', 'tottori'],
  ['himeji', 'okayama'], ['tottori', 'matsue'], ['okayama', 'matsue'], ['okayama', 'hiroshima'],
  ['matsue', 'hamada'], ['hamada', 'hiroshima'], ['hamada', 'yamaguchi'], ['hiroshima', 'yamaguchi'],
  ['yamaguchi', 'shimonoseki'], ['okayama', 'takamatsu', true], ['takamatsu', 'tokushima'],
  ['takamatsu', 'kochi'], ['takamatsu', 'matsuyama'], ['tokushima', 'kochi'], ['kochi', 'uwajima'],
  ['matsuyama', 'uwajima'], ['matsuyama', 'hiroshima', true], ['tokushima', 'wakayama', true],
  ['uwajima', 'oita', true], ['shimonoseki', 'fukuoka', true], ['fukuoka', 'nagasaki'],
  ['fukuoka', 'kumamoto'], ['fukuoka', 'oita'], ['oita', 'kumamoto'], ['oita', 'miyazaki'],
  ['nagasaki', 'kumamoto', true], ['kumamoto', 'hitoyoshi'], ['hitoyoshi', 'kagoshima'],
  ['miyazaki', 'kagoshima'],
];

export const EDGES: [string, string][] = EDGE_ROWS.map(([a, b]) => [a, b]);
export const SEA_EDGES = new Set(EDGE_ROWS.filter(e => e[2]).map(([a, b]) => `${a}|${b}`));
export const isSeaEdge = (a: string, b: string) => SEA_EDGES.has(`${a}|${b}`) || SEA_EDGES.has(`${b}|${a}`);

const byId = new Map(STATIONS.map(s => [s.id, s]));
export const stationById = (id: string): Station => {
  const s = byId.get(id);
  if (!s) throw new Error(`unknown station: ${id}`);
  return s;
};

const adj = new Map<string, string[]>(STATIONS.map(s => [s.id, []]));
EDGES.forEach(([a, b]) => {
  adj.get(a)!.push(b);
  adj.get(b)!.push(a);
});
export const neighbors = (id: string): string[] => adj.get(id) || [];

const distCache = new Map<string, Map<string, number>>();
const distancesFrom = (from: string): Map<string, number> => {
  let d = distCache.get(from);
  if (d) return d;
  d = new Map([[from, 0]]);
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const n of neighbors(cur)) {
      if (!d.has(n)) {
        d.set(n, d.get(cur)! + 1);
        queue.push(n);
      }
    }
  }
  distCache.set(from, d);
  return d;
};
export const distance = (a: string, b: string): number => distancesFrom(a).get(b) ?? Infinity;

export const PROPERTY_INDEX: Record<string, { def: PropertyDef; stationId: string }> = {};
STATIONS.forEach(s => s.properties.forEach(def => { PROPERTY_INDEX[def.id] = { def, stationId: s.id }; }));

export const REGION_TIER: Record<Region, number> = {
  kanto: 1, chubu: 1, kansai: 2, tohoku: 2, chugoku: 3, shikoku: 3, hokkaido: 4, kyushu: 4,
};

export const START_STATION = 'tokyo';

// ---- ドット絵の陸地 ----
export const CELL = 12;
const LAND_POINTS: [lon: number, lat: number, r: number][] = [
  [145.2, 44.2, 34], [145.5, 43.35, 28], [143.2, 42.15, 30], [140.3, 42.5, 30], [142.9, 43.6, 70],
  [143.7, 43.5, 55], [142.2, 44.7, 40], [141.25, 41.3, 28], [140.35, 40.0, 30], [141.75, 39.3, 30],
  [141.4, 38.45, 20], [137.0, 37.3, 30], [138.9, 34.75, 24], [136.8, 34.3, 28], [135.6, 34.0, 36],
  [134.15, 33.35, 22], [133.0, 32.8, 22], [130.85, 31.2, 24], [130.2, 33.2, 26], [131.3, 32.6, 36],
  [138.4, 38.0, 20], [134.85, 34.35, 16], [139.3, 36.0, 40], [138.0, 35.4, 40], [133.0, 34.9, 34],
  [140.6, 35.9, 26], [133.6, 33.8, 30],
];

const segDist = (x: number, y: number, x1: number, y1: number, x2: number, y2: number) => {
  const dx = x2 - x1, dy = y2 - y1;
  const len = dx * dx + dy * dy;
  const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / len));
  return Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
};

const hash = (x: number, y: number) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export interface LandRun { x: number; y: number; w: number; shade: number } // shade: 0=砂浜 1..3=草 4=山

let landCache: LandRun[] | null = null;
export const landRuns = (): LandRun[] => {
  if (landCache) return landCache;
  const cols = Math.ceil(BOARD_W / CELL), rows = Math.ceil(BOARD_H / CELL);
  const segs = EDGES.filter(([a, b]) => !isSeaEdge(a, b)).map(([a, b]) => {
    const sa = stationById(a), sb = stationById(b);
    return [sa.x, sa.y, sb.x, sb.y];
  });
  const pts = LAND_POINTS.map(([lon, lat, r]) => [px(lon), py(lat), r]);
  // 各セルの「海岸からの深さ」（正なら陸）
  const depth: number[][] = [];
  for (let r = 0; r < rows; r++) {
    depth.push([]);
    for (let c = 0; c < cols; c++) {
      const x = c * CELL + CELL / 2, y = r * CELL + CELL / 2;
      let best = -Infinity;
      for (const [x1, y1, x2, y2] of segs) best = Math.max(best, 30 - segDist(x, y, x1, y1, x2, y2));
      for (const [qx, qy, qr] of pts) best = Math.max(best, qr - Math.hypot(x - qx, y - qy));
      depth[r].push(best + (hash(c, r) - 0.5) * 10);
    }
  }
  const shadeAt = (r: number, c: number): number => {
    const d = depth[r][c];
    if (d <= 0) return -1;
    if (d < 9) return 0;
    if (d > 26 && hash(c * 3, r * 7) > 0.45) return 4;
    return 1 + Math.floor(hash(c + 11, r + 5) * 3);
  };
  const runs: LandRun[] = [];
  for (let r = 0; r < rows; r++) {
    let c = 0;
    while (c < cols) {
      const shade = shadeAt(r, c);
      if (shade < 0) { c++; continue; }
      let w = 1;
      while (c + w < cols && shadeAt(r, c + w) === shade) w++;
      runs.push({ x: c * CELL, y: r * CELL, w: w * CELL, shade });
      c += w;
    }
  }
  landCache = runs;
  return runs;
};
