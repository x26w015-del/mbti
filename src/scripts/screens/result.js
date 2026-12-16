/**
 * このファイルは何か：進化と死亡の画面。
 * 進化のスロット演出 → 結果カード、死亡の演出 → 死亡診断書、そして二世を育てる流れ。
 */
import { DEATHS } from "../data/deaths.js";
import { TYPES } from "../data/types.js";
import { playSound, vibrate } from "../audio.js";
import { TOMB_SVG, currentLook, petSvg } from "../art/pet.js";
import { addHistory, createGame } from "../core/engine.js";
import { applyLetters, highlightReasons, worstHistoryEntry } from "../core/personality.js";
import { saveGame, state, ui, withOwnerName } from "../core/state.js";
import { deleteGame } from "../core/storage.js";
import { dayNumberOf, describeMoment } from "../core/time.js";
import { clamp, escapeHtml, findElement } from "../core/utils.js";
import {
  bouncePet,
  burstParticles,
  closeDialog,
  copyText,
  notify,
  openDialog,
  say,
} from "../ui/dialog.js";
import { forceRedraw, renderScreen } from "../ui/render.js";
import { showCollection, showCompatibility, showProfile } from "./collection.js";
import { showIntro } from "./intro.js";
import { showShareDialog } from "./share.js";

/** 進化結果をSNSに貼るための文 */
export function evolutionShareText() {
  const game = state.game;
  const type = TYPES[game.mbtiType];
  return `【お前のせいで${game.mbtiType}】\n${game.ownerName}の育て方のせいで「${game.mbtiType}（${type.title}）」通称『${type.nickname}』に育ちました。\n口ぐせ「${withOwnerName(type.lines[0])}」\n#お前のせいでMBTI`;
}

/** 死亡をSNSに貼るための文 */
export function deathShareText() {
  const game = state.game;
  const death = DEATHS[game.deathCause];
  const worst = worstHistoryEntry();
  const typePart = game.mbtiType ? game.mbtiType + "の" : "";
  const worstPart = worst ? "一番ひどかった育成：" + worst.text + "\n" : "";
  return `【訃報】${game.ownerName}に育てられた${typePart}${game.petName}、${dayNumberOf(game.clock)}日目に死亡。\n死因：${death.title}\n${worstPart}#お前のせいでMBTI`;
}

/**
 * 4つの軸のバー。真ん中が50%で、1点につき4%ずつ左右に伸びる（端は6〜94%で止める）。
 * 強いほうの文字を色付きにする。
 */
function axesHtml() {
  const scores = state.game.axisScores;
  const rows = [
    ["E", "I", scores.E],
    ["S", "N", scores.S],
    ["T", "F", scores.T],
    ["J", "P", scores.J],
  ].map(
    ([plus, minus, score]) =>
      `<div class="ax"><b class="${score >= 0 ? "on" : ""}">${plus}</b><div class="tr"><i style="width:${clamp(50 + score * 4, 6, 94)}%"></i></div><b class="${score < 0 ? "on" : ""}">${minus}</b></div>`,
  );
  return `<div class="axes">${rows.join("")}</div>`;
}

/** 進化のスロット演出の時間（ミリ秒） */
const REEL_FIRST_STOP = 1200;
const REEL_INTERVAL = 650;
const REVEAL_DELAY = REEL_FIRST_STOP + 3 * REEL_INTERVAL + 1900;

/**
 * 進化の演出：4つのリールが回り、E/I・S/N・T/F・J/P の順に1文字ずつ止まる。
 * 最後に二つ名を出してから結果カードを開く。演出中は時間を止める。
 */
