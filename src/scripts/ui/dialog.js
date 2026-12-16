/**
 * このファイルは何か：画面の部品をあやつる共通の道具。
 * 下から出るシートの開け閉め、上から出る通知、吹き出しのセリフ、小さな演出、コピーなど。
 */
import { playSound } from "../audio.js";
import { state, ui, withOwnerName } from "../core/state.js";
import { escapeHtml, findElement, nowMs } from "../core/utils.js";
import { BABY_COLOR, currentLook, petSvg } from "../art/pet.js";
import { showDeathCertificate } from "../screens/result.js";
import { renderScreen } from "./render.js";

/** シートの背景（暗い幕）と、シート本体 */
export const dialogOverlay = findElement("#ov");
export const dialogCard = findElement("#ovc");

/**
 * シートを開く。中身の HTML を差しかえる。
 * 各画面は、開いたあとで dialogCard.onclick にクリックの処理を入れる。
 * @param options locked=×ボタンなし・外をタップしても閉じない、pausesTime=開いている間は時間を止める
 */
export function openDialog(html, options = {}) {
  const closeButton = options.locked
    ? ""
    : '<button class="x" data-close aria-label="閉じる">×</button>';
  dialogCard.innerHTML = closeButton + html;
  dialogCard.dataset.lock = options.locked ? "1" : "";
  dialogOverlay.hidden = false;
  ui.dialogOpen = true;
  ui.dialogPausesTime = !!options.pausesTime;
  dialogCard.scrollTop = 0;
  dialogCard.onclick = null;
}

/**
 * シートを閉じる。
 * 死んでいるのにシートが閉じたら（図鑑を見たあとなど）、少し待って死亡診断書をまた出す。
 */
export function closeDialog() {
  dialogOverlay.hidden = true;
  ui.dialogOpen = false;
  ui.dialogPausesTime = false;
  ui.lastFrameAt = nowMs();
  const game = state.game;
  if (game && game.deathCause && !ui.introOpen) {
    setTimeout(() => {
      if (!ui.dialogOpen && state.game && state.game.deathCause && !ui.introOpen) {
        showDeathCertificate(false, true);
      }
    }, 60);
  }
}

// ×ボタン、またはシートの外（暗い幕）をタップしたら閉じる
dialogOverlay.addEventListener("click", (event) => {
  const tappedClose = event.target.closest("[data-close]");
  const tappedOutside = event.target === dialogOverlay && dialogCard.dataset.lock !== "1";
  if (tappedClose || tappedOutside) closeDialog();
});

/**
 * 上から通知を出す（3.8秒で引っこむ）。
 * @param options kind="ach" で実績用の見た目、title=小さい見出し、opensEvent=タップで会話をひらく
 */
export function notify(text, options = {}) {
  const notification = findElement("#notif");
  const trophyIcon =
    '<svg viewBox="0 0 24 24"><path d="M7 3h10v4a5 5 0 0 1-10 0Z M9 14h6v3H9Z M7 20h10v2H7Z" fill="#1a1033"/></svg>';
  findElement("#nic").innerHTML =
    options.kind === "ach"
      ? trophyIcon
      : state.game
        ? petSvg(...currentLook(), { stage: state.game.stage })
        : petSvg(BABY_COLOR, null, "flat", { stage: 0 });
  findElement("#nti").textContent = options.title || "お前のせいでMBTI";
  findElement("#ntx").textContent = withOwnerName(text);
  notification.className = "notif show " + (options.kind || "");
  notification.dataset.ev = options.opensEvent ? "1" : "";
  clearTimeout(ui.notificationTimer);
  ui.notificationTimer = setTimeout(() => notification.classList.remove("show"), 3800);
}

/** ぷにの吹き出しにセリフを出す（ms ミリ秒だけ表示） */
export function say(text, ms = 3200) {
  ui.speechText = withOwnerName(text);
  ui.speechUntil = nowMs() + ms;
  ui.drawnBubbleKey = "";
}

/** 液晶の上にふわっと消える小さな文字を出す（「潤った」など） */
export function floatText(text) {
  const element = document.createElement("div");
  element.className = "pop";
  element.textContent = text;
  element.style.left = 24 + Math.random() * 44 + "%";
  findElement("#fx").appendChild(element);
  setTimeout(() => element.remove(), 1500);
}

/** ぷにをぴょんと跳ねさせる */
export function bouncePet() {
  const pet = findElement("#pet");
  pet.classList.remove("happy");
  void pet.offsetWidth; // クラスを付け直してもアニメーションが最初から再生されるように、一度描き直させる
  pet.classList.add("happy");
  setTimeout(() => pet.classList.remove("happy"), 520);
}

/** 液晶の中に、粘土のかけらを18個飛び散らせる（死亡・進化のとき） */
export function burstParticles(color) {
  const screen = findElement("#lcd");
  for (let i = 0; i < 18; i++) {
    const particle = document.createElement("i");
    particle.className = "pt";
    const angle = Math.random() * Math.PI * 2;
    const distance = 50 + Math.random() * 110;
    particle.style.setProperty("--burst-x", Math.cos(angle) * distance + "px");
    particle.style.setProperty("--burst-y", Math.sin(angle) * distance - 50 + "px");
    particle.style.background = i % 3 ? color : "#fff";
    screen.appendChild(particle);
    setTimeout(() => particle.remove(), 1050);
  }
}

/**
 * 選択肢のシートを出す（ごはん・おでかけ・しゅみ）。
 * 選ぶとシートを閉じてから onChoose(番号) を呼ぶ。
 */
export function showChoiceSheet(title, options, onChoose) {
  const buttons = options
    .map(
      (option, index) =>
        `<button data-i="${index}">${escapeHtml(option.name)}<small>${escapeHtml(option.note)}</small></button>`,
    )
    .join("");
  openDialog(`<h2>${escapeHtml(title)}</h2><div class="opts">${buttons}</div>`, {
    pausesTime: true,
  });
  dialogCard.onclick = (event) => {
    const button = event.target.closest("button[data-i]");
    if (!button) return;
    closeDialog();
    onChoose(+button.dataset.i);
    renderScreen();
  };
}

/**
 * 文字をクリップボードにコピーする。
 * 使えないブラウザでは、見えない入力欄を使う古い方法でコピーする。
 * button を渡すと、そのボタンの文字を結果に変える。
 */
export async function copyText(text, button) {
  let copied = false;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch (error) {
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      copied = document.execCommand("copy");
      textarea.remove();
    } catch (fallbackError) {}
  }
  if (button) {
    button.textContent = copied ? "コピーした！" : "コピーできなかった…";
    playSound(copied ? "pop" : "refuse");
  }
}
