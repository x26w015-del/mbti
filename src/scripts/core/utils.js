/**
 * このファイルは何か：どこからでも使う小さな便利関数。
 * 画面要素の取得、HTMLのエスケープ、乱数での選択、数値の範囲制限など。
 */

/** CSSセレクタで要素を1つ探す */
export function findElement(selector, root = document) {
  return root.querySelector(selector);
}

/** 名前など、ユーザーが入力した文字をHTMLに入れても安全な形にする */
export function escapeHtml(value) {
  const replacements = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(value).replace(/[&<>"']/g, (character) => replacements[character]);
}

/** 配列からランダムに1つ選ぶ */
export function randomItem(list) {
  return list[Math.floor(Math.random() * list.length)];
}

/** value を min〜max の範囲におさめる */
export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/** 数字を2桁にそろえる（時計表示用：8 → "08"） */
export function padTwoDigits(number) {
  return String(number).padStart(2, "0");
}

/** 画面を開いてからのミリ秒（アニメーションや吹き出しの表示時間に使う） */
export function nowMs() {
  return performance.now();
}