export function playEvolution() {
  const game = state.game;
  ui.dialogOpen = true;
  ui.dialogPausesTime = true;
  findElement("#pet").classList.add("morph");
  vibrate([60, 40, 60]);
  const slot = document.createElement("div");
  slot.className = "slot";
  slot.innerHTML =
    '<p>ドゥルルルル……</p><div class="reels">' +
    [0, 1, 2, 3].map((i) => `<div class="reel spin" data-r="${i}"><span>?</span></div>`).join("") +
    '</div><p class="slp">お前のせいで決まる人格は…</p>';
  findElement("#lcd").appendChild(slot);

  // 回っている間は、それぞれの軸の2文字をランダムに切りかえて見せる
  const axisLetters = ["EI", "SN", "TF", "JP"];
  const spinTimer = setInterval(() => {
    playSound("reelTick");
    slot.querySelectorAll(".reel.spin span").forEach((letter) => {
      const reelIndex = +letter.parentNode.dataset.r;
      letter.textContent = axisLetters[reelIndex][Math.random() < 0.5 ? 0 : 1];
    });
  }, 70);

  [0, 1, 2, 3].forEach((reelIndex) =>
    setTimeout(
      () => {
        const reel = slot.querySelector(`[data-r="${reelIndex}"]`);
        reel.classList.remove("spin");
        reel.classList.add("stop");
        reel.firstChild.textContent = game.mbtiType[reelIndex];
        playSound("reelStop");
        vibrate(30);
        if (reelIndex === 3) {
          clearInterval(spinTimer);
          setTimeout(() => {
            slot.querySelector(".slp").textContent = `「${TYPES[game.mbtiType].nickname}」！！`;
            playSound("evolve");
            findElement("#lcd").classList.add("flash");
          }, 300);
        }
      },
      REEL_FIRST_STOP + reelIndex * REEL_INTERVAL,
    ),
  );

  setTimeout(() => {
    slot.remove();
    findElement("#lcd").classList.remove("flash");
    findElement("#pet").classList.remove("morph");
    forceRedraw();
    renderScreen();
    bouncePet();
    burstParticles(TYPES[game.mbtiType].color);
    setTimeout(() => {
      ui.dialogOpen = false;
      ui.dialogPausesTime = false;
      showResult();
    }, 1300);
  }, REVEAL_DELAY);
}

/** 進化の結果カード */
export function showResult() {
  const game = state.game;
  const type = TYPES[game.mbtiType];
  const reasons = highlightReasons(game.mbtiType)
    .map(
      (entry) => `<li><b>${escapeHtml(describeMoment(entry.at))}</b>${escapeHtml(entry.text)}</li>`,
    )
    .join("");
  const parentNote = game.parentType ? "（親：" + game.parentType + "）" : "";
  openDialog(
    `<div class="res" style="--type-color:${type.color}"><p class="pre">${escapeHtml(game.ownerName)}の育て方のせいで</p><div class="code">${game.mbtiType}</div>${petSvg(type.color, type.accessory, type.face)}<p class="nick">${escapeHtml(type.title)}／${escapeHtml(type.nickname)}</p><p>「${escapeHtml(withOwnerName(type.lines[0]))}」</p></div>
  ${axesHtml()}
  <h3>お前のせいでこうなった理由</h3><ol class="hl">${reasons}</ol>
  <div class="btns"><button class="b p" id="shImg">画像でシェア</button><button class="b" id="shTxt">テキストでコピー</button></div>
  <div class="btns"><button class="b" id="cmp">友だちと相性診断</button><button class="b" id="prof">取扱説明書</button></div>
  <div class="btns"><button class="b g" id="keep">このまま一緒に暮らす</button><button class="b g" id="gen">二世を育てる</button></div>
  <p class="small">性格図鑑 ${state.collection.discoveredTypes.length}/16 ・ 第${game.generation}世代${parentNote}</p>`,
    { pausesTime: true },
  );
  findElement("#shImg").onclick = () => showShareDialog("evo");
  findElement("#shTxt").onclick = (event) => copyText(evolutionShareText(), event.currentTarget);
  findElement("#cmp").onclick = () => showCompatibility(game.mbtiType);
  findElement("#prof").onclick = () => showProfile(game.mbtiType, showResult);
  findElement("#keep").onclick = () => {
    closeDialog();
    say(TYPES[game.mbtiType].lines[1]);
  };
  findElement("#gen").onclick = startNextGeneration;
}

