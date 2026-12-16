/**
 * このファイルは何か：タイトル画面と、はじめて育てるときの名前・時間の流れの選択画面。
 *
 * 画面の順番：
 *   0 タイトル（つづきから／はじめから）
 *   1 名前を決める（あなたの名前・この子の名前）
 *   3 時間の流れを選ぶ（リアル／爆速）→ 誕生
 * （2 は以前あった「最初のひとこと」の画面。今は使っていないので番号だけ空いている）
 */
import { playSound, unlockAudio, vibrate } from "../audio.js";
import { BABY_COLOR, petSvg } from "../art/pet.js";
import { createGame } from "../core/engine.js";
import { saveGame, state, ui } from "../core/state.js";
import { BIRTH_TIME, MINUTES_PER_DAY } from "../core/time.js";
import { escapeHtml, findElement, nowMs } from "../core/utils.js";
import { notify, say } from "../ui/dialog.js";
import { forceRedraw, renderScreen } from "../ui/render.js";

/** ロゴ「お前のせいでMBTI」。1文字ずつ span で包み、順番にずらして跳ねさせる（--letter-index） */
function logoHtml() {
  const topLine = "お前のせいで"
    .split("")
    .map((character, index) => `<span style="--letter-index:${index}">${character}</span>`)
    .join("");
  const bottomLine = "MBTI"
    .split("")
    .map(
      (character, index) =>
        `<span class="m" style="--letter-index:${index + 6}">${character}</span>`,
    )
    .join("");
  return topLine + "<br>" + bottomLine;
}

/** タイトル画面（step 0）の中身 */
function titleStepHtml(logo, egg) {
  const game = state.game;
  const collection = state.collection;
  let buttons;
  if (game && !game.deathCause) {
    const progress =
      game.stage === 2
        ? game.mbtiType
        : "Day " + (Math.floor((game.clock - BIRTH_TIME) / MINUTES_PER_DAY) + 1);
    buttons = `<button class="b p" id="i0c" style="flex-direction:column;gap:0">つづきから<small style="display:block;font-weight:500;font-size:12px;opacity:.85">${escapeHtml(game.petName)}（${progress}）</small></button><button class="b" id="i0">はじめから</button>`;
  } else {
    buttons = '<button class="b p" id="i0">タップしてはじめる</button>';
  }
  const collectionNote = collection.discoveredTypes.length
    ? `<p class="small">性格図鑑 ${collection.discoveredTypes.length}/16 ・ 死因 ${collection.discoveredDeaths.length}/9</p>`
    : "";
  return `<div class="ist"><h1 class="ilogo">${logo}</h1><div class="egg">${egg}</div><p class="tag">7日で人格確定。<br>放置したら即死。</p>${buttons}${collectionNote}</div>`;
}

/** 名前を決める画面（step 1）の中身 */
function nameStepHtml(egg, ownerName, petName) {
  return `<div class="ist"><div class="egg" style="width:150px">${egg}</div><p class="tag">たまごを拾った。<br>名前を決めよう</p><label class="nl" for="iname">あなたの名前<small>この子がそう呼びます</small></label><input id="iname" maxlength="10" placeholder="例：たかし" autocomplete="off" enterkeyhint="next" value="${escapeHtml(ownerName)}"><label class="nl" for="ipname">この子の名前<small>空欄なら「ぷに」</small></label><input id="ipname" maxlength="8" placeholder="例：ぷに" autocomplete="off" enterkeyhint="done" value="${petName !== "ぷに" ? escapeHtml(petName) : ""}"><button class="b p" id="i1">この名前で決定</button></div>`;
}

