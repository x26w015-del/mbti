/**
 * このファイルは何か：性格（MBTI）の採点。
 *
 * 性格は4つの軸のスコアで持っている（axisScores）。
 *   E（＋）⇔ I（−）、S（＋）⇔ N（−）、T（＋）⇔ F（−）、J（＋）⇔ P（−）
 * 選択肢を選ぶたびに、その文字の方向へ点が動く。7日目にプラスかマイナスかで4文字が決まる。
 */
import { state } from "./state.js";

/** 4つの軸。左がプラス側、右がマイナス側 */
export const AXES = [
  ["E", "I"],
  ["S", "N"],
  ["T", "F"],
  ["J", "P"],
];

/** 文字 → [スコアを入れる軸のキー, 動かす向き] */
const LETTER_TO_AXIS = {
  E: ["E", 1],
  I: ["E", -1],
  S: ["S", 1],
  N: ["S", -1],
  T: ["T", 1],
  F: ["T", -1],
  J: ["J", 1],
  P: ["J", -1],
};

/** 文字列（例："SJ"）の各文字の方向へ、weight 点ずつ性格を動かす */
export function applyLetters(letters, weight = 1) {
  for (const letter of letters) {
    const [axis, direction] = LETTER_TO_AXIS[letter];
    state.game.axisScores[axis] += direction * weight;
  }
}

/**
 * 今のスコアから4文字のタイプを決める。
 * スコアがちょうど0の軸は、生まれたときに決めた乱数（tieBreakSeed）で決める。
 * 毎回同じ答えになるように、その場で乱数を引かずに seed の各ビットを使っている。
 */
export function mbtiCode() {
  const game = state.game;
  const tieBits = Math.floor(game.tieBreakSeed * 16);
  return AXES.map(([plus, minus], index) => {
    const score = game.axisScores[plus];
    if (score > 0) return plus;
    if (score < 0) return minus;
    return (tieBits >> index) & 1 ? plus : minus;
  }).join("");
}

/** 思春期に見せる「きざし」。はっきり傾いた軸（±3以上）だけ文字を出し、残りは「?」 */
export function personalityHint() {
  return AXES.map(([plus, minus]) => {
    const score = state.game.axisScores[plus];
    if (score >= 3) return plus;
    if (score <= -3) return minus;
    return "?";
  }).join("");
}

/** いちばん強く傾いている文字（セリフ選びに使う）。同点なら先の軸を優先 */
export function dominantLetter() {
  let best = "E";
  let bestStrength = -1;
  for (const [plus, minus] of AXES) {
    const score = state.game.axisScores[plus];
    if (Math.abs(score) > bestStrength) {
      bestStrength = Math.abs(score);
      best = score >= 0 ? plus : minus;
    }
  }
  return best;
}

/**
 * 結果画面の「お前のせいでこうなった理由」を3つ選ぶ。
 * ひどさ（severity）に加えて、決まったタイプと同じ文字を含む記録を重く見る。
 * こうすると「その性格になった原因っぽい」出来事が上に来る。
 */
export function highlightReasons(type) {
  const typeLetters = new Set(type || "");
  const picked = [];
  state.game.history
    .map((entry) => {
      const matching = entry.letters
        ? [...entry.letters].filter((letter) => typeLetters.has(letter)).length
        : 0;
      return { entry, score: entry.severity + matching * 2.2 };
    })
    .filter((item) => item.score >= 2)
    .sort((a, b) => b.score - a.score)
    .forEach((item) => {
      const alreadyPicked = picked.some((entry) => entry.text === item.entry.text);
      if (picked.length < 3 && !alreadyPicked) picked.push(item.entry);
    });
  const fillers = [
    "わりと普通に育てられた（つまらない）",
    "特に事件はなかった",
    "平和すぎて逆に怖い",
  ];
  while (picked.length < 3) picked.push({ at: state.game.clock, text: fillers[picked.length] });
  return picked;
}

/** 育成の記録のうち、いちばんひどかったもの（なければ null） */
export function worstHistoryEntry() {
  return (
    state.game.history
      .filter((entry) => entry.severity >= 3)
      .sort((a, b) => b.severity - a.severity)[0] || null
  );
}