/** 死んだ瞬間の演出（かけらが飛び散る）。少し待ってから死亡診断書を出す */
export function playDeathEffect() {
  ui.dialogOpen = true;
  ui.dialogPausesTime = true;
  const [color] = currentLook();
  playSound("explosion");
  vibrate([200, 100, 400]);
  burstParticles(color);
  setTimeout(() => {
    forceRedraw();
    renderScreen();
  }, 300);
  setTimeout(() => {
    ui.dialogOpen = false;
    ui.dialogPausesTime = false;
    showDeathCertificate();
  }, 2600);
}

/**
 * 死亡診断書。
 * @param diedWhileAway 留守中に死んでいたとき true（見出しが変わる）
 * @param quiet true なら音とバイブを出さない（図鑑から戻ったときなど）
 */
export function showDeathCertificate(diedWhileAway, quiet) {
  const game = state.game;
  const death = DEATHS[game.deathCause];
  const worst = worstHistoryEntry();
  if (!quiet) {
    playSound("death");
    vibrate([200, 100, 400]);
  }
  forceRedraw();
  renderScreen();
  const typeNote = game.mbtiType ? "（" + game.mbtiType + "）" : "";
  const worstRow = worst
    ? `<dt>一番ひどかった</dt><dd>${escapeHtml(describeMoment(worst.at) + " " + worst.text)}</dd>`
    : "";
  openDialog(
    `<div class="cert"><p class="pre">${diedWhileAway ? "あなたが留守のあいだに…" : "死 亡 診 断 書"}</p>${TOMB_SVG}<h2 style="padding:0">死因：${escapeHtml(death.title)}</h2><p>${escapeHtml(death.description)}</p></div>
  <dl class="dl"><dt>享年</dt><dd>${dayNumberOf(game.clock)}日目</dd><dt>名前</dt><dd>${escapeHtml(game.petName)}${typeNote}</dd><dt>育ての親</dt><dd>${escapeHtml(game.ownerName)}</dd>${worstRow}</dl>
  <div class="btns"><button class="b p" id="shImg">画像でシェア</button><button class="b" id="shTxt">テキストでコピー</button></div>
  <p class="small">死因図鑑 ${state.collection.discoveredDeaths.length}/9${death.hidden ? " ・ 隠し死因を発見！" : ""}</p>
  <div class="btns"><button class="b g" id="again">もう一回育てる</button><button class="b" id="dx">図鑑を見る</button></div>`,
    { locked: true },
  );
  findElement("#shImg").onclick = () => showShareDialog("death");
  findElement("#shTxt").onclick = (event) => copyText(deathShareText(), event.currentTarget);
  findElement("#again").onclick = () => {
    deleteGame();
    const ownerName = game.ownerName;
    const timeMode = game.timeMode;
    const petName = game.petBaseName || "ぷに";
    state.game = null;
    closeDialog();
    showIntro(1, ownerName, timeMode, petName);
  };
  findElement("#dx").onclick = () =>
    showCollection("death", () => showDeathCertificate(diedWhileAway, true));
}

/**
 * 二世を育てる。親と同じ名前に「二世」などがつき、
 * 親のタイプの方向に最初から2点ずつ性格が傾いた状態で生まれる。
 */
export function startNextGeneration() {
  const parent = state.game;
  state.game = createGame({
    ownerName: parent.ownerName,
    petName: parent.petBaseName || "ぷに",
    generation: parent.generation + 1,
    parentType: parent.mbtiType,
    timeMode: parent.timeMode,
  });
  state.game.timeScale = parent.timeScale;
  applyLetters(parent.mbtiType, 2);
  addHistory(`親（${parent.mbtiType}）の性格を受け継いだ`, 1, parent.mbtiType);
  saveGame();
  closeDialog();
  forceRedraw({ room: true });
  renderScreen();
  notify(`${state.game.petName}が生まれた`, { title: "第" + state.game.generation + "世代" });
  playSound("achievement");
  setTimeout(() => say("……パパ？ママ？", 4000), 400);
}
