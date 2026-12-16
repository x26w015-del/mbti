/**
 * このファイルは何か：ぷに（キャラクター）とお墓の絵を SVG の文字列で作る。
 * 画像ファイルは使わず、色・表情・小物を組み合わせてその場で描いている。
 */
import { TYPES } from "../data/types.js";
import { mbtiCode } from "../core/personality.js";
import { state } from "../core/state.js";

/** 2つの色（#rrggbb）を ratio の割合で混ぜる。ratio=0 で color1、1 で color2 */
export function mixColors(color1, color2, ratio) {
  const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const rgb1 = toRgb(color1);
  const rgb2 = toRgb(color2);
  return (
    "#" +
    rgb1
      .map((value, i) =>
        Math.round(value + (rgb2[i] - value) * ratio)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}

/** 口の形 */
const MOUTHS = {
  flat: '<path d="M92 141h16"/>',
  smug: '<path d="M89 140q12 7 23-5"/>',
  grin: '<path d="M84 136q16 19 32 0z" fill="#222"/>',
  soft: '<path d="M94 138q6 6 12 0"/>',
  open: '<ellipse cx="100" cy="142" rx="7" ry="9" fill="#222"/>',
  sad: '<path d="M90 145q10-9 20 0"/>',
};

/** キラキラ（ENFP）の形 */
const SPARKLE_PATH = "M0-10L3-3L10 0L3 3L0 10L-3 3L-10 0L-3-3Z";

/** 進化後の小物。キーは data/types.js の accessory */
const ACCESSORIES = {
  glasses:
    '<g fill="none" stroke="#222" stroke-width="4"><circle cx="80" cy="118" r="15"/><circle cx="120" cy="118" r="15"/><path d="M95 118h10"/></g>',
  shades:
    '<rect x="62" y="107" width="34" height="20" rx="7" fill="#111"/><rect x="104" y="107" width="34" height="20" rx="7" fill="#111"/><path d="M96 113h8" stroke="#111" stroke-width="4"/><path d="M68 111h10" stroke="#fff" stroke-width="3" opacity=".6"/>',
  crown:
    '<path d="M70 64L74 32L87 50L100 26L113 50L126 32L130 64Z" fill="#ffd21a" stroke="#b8860b" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="52" r="5" fill="#e03a3a"/>',
  ahoge:
    '<path d="M100 58C94 38 118 36 108 18" stroke="rgba(0,0,0,.55)" stroke-width="5" fill="none" stroke-linecap="round"/>',
  horns: '<path d="M66 74L58 40L84 62ZM134 74L142 40L116 62Z" fill="#b71c1c"/>',
  halo: '<ellipse cx="100" cy="36" rx="30" ry="8" fill="none" stroke="#ffd21a" stroke-width="5"/>',
  flower:
    '<g transform="translate(142 66)">' +
    [0, 72, 144, 216, 288]
      .map((angle) => `<circle cx="0" cy="-9" r="7" fill="#fff" transform="rotate(${angle})"/>`)
      .join("") +
    '<circle r="6" fill="#ffd21a"/></g>',
  star: '<path transform="translate(142 58) scale(1.7)" d="M0-10L2.9-4 9.5-3.1 4.7 1.5 5.9 8.1 0 5-5.9 8.1-4.7 1.5-9.5-3.1-2.9-4Z" fill="#ffd21a" stroke="#b8860b" stroke-width="1.2"/>',
  sparkle: [
    [34, 72, 1.3],
    [168, 84, 1],
    [152, 38, 1.5],
  ]
    .map(
      ([x, y, scale]) =>
        `<path d="${SPARKLE_PATH}" transform="translate(${x} ${y}) scale(${scale})" fill="#fff" stroke="#ffb31a" stroke-width="1.5"/>`,
    )
    .join(""),
  tie: '<path d="M94 152h12l-2 6h-8zM96 158h8l6 16-10 7-10-7z" fill="#c62828"/>',
  bandana:
    '<path d="M50 88C66 50 134 50 150 88Z" fill="#d93838"/><g fill="#fff"><circle cx="80" cy="72" r="3"/><circle cx="100" cy="64" r="3"/><circle cx="120" cy="72" r="3"/></g><path d="M148 84l16-6-6 16z" fill="#d93838"/>',
  headband:
    '<rect x="32" y="84" width="136" height="13" rx="6" fill="#fff" stroke="#d93838" stroke-width="3"/><circle cx="100" cy="90.5" r="5" fill="#d93838"/>',
  phone:
    '<rect x="150" y="118" width="26" height="42" rx="5" fill="#222"/><rect x="154" y="123" width="18" height="28" rx="2" fill="#7fd3ff"/>',
  cap: '<path d="M58 84C60 46 140 46 142 84Z" fill="#333"/><path d="M118 80h46q6 6-4 9h-42z" fill="#222"/>',
  beret:
    '<ellipse cx="94" cy="62" rx="46" ry="14" fill="#b22222" transform="rotate(-10 94 62)"/><circle cx="96" cy="47" r="4" fill="#b22222"/>',
  party:
    '<path d="M82 64L104 8L126 64Z" fill="#ffd21a"/><path d="M90 44l26 8M96 28l14 5" stroke="#2b50ff" stroke-width="5"/><circle cx="104" cy="8" r="7" fill="#2b50ff"/>',
};

/** グラデーションの ID が画面内でかぶらないように、描くたびに番号を進める */
let gradientCounter = 0;

/**
 * ぷにの SVG を作る。
 * @param color 体の色
 * @param accessory 小物のキー（進化後だけ描く）
 * @param face 口の形のキー
 * @param options stage=成長段階（0たまご・1思春期・2完全体）、sleep=寝顔、dirty=カビとにおい
 */
export function petSvg(color, accessory, face, options = {}) {
  const stage = options.stage ?? 2;
  const eyes = options.sleep
    ? '<path d="M70 118q10 8 20 0M110 118q10 8 20 0" stroke="#222" stroke-width="4" fill="none" stroke-linecap="round"/>'
    : stage === 0
      ? '<circle cx="80" cy="118" r="4" fill="#222"/><circle cx="120" cy="118" r="4" fill="#222"/>'
      : '<circle cx="80" cy="118" r="7" fill="#222"/><circle cx="120" cy="118" r="7" fill="#222"/><circle cx="82.5" cy="115" r="2.4" fill="#fff"/><circle cx="122.5" cy="115" r="2.4" fill="#fff"/>';
  const mouthShape = MOUTHS[options.sleep ? "flat" : face] || MOUTHS.flat;
  const mouth = `<g stroke="#222" stroke-width="4" fill="none" stroke-linecap="round">${mouthShape}</g>`;
  const cheeks =
    stage > 0
      ? '<ellipse cx="64" cy="134" rx="9" ry="5" fill="#ff7aa8" opacity=".55"/><ellipse cx="136" cy="134" rx="9" ry="5" fill="#ff7aa8" opacity=".55"/>'
      : "";
  const dirt = options.dirty
    ? '<g fill="#6b8f3a" opacity=".85"><circle cx="58" cy="150" r="7"/><circle cx="140" cy="100" r="5"/><circle cx="120" cy="160" r="6"/><circle cx="72" cy="88" r="4"/></g><g stroke="#6b8f3a" stroke-width="3" fill="none" opacity=".8"><path d="M60 50q-6-8 0-16t0-16"/><path d="M140 50q6-8 0-16t0-16"/></g>'
    : "";
  const accessoryShape = stage === 2 && ACCESSORIES[accessory] ? ACCESSORIES[accessory] : "";
  const gradientId = "cg" + ++gradientCounter;
  const lightColor = mixColors(color, "#ffffff", 0.55);
  const darkColor = mixColors(color, "#2a1438", 0.22);
  // .sh は床の影、.bd は体。跳ねるアニメーションは .bd にだけかけるので、影は床に残る
  return (
    '<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<ellipse class="sh" cx="100" cy="183" rx="64" ry="9" fill="rgba(60,20,60,.16)"/>' +
    '<g class="bd">' +
    `<defs><radialGradient id="${gradientId}" cx=".36" cy=".3" r=".85">` +
    `<stop offset="0" stop-color="${lightColor}"/><stop offset=".55" stop-color="${color}"/>` +
    `<stop offset="1" stop-color="${darkColor}"/></radialGradient></defs>` +
    '<path d="M28 146C28 92 58 56 100 56C142 56 172 92 172 146C172 168 142 176 100 176C58 176 28 168 28 146Z"' +
    ` fill="url(#${gradientId})"/>` +
    '<ellipse cx="70" cy="84" rx="20" ry="11" fill="#fff" opacity=".6" transform="rotate(-28 70 84)"/>' +
    '<circle cx="96" cy="70" r="4" fill="#fff" opacity=".65"/>' +
    `${cheeks}${eyes}${mouth}${dirt}${accessoryShape}</g></svg>`
  );
}

/** お墓の SVG（死んだあとに液晶と診断書に出る） */
export const TOMB_SVG =
  '<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
  '<ellipse cx="100" cy="182" rx="70" ry="9" fill="rgba(0,0,0,.2)"/>' +
  '<defs><radialGradient id="tbg" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="#e6e8ec"/>' +
  '<stop offset=".6" stop-color="#a9aeb6"/><stop offset="1" stop-color="#7f858f"/></radialGradient></defs>' +
  '<path d="M52 180V86a48 48 0 0 1 96 0v94Z" fill="url(#tbg)"/>' +
  '<ellipse cx="78" cy="72" rx="13" ry="7" fill="#fff" opacity=".6" transform="rotate(-30 78 72)"/>' +
  '<text x="100" y="118" text-anchor="middle" font-size="26" font-family="DotGothic16,monospace" fill="#333">R.I.P</text>' +
  '<path d="M80 140h40M100 128v26" stroke="#555" stroke-width="5"/>' +
  '<g fill="#7cc46b"><rect x="44" y="172" width="10" height="8"/><rect x="146" y="170" width="8" height="10"/></g>' +
  "</svg>";

/** たまご期の体の色（性格が出る前の、ほぼ白） */
export const BABY_COLOR = "#f4f4f0";

/**
 * 今のぷにの見た目 [体の色, 小物, 口の形] を決める。
 * 思春期は「今の性格だとなりそうなタイプ」の色を38%だけ混ぜて、少しずつ色づかせる。
 * ストレスが高いと悲しい顔になる。
 */
export function currentLook() {
  const game = state.game;
  if (game.stage === 2) {
    const type = TYPES[game.mbtiType];
    return [type.color, type.accessory, game.stress > 70 ? "sad" : type.face];
  }
  if (game.stage === 1) {
    return [
      mixColors(BABY_COLOR, TYPES[mbtiCode()].color, 0.38),
      null,
      game.stress > 60 ? "sad" : "soft",
    ];
  }
  return [BABY_COLOR, null, game.stress > 60 ? "sad" : "flat"];
}
