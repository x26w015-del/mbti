/**
 * このファイルは何か：端末の localStorage への保存と読み込み。
 * サーバーには何も送らない。保存するのは次の2つだけ。
 *
 * - 育成中の子のデータ（GAME_KEY）：時計、お世話した時刻、性格のスコア、育成の記録など
 * - 図鑑・実績・設定（COLLECTION_KEY）：何回育て直しても残るもの
 *
 * 古い形式（短いキー名だった頃）のデータが見つかったら、読み込むときに今の形式へ変換する。
 */

const GAME_KEY = "omaesei_v2";
const COLLECTION_KEY = "omaesei_g2";
/** さらに古い版で、図鑑だけを別に保存していたキー */
const LEGACY_DEX_KEY = "omaesei_dex";

/** 今の保存形式のバージョン。形式を変えたら上げて、migrateGame に変換を足す */
export const GAME_VERSION = 3;

/** localStorage から JSON を読む。読めないとき（プライベートモードなど）は null */
function readJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch (error) {
    return null;
  }
}

/** localStorage に JSON で書く。書けなくてもゲームは止めない */
function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {}
}

/** localStorage から消す */
function removeKey(key) {
  try {
    localStorage.removeItem(key);
  } catch (error) {}
}

/** 古い形式（version 2）の短いキー名 → 今のキー名 */
const LEGACY_GAME_FIELDS = {
  name: "ownerName",
  gen: "generation",
  base: "petBaseName",
  pname: "petName",
  parent: "parentType",
  mode: "timeMode",
  speed: "timeScale",
  t: "clock",
  lf: "lastFedAt",
  lw: "lastWateredAt",
  lb: "lastBathedAt",
  ls: "lastSleptAt",
  meals: "recentMeals",
  st: "stress",
  ax: "axisScores",
  nextEv: "nextEventAt",
  pend: "pendingEvent",
  pendAt: "pendingSince",
  used: "usedEvents",
  stage: "stage",
  type: "mbtiType",
  dead: "deathCause",
  real: "savedAt",
  lastTalk: "lastTalkAt",
  nextIdle: "nextIdleLineAt",
  seed: "tieBreakSeed",
  ign: "ignoredCount",
  phone: "phoneAddiction",
  spoil: "spoiledLevel",
  log: "history",
  stats: "stats",
  dz: "dangerNotified",
  st80: "lastStressLogAt",
  nextHap: "nextHappeningAt",
};

/** 古い形式の育成データを今の形式に変換する（キー名を変えるだけで中身は同じ） */
export function migrateGame(saved) {
  if (!saved) return null;
  if (saved.version === GAME_VERSION) return saved;
  if (saved.v !== 2) return null;
  const game = { version: GAME_VERSION };
  for (const [oldKey, newKey] of Object.entries(LEGACY_GAME_FIELDS)) {
    if (oldKey in saved) game[newKey] = saved[oldKey];
  }
  game.history = (saved.log || []).map((entry) => ({
    at: entry.t,
    text: entry.txt,
    severity: entry.sev,
    letters: entry.l,
  }));
  if (saved.stats) {
    game.stats = { lateNightCare: saved.stats.night, gachaPulls: saved.stats.gacha };
  }
  return game;
}

/** 古い形式の図鑑・設定を今の形式に変換する */
export function migrateCollection(saved) {
  if (!saved || !("dex" in saved || "deaths" in saved || "skin" in saved)) return saved;
  const renamed = {
    dex: "discoveredTypes",
    deaths: "discoveredDeaths",
    ach: "achievements",
    skin: "shellSkin",
    mute: "muted",
    vib: "vibration",
    dev: "developerMode",
  };
  const collection = {};
  for (const [key, value] of Object.entries(saved)) collection[renamed[key] || key] = value;
  return collection;
}

/** 育成中の子のデータを読む。なければ null */
export function loadGame() {
  return migrateGame(readJson(GAME_KEY));
}

/** 育成中の子のデータを書く */
export function writeGame(game) {
  writeJson(GAME_KEY, game);
}

/** 育成中の子のデータを消す（死んだあと・育て直すとき） */
export function deleteGame() {
  removeKey(GAME_KEY);
}

/** 図鑑・実績・設定を読む。初回は初期値を返す */
export function loadCollection(knownTypes) {
  const defaults = {
    discoveredTypes: [],
    discoveredDeaths: [],
    achievements: [],
    shellSkin: "pink",
    muted: false,
    vibration: true,
    developerMode: false,
  };
  const collection = Object.assign(defaults, migrateCollection(readJson(COLLECTION_KEY)) || {});
  // さらに古い版の図鑑データがあれば取りこむ
  (readJson(LEGACY_DEX_KEY) || []).forEach((type) => {
    if (knownTypes[type] && !collection.discoveredTypes.includes(type)) {
      collection.discoveredTypes.push(type);
    }
  });
  return collection;
}

/** 図鑑・実績・設定を書く */
export function writeCollection(collection) {
  writeJson(COLLECTION_KEY, collection);
}

/** すべてのデータを消す（設定の「すべてのデータを消す」） */
export function deleteEverything() {
  removeKey(GAME_KEY);
  removeKey(COLLECTION_KEY);
}
