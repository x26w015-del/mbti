/**
 * このファイルは何か：アプリ全体で共有する「今の状態」。
 * どのファイルからでも同じオブジェクトを読み書きする。
 *
 * - state.game：育成中の子のデータ（保存される）。いないときは null
 * - state.collection：図鑑・実績・設定（保存される）
 * - ui：画面の一時的な状態（保存されない）
 */
import { TYPES } from "../data/types.js";
import { loadCollection, loadGame, writeCollection, writeGame } from "./storage.js";
import { nowMs } from "./utils.js";

export const state = {
  game: loadGame(),
  collection: loadCollection(TYPES),
};

export const ui = {
  /** シートが開いているか */
  dialogOpen: false,
  /** 開いているシートが時間を止めるものか（選択肢・会話・演出中など） */
  dialogPausesTime: false,
  /** タイトル画面が開いているか（開いている間は時間が止まる） */
  introOpen: false,
  /** 吹き出しに出しているセリフと、消える時刻 */
  speechText: "",
  speechUntil: 0,
  /** 「ねる」を押したあと、寝顔を見せておく時刻 */
  sleepAnimationUntil: 0,
  /** 通知を消すタイマー */
  notificationTimer: 0,
  /** 留守中の時間をまとめて進めている最中か（このあいだは通知や音を出さない） */
  fastForwarding: false,
  /** まとめて進めている間に起きた出来事（留守中レポート用）。記録しないときは null */
  awayEvents: null,
  /** 進化などで時間を進めるのを途中でやめる合図 */
  stopAdvancing: false,
  /** まとめて進めている間に進化したので、終わったら進化演出を出す */
  evolutionPending: false,
  /** メインループ用：前のフレームの時刻、最後に描いた時刻、最後に保存した時刻 */
  lastFrameAt: nowMs(),
  lastRenderAt: 0,
  lastSaveAt: 0,
  /** アプリが裏に回った時刻（戻ってきたときに留守中の時間を計算する） */
  hiddenAt: 0,
  /** 描き直しを減らすため、前回描いた内容を覚えておく */
  drawnPetKey: "",
  drawnPeriod: "",
  drawnBubbleKey: "",
};

/** 育成中の子を保存する（保存した現実の時刻も記録する） */
export function saveGame() {
  if (state.game) {
    state.game.savedAt = Date.now();
    writeGame(state.game);
  }
}

/** 図鑑・実績・設定を保存する */
export function saveCollection() {
  writeCollection(state.collection);
}

/** セリフの {n} を育ての親の名前に置きかえる */
export function withOwnerName(text) {
  return String(text).replace(/\{n\}/g, state.game ? state.game.ownerName : "おまえ");
}
