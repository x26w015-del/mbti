/**
 * このファイルは何か：液晶の中の部屋の絵を SVG の文字列で作る。
 * 時間帯（朝・昼・夕方・夜・深夜）で、空の色・太陽や月・照明が変わる。
 */
import { ROOM_PALETTES } from "../data/periods.js";

/** 夜の星の位置 */
const STAR_POSITIONS = [
  [206, 48],
  [232, 70],
  [248, 40],
  [214, 92],
  [280, 96],
  [240, 104],
];

/** 窓の中の太陽・月・星 */
function skyObjects(period, colors) {
  if (period === "morning") return '<circle cx="220" cy="98" r="13" fill="#ffd34d"/>';
  if (period === "day") return '<circle cx="265" cy="57" r="14" fill="#fff3a6"/>';
  if (period === "evening") return '<circle cx="241" cy="105" r="16" fill="#ff5a2e"/>';
  // 夜と深夜：空と同じ色の円を少しずらして重ね、三日月に見せる
  const moon =
    '<g shape-rendering="auto"><circle cx="268" cy="56" r="11" fill="#fff6c8"/>' +
    `<circle cx="274" cy="51" r="10" fill="${colors.skyTop}"/></g>`;
  const stars = STAR_POSITIONS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="#fff"/>`);
  return moon + stars.join("");
}

/** 部屋の SVG を作る（period は time.js の periodOf の値） */
export function roomSvg(period) {
  const colors = ROOM_PALETTES[period];
  const isDark = period === "night" || period === "late";
  const outline = colors.outline;

  let wallStripes = "";
  for (let x = 8; x < 320; x += 20) {
    wallStripes += `<rect x="${x}" y="0" width="8" height="214" fill="${colors.wallStripe}"/>`;
  }
  let floorLines = "";
  for (let y = 230; y < 300; y += 14) {
    floorLines += `<rect x="0" y="${y}" width="320" height="2" fill="${colors.floorLine}"/>`;
  }
  const clouds =
    period === "late"
      ? ""
      : `<g class="cl" fill="#fff" opacity="${isDark ? 0.25 : 0.9}"><ellipse cx="217" cy="64" rx="18" ry="6"/><ellipse cx="217" cy="58" rx="10" ry="6"/><ellipse cx="264" cy="83" rx="15" ry="5"/><ellipse cx="263" cy="78" rx="8" ry="5"/></g>`;
  // 夜はスタンドライトをつける
  const lamp = isDark
    ? '<circle cx="40" cy="170" r="80" fill="url(#lg)" shape-rendering="auto"/>' +
      `<rect x="37" y="176" width="6" height="40" fill="${outline}"/>` +
      '<rect x="24" y="160" width="32" height="18" fill="#ffd98a"/>' +
      `<rect x="28" y="214" width="24" height="5" fill="${outline}"/>`
    : "";
  // 深夜はパソコンの画面が光っている
  const computer =
    period === "late"
      ? `<rect x="250" y="176" width="46" height="34" fill="${outline}"/>` +
        '<rect x="254" y="180" width="38" height="24" fill="#5ff6ff" opacity=".85"/>' +
        `<rect x="268" y="210" width="10" height="8" fill="${outline}"/>`
      : "";

  const svg = `<svg viewBox="0 0 320 300" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${colors.skyTop}"/><stop offset="1" stop-color="${colors.skyBottom}"/></linearGradient><clipPath id="wc"><rect x="196" y="34" width="96" height="78" rx="10"/></clipPath><linearGradient id="fg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity=".08"/></linearGradient><radialGradient id="lg"><stop offset="0" stop-color="#ffd98a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient></defs>
<rect width="320" height="300" fill="${colors.wall}"/>${wallStripes}
<g clip-path="url(#wc)"><rect x="196" y="34" width="96" height="78" fill="url(#sk)"/>${skyObjects(period, colors)}${clouds}</g>
<rect x="194" y="32" width="100" height="82" rx="12" fill="none" stroke="${outline}" stroke-width="5"/><rect x="242" y="34" width="4" height="78" fill="${outline}"/><rect x="196" y="71" width="96" height="4" fill="${outline}"/><rect x="188" y="114" width="112" height="7" fill="${outline}"/>
<rect x="182" y="26" width="14" height="96" fill="#ff86b3"/><rect x="292" y="26" width="14" height="96" fill="#ff86b3"/><rect x="178" y="22" width="132" height="6" fill="${outline}"/>
<rect x="28" y="34" width="56" height="70" fill="#fff" stroke="${outline}" stroke-width="4"/><rect x="36" y="42" width="40" height="30" fill="#2b50ff"/><rect x="44" y="50" width="10" height="10" fill="#ffe94a"/><rect x="58" y="54" width="12" height="12" fill="#ff4d8d"/><rect x="36" y="78" width="40" height="5" fill="${outline}"/><rect x="36" y="88" width="26" height="5" fill="${outline}"/>
<rect x="20" y="150" width="96" height="7" fill="${outline}"/><rect x="26" y="126" width="9" height="24" fill="#e03a3a"/><rect x="36" y="130" width="9" height="20" fill="#2b50ff"/><rect x="46" y="124" width="8" height="26" fill="#ffb31a"/>
<rect x="84" y="138" width="20" height="12" fill="#c26a3a"/><rect x="88" y="120" width="5" height="18" fill="#3fae5a"/><rect x="80" y="124" width="10" height="5" fill="#3fae5a"/><rect x="94" y="116" width="10" height="5" fill="#3fae5a"/><rect x="92" y="128" width="12" height="4" fill="#3fae5a"/>
<rect x="0" y="210" width="320" height="8" fill="${outline}"/><rect x="0" y="218" width="320" height="82" fill="${colors.floor}"/>${floorLines}<rect x="0" y="218" width="320" height="82" fill="url(#fg)"/>
<ellipse cx="160" cy="264" rx="104" ry="15" fill="#ff9ec4" opacity=".8"/><ellipse cx="160" cy="262" rx="78" ry="9" fill="#ffc2da" opacity=".8"/>
${lamp}
${computer}
</svg>`;
  // 角の丸みを指定していない四角は、全部少しだけ丸める（粘土っぽく見せるため）
  return svg.replace(/<rect (?![^>]*rx=)/g, '<rect rx="3" ');
}
