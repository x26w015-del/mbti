/**
 * このファイルは何か：図鑑（性格・死因・実績）、タイプのプロフィール、相性診断の画面。
 */
import { ACHIEVEMENTS } from "../data/collection.js";
import { DEATHS } from "../data/deaths.js";
import { TYPES } from "../data/types.js";
import { playSound } from "../audio.js";
import { petSvg } from "../art/pet.js";
import { unlockAchievement } from "../core/engine.js";
import { state, withOwnerName } from "../core/state.js";
import { escapeHtml, findElement } from "../core/utils.js";
import { copyText, dialogCard, openDialog } from "../ui/dialog.js";

/** 性格図鑑のマス目（16タイプ。見つけていないものはシルエット） */
function typeGridHtml() {
  const cells = Object.keys(TYPES).map((code) => {
    const type = TYPES[code];
    const found = state.collection.discoveredTypes.includes(code);
    return `<button data-ty="${code}" class="${found ? "" : "no"}">${petSvg(type.color, type.accessory, type.face)}${found ? code : "？？？？"}<small>${found ? escapeHtml(type.nickname) : "未発見"}</small></button>`;
  });
  return `<div class="dex">${cells.join("")}</div><div class="btns"><button class="b p" id="cmp2">友だちと相性診断</button></div>`;
}

/** 死因図鑑の行（見つけていない死因は伏せる） */
function deathListHtml() {
  return Object.keys(DEATHS)
    .map((cause) => {
      const death = DEATHS[cause];
      const found = state.collection.discoveredDeaths.includes(cause);
      const title = found ? escapeHtml(death.title) : death.hidden ? "隠し死因 ？？？" : "？？？";
      const description = found
        ? escapeHtml(death.description)
        : death.hidden
          ? "普通に育てていたら出会えない…"
          : "まだこの死に方はしていない";
      return `<div class="drow ${found ? "" : "no"}"><b>${title}</b><span>${description}</span></div>`;
    })
    .join("");
}

/** 実績の一覧 */
function achievementListHtml() {
  const rows = Object.keys(ACHIEVEMENTS).map((id) => {
    const unlocked = state.collection.achievements.includes(id);
    const achievement = ACHIEVEMENTS[id];
    return `<div class="${unlocked ? "" : "no"}"><i>${unlocked ? "★" : "?"}</i><span><b>${achievement.title}</b>${achievement.description}</span></div>`;
  });
  return `<div class="achl">${rows.join("")}</div>`;
}

/**
 * 図鑑を開く。
 * @param tab "type"（性格）/ "death"（死因）/ "ach"（実績）
 * @param goBack 「もどる」ボタンで戻る先（なければボタンを出さない）
 */
export function showCollection(tab = "type", goBack) {
  const collection = state.collection;
  const achievementCount = Object.keys(ACHIEVEMENTS).length;
  const tabs = [
    ["type", "性格 " + collection.discoveredTypes.length + "/16"],
    ["death", "死因 " + collection.discoveredDeaths.length + "/9"],
    ["ach", "実績 " + collection.achievements.length + "/" + achievementCount],
  ]
    .map(
      ([key, label]) =>
        `<button data-tab="${key}" class="${key === tab ? "on" : ""}">${label}</button>`,
    )
    .join("");
  const body =
    tab === "type" ? typeGridHtml() : tab === "death" ? deathListHtml() : achievementListHtml();
  const backButton = goBack
    ? '<div class="btns"><button class="b" id="bk">もどる</button></div>'
    : "";
  openDialog(`<h2>図鑑</h2><div class="tabs">${tabs}</div>${body}${backButton}`);
  dialogCard.onclick = (event) => {
    const tabButton = event.target.closest("[data-tab]");
    if (tabButton) return showCollection(tabButton.dataset.tab, goBack);
    const typeButton = event.target.closest("[data-ty]");
    if (typeButton) return showProfile(typeButton.dataset.ty, () => showCollection("type", goBack));
    if (event.target.id === "cmp2") return showCompatibility();
    if (event.target.id === "bk") goBack();
  };
}

/** タイプのプロフィール（取扱説明書・相性・セリフ再生）。まだ見つけていなければ伏せる */
export function showProfile(code, goBack) {
  const type = TYPES[code];
  const found = state.collection.discoveredTypes.includes(code);
  // 「もどる」のクリックがシート全体のクリック処理まで伝わらないように止める
  const handleBack = (event) => {
    event.stopPropagation();
    goBack();
  };
  if (!found) {
    openDialog(
      `<div class="prof"><div class="pst no" style="--type-color:#cfc9dd">${petSvg(type.color, type.accessory, type.face)}</div><h2 style="padding:0;margin-top:10px">？？？？</h2><p>まだ見ぬ性格。育てて解放しよう。</p></div><div class="btns"><button class="b" id="bk">もどる</button></div>`,
    );
    findElement("#bk").onclick = handleBack;
    return;
  }
  const typeChip = (other) =>
    `<button class="chip" data-ty="${other}" style="background:${TYPES[other].color}">${other}</button>`;
  openDialog(`<div class="prof" style="--type-color:${type.color}"><div class="pst"><div class="bubble" id="pbub">${escapeHtml(withOwnerName(type.lines[0]))}</div>${petSvg(type.color, type.accessory, type.face)}</div><div class="code" style="font-size:52px">${code}</div><p class="nick">${escapeHtml(type.title)}／${escapeHtml(type.nickname)}</p><p>${escapeHtml(type.description)}</p></div>
  <h3>取扱説明書</h3><ul class="man">${type.manual.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
  <h3>相性</h3><p>◎ ${type.bestMatches.map(typeChip).join("")}</p><p>× ${typeChip(type.worstMatch)}</p>
  <div class="btns"><button class="b p" id="talk">セリフ再生</button><button class="b" id="bk">もどる</button></div>`);
  let lineIndex = 0;
  findElement("#talk").onclick = () => {
    lineIndex = (lineIndex + 1) % type.lines.length;
    findElement("#pbub").textContent = withOwnerName(type.lines[lineIndex]);
    playSound("voice");
  };
  findElement("#bk").onclick = handleBack;
  dialogCard.onclick = (event) => {
    const chip = event.target.closest(".chip");
    if (chip) showProfile(chip.dataset.ty, goBack);
  };
}