/** 時間の流れを選ぶ画面（step 3）の中身 */
function modeStepHtml(egg, timeMode) {
  return `<div class="ist"><div class="egg" style="width:150px">${egg}</div><p class="tag">時間の流れを選んで</p><div class="mode"><button data-m="real" class="${timeMode !== "fast" ? "hot" : ""}">リアル<small>本当の7日間。ごはんは現実で24時間ごと。ガチ勢向け</small></button><button data-m="fast" class="${timeMode === "fast" ? "hot" : ""}">爆速<small>約1時間で7日。ごはんは8分半ごと。すぐ結果が見たい人向け</small></button></div><p class="small">あとから設定で変えられます</p></div>`;
}

/** タイトル画面を閉じて、育成画面に戻る */
function closeIntro(introElement) {
  introElement.hidden = true;
  ui.introOpen = false;
  ui.lastFrameAt = nowMs();
  forceRedraw({ room: true });
  renderScreen();
}

/**
 * タイトル画面を開く。
 * @param step 最初に出す画面（0 タイトル / 1 名前 / 3 時間の流れ）
 * @param ownerName 名前欄に最初から入れておく、あなたの名前
 * @param timeMode 最初から選んでおく時間の流れ
 * @param petName 名前欄に最初から入れておく、この子の名前
 */
export function showIntro(step = 0, ownerName = "", timeMode = "", petName = "") {
  ui.introOpen = true;
  const introElement = findElement("#intro");
  introElement.hidden = false;
  let chosenOwnerName = ownerName;
  let chosenPetName = petName || "ぷに";
  const logo = logoHtml();
  const egg = petSvg(BABY_COLOR, null, "flat", { stage: 0 });

  const showStep = (number) => {
    introElement.scrollTop = 0;
    if (number === 0) introElement.innerHTML = titleStepHtml(logo, egg);
    if (number === 1) introElement.innerHTML = nameStepHtml(egg, chosenOwnerName, chosenPetName);
    if (number === 3) introElement.innerHTML = modeStepHtml(egg, timeMode);
  };
  showStep(step);

  introElement.onclick = (event) => {
    unlockAudio();
    const button = event.target.closest("button");
    if (!button) return;
    const game = state.game;

    // つづきから
    if (button.id === "i0c") {
      playSound("select");
      vibrate(20);
      closeIntro(introElement);
      say("おかえり、{n}");
      return;
    }
    // はじめから（育成中の子がいるときは、もう一度押して確認してから）
    if (button.id === "i0" && game && !game.deathCause && !button.dataset.sure) {
      button.dataset.sure = 1;
      playSound("refuse");
      button.textContent = `ほんとに？${game.petName}とはお別れになります`;
      return;
    }
    if (button.id === "i0") {
      playSound("select");
      vibrate(20);
      if (game && !game.deathCause) {
        chosenOwnerName = chosenOwnerName || game.ownerName;
        chosenPetName = game.petBaseName || chosenPetName;
      }
      showStep(1);
      setTimeout(() => {
        const input = findElement("#iname");
        input && input.focus();
      }, 350);
      return;
    }
    // 名前を決定（空欄ならあなたは「おまえ」、この子は「ぷに」）
    if (button.id === "i1") {
      chosenOwnerName = (findElement("#iname").value.trim() || "おまえ").slice(0, 10);
      chosenPetName = (findElement("#ipname").value.trim() || "ぷに").slice(0, 8);
      playSound("select");
      showStep(3);
      return;
    }
    // 時間の流れを選んだら誕生
    if (button.dataset.m) {
      state.game = createGame({
        ownerName: chosenOwnerName,
        petName: chosenPetName,
        timeMode: button.dataset.m,
      });
      saveGame();
      playSound("achievement");
      vibrate([30, 30, 60]);
      closeIntro(introElement);
      notify(`${state.game.petName}が生まれた！`, { title: "お前のせいでMBTI" });
      setTimeout(() => say("……", 4000), 500);
    }
  };

  // Enter キー：あなたの名前 → この子の名前 → 決定 の順に進む
  introElement.onkeydown = (event) => {
    if (event.key !== "Enter") return;
    if (event.target.id === "iname") findElement("#ipname").focus();
    else if (event.target.id === "ipname") findElement("#i1").click();
  };
}