/** 文字列から 0〜996 の数を作る（同じ組み合わせなら毎回同じ点数にするため） */
function stringHash(text) {
  let hash = 0;
  for (const character of text) hash = (hash * 31 + character.charCodeAt(0)) % 997;
  return hash;
}

/**
 * 2つのタイプの相性（%）。
 * 公式の理論ではなくネタ。相性◎の組み合わせは90%台、×は1桁〜10%台、同じタイプは50%台。
 * それ以外は、N/S が同じ・E/I が逆・T/F が同じ・J/P が逆、で加点する。
 * 毎回同じ結果になるよう、乱数ではなくタイプ名から作った数でばらつきをつけている。
 */
export function compatibilityScore(typeA, typeB) {
  const variation = stringHash([typeA, typeB].sort().join(""));
  if (TYPES[typeA].bestMatches.includes(typeB) || TYPES[typeB].bestMatches.includes(typeA)) {
    return 92 + (variation % 8);
  }
  if (TYPES[typeA].worstMatch === typeB || TYPES[typeB].worstMatch === typeA) {
    return 6 + (variation % 12);
  }
  if (typeA === typeB) return 55 + (variation % 10);
  let score = 30;
  if (typeA[1] === typeB[1]) score += 22;
  if (typeA[0] !== typeB[0]) score += 12;
  if (typeA[2] === typeB[2]) score += 10;
  if (typeA[3] !== typeB[3]) score += 8;
  return Math.min(89, score + (variation % 9));
}

/** 相性の点数に合わせたひとこと */
function compatibilityComment(score) {
  if (score >= 90) return "運命。もう結婚しな";
  if (score >= 70) return "わりとアリ。グループLINE作ろ";
  if (score >= 45) return "ふつう。可もなく不可もなく";
  if (score >= 25) return "会話が3往復で終わる";
  return "前世で何かあった";
}

/** 相性診断の画面。自分の子と友だちの子のタイプを選ぶと結果が出る */
export function showCompatibility(myType) {
  let typeA =
    myType || (state.game && state.game.mbtiType) || state.collection.discoveredTypes[0] || "INFP";
  let typeB = null;
  const typePicker = (selected, side) =>
    `<div class="pick">${Object.keys(TYPES)
      .map(
        (code) =>
          `<button data-${side}="${code}" class="${code === selected ? "on" : ""}" style="--type-color:${TYPES[code].color}">${code}</button>`,
      )
      .join("")}</div>`;
  openDialog(
    `<h2>相性診断</h2><p class="small">あなたの子</p>${typePicker(typeA, "a")}<p class="small" style="margin-top:12px">友だちの子（相手の結果を選んでね）</p>${typePicker(typeB, "b")}<div id="cres"></div>`,
  );
  const showResult = () => {
    const resultBox = findElement("#cres");
    if (!typeB) {
      resultBox.innerHTML = "";
      return;
    }
    const score = compatibilityScore(typeA, typeB);
    const a = TYPES[typeA];
    const b = TYPES[typeB];
    unlockAchievement("compat");
    const shareText = `【MBTIスライム相性診断】\n${typeA}（${a.nickname}）×${typeB}（${b.nickname}）＝相性${score}%\n「${compatibilityComment(score)}」\n#お前のせいでMBTI`;
    resultBox.innerHTML = `<div class="cres"><div class="duo">${petSvg(a.color, a.accessory, a.face)}<span class="pct">${score}%</span>${petSvg(b.color, b.accessory, b.face)}</div><p class="nick">${typeA} × ${typeB}</p><p>「${escapeHtml(compatibilityComment(score))}」</p><div class="btns"><button class="b p" id="ccp">結果をコピー</button></div></div>`;
    findElement("#ccp").onclick = (event) => copyText(shareText, event.currentTarget);
    resultBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };
  dialogCard.onclick = (event) => {
    const button = event.target.closest("[data-a],[data-b]");
    if (!button) return;
    playSound("pop");
    if (button.dataset.a) {
      typeA = button.dataset.a;
      dialogCard
        .querySelectorAll("[data-a]")
        .forEach((other) => other.classList.toggle("on", other === button));
    } else {
      typeB = button.dataset.b;
      dialogCard
        .querySelectorAll("[data-b]")
        .forEach((other) => other.classList.toggle("on", other === button));
    }
    showResult();
  };
}
