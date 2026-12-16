/**
 * このファイルは何か：設定画面と、開発者モード（テスト用）の画面。
 */
import { SKINS } from "../data/collection.js";
import { DEATHS } from "../data/deaths.js";
import { EVENTS } from "../data/events.js";
import { TYPES } from "../data/types.js";
import { playSound, vibrate } from "../audio.js";
import { addHistory, advanceTime, killPet, startEvent } from "../core/engine.js";
import { applyLetters } from "../core/personality.js";
import { saveCollection, saveGame, state, ui } from "../core/state.js";
import { deleteEverything } from "../core/storage.js";
import { BIRTH_TIME, EVOLUTION_AGE, LAST_CARE_FIELD, NEEDS } from "../core/time.js";
import { escapeHtml, randomItem } from "../core/utils.js";
import { openTalkEvent } from "../ui/actions.js";
import { closeDialog, dialogCard, openDialog } from "../ui/dialog.js";
import { applySkin, renderScreen, updateDeveloperButton, updateSoundButton } from "../ui/render.js";
import { showIntro } from "./intro.js";
import { playEvolution } from "./result.js";

/** その着せ替えがまだ選べないか（図鑑の数が足りないとき） */
function isSkinLocked(skin) {
  return skin.unlockAt && state.collection.discoveredTypes.length < skin.unlockAt;
}

/** 設定画面 */
export function showSettings() {
  const collection = state.collection;
  const game = state.game;
  const skinButtons = Object.keys(SKINS)
    .map((key) => {
      const skin = SKINS[key];
      const locked = isSkinLocked(skin);
      return `<button data-skin="${key}" class="${collection.shellSkin === key ? "on" : ""}" ${locked ? "disabled" : ""}><i class="sw" style="background:${skin.swatch}"></i><span>${skin.label}${locked ? "<small>図鑑8種で解放</small>" : ""}</span></button>`;
    })
    .join("");
  const timeModeSection =
    game && !game.deathCause
      ? `<h3>時間の流れ</h3><div class="tg"><button data-mode="real" class="${game.timeMode === "real" ? "on" : ""}">リアル<small>7日間ガチ育成</small></button><button data-mode="fast" class="${game.timeMode === "fast" ? "on" : ""}">爆速<small>約1時間で7日</small></button></div>`
      : "";
  // <claude-share> は Claude の中で開いたときだけ「共有」ボタンになる。それ以外の場所では何も表示されない
  openDialog(`<h2>設定</h2><h3>シェルを着せ替え</h3><div class="skins">${skinButtons}</div>
  <h3>サウンドと振動</h3><div class="tg"><button id="sMute" class="${collection.muted ? "" : "on"}">効果音 ${collection.muted ? "OFF" : "ON"}</button><button id="sVib" class="${collection.vibration ? "on" : ""}">バイブ ${collection.vibration ? "ON" : "OFF"}</button></div>
  ${timeModeSection}
  <h3>ホーム画面に追加</h3><p class="small">ブラウザの共有メニューから「ホーム画面に追加」を選ぶと、アプリのように全画面で起動できます。</p>
  <claude-share style="display:block;margin-top:14px"></claude-share><h3>タイトル</h3><div class="btns"><button class="b g" id="toTitle">タイトルにもどる</button></div><h3>データ</h3><div class="btns"><button class="b dz" id="wipe">すべてのデータを消す</button></div>`);

  dialogCard.onclick = (event) => {
    const skinButton = event.target.closest("[data-skin]");
    if (skinButton && !skinButton.disabled) {
      collection.shellSkin = skinButton.dataset.skin;
      saveCollection();
      applySkin();
      playSound("select");
      dialogCard
        .querySelectorAll("[data-skin]")
        .forEach((button) => button.classList.toggle("on", button === skinButton));
      return;
    }
    const modeButton = event.target.closest("[data-mode]");
    if (modeButton && state.game) {
      state.game.timeMode = modeButton.dataset.mode;
      state.game.timeScale = state.game.timeMode === "fast" ? 168 : 1;
      saveGame();
      dialogCard
        .querySelectorAll("[data-mode]")
        .forEach((button) => button.classList.toggle("on", button === modeButton));
      playSound("select");
      return;
    }
    const target = event.target;
    if (target.id === "sMute") {
      collection.muted = !collection.muted;
      saveCollection();
      updateSoundButton();
      target.textContent = "効果音 " + (collection.muted ? "OFF" : "ON");
      target.classList.toggle("on", !collection.muted);
    }
    if (target.id === "sVib") {
      collection.vibration = !collection.vibration;
      saveCollection();
      vibrate(30);
      target.textContent = "バイブ " + (collection.vibration ? "ON" : "OFF");
      target.classList.toggle("on", collection.vibration);
    }
    if (target.id === "toTitle") {
      closeDialog();
      saveGame();
      showIntro(0);
      return;
    }
    if (target.id === "wipe") {
      // 間違って押しても消えないように、2回押したときだけ消す
      if (target.dataset.sure) {
        deleteEverything();
        location.reload();
      } else {
        target.dataset.sure = 1;
        target.textContent = "ほんとに消す？もう一回タップ";
      }
    }
  };
}

/** お世話を全部すませた状態にする（開発者モードの「全回復」「7日目へ」用） */
function careForEverything() {
  const game = state.game;
  NEEDS.forEach((need) => {
    game[LAST_CARE_FIELD[need]] = game.clock;
    game.dangerNotified[need] = 0;
  });
  // 寝たばかりだと「ねむくない」と断られるので、5時間前に寝たことにする
  game.lastSleptAt = game.clock - 300;
}

/**
 * 7日目まで一気に進める（開発者モード）。
 * 6時間ずつ進めながら、毎回お世話を全部すませ、話しかけにはランダムに答える。
 */
function jumpToEvolution() {
  const game = state.game;
  ui.fastForwarding = true;
  while (game.stage < 2 && !game.deathCause) {
    careForEverything();
    game.recentMeals = [];
    game.stress = 0;
    game.phoneAddiction = 0;
    game.spoiledLevel = 0;
    if (game.pendingEvent !== null) {
      const choice = randomItem(EVENTS[game.pendingEvent].choices);
      applyLetters(choice.letters, 2);
      addHistory(`「${choice.label}」と教えこんだ`, 1, choice.letters);
      game.pendingEvent = null;
      game.nextEventAt = game.clock + 200;
    }
    advanceTime(Math.min(360, BIRTH_TIME + EVOLUTION_AGE - game.clock));
  }
  ui.fastForwarding = false;
  if (ui.evolutionPending) {
    ui.evolutionPending = false;
    playEvolution();
  }
}

/** 開発者モードの時間の速さ（1分あたり何分進むか） */
const SPEED_OPTIONS = [
  [0, "停止"],
  [1, "リアル"],
  [60, "×60"],
  [168, "×168"],
  [600, "×600"],
  [3600, "×3600"],
];

/** 開発者モードの画面（ロゴを7回連続タップで出る DEV ボタンから開く） */
export function showDeveloperPanel() {
  const speedButtons = SPEED_OPTIONS.map(
    ([scale, label]) =>
      `<button data-sp="${scale}" class="${state.game && state.game.timeScale === scale ? "on" : ""}">${label}</button>`,
  ).join("");
  const deathButtons = Object.keys(DEATHS)
    .map(
      (cause) =>
        `<button data-die="${cause}">${escapeHtml(DEATHS[cause].title.slice(0, 9))}</button>`,
    )
    .join("");
  openDialog(`<h2>開発者モード</h2><p class="small">ロゴを7回連続タップで表示／非表示</p>
  <h3>時間の速さ</h3><div class="tg wrap">${speedButtons}</div>
  <h3>時間ジャンプ</h3><div class="tg wrap"><button data-j="60">+1時間</button><button data-j="360">+6時間</button><button data-j="1440">+1日</button><button data-j="evo">7日目へ<small>自動お世話</small></button></div>
  <h3>状態</h3><div class="tg wrap"><button id="dHeal">全回復</button><button id="dEv">会話イベント</button><button id="dSt">ストレス+30</button></div>
  <h3>死因テスト</h3><div class="tg wrap">${deathButtons}</div>
  <h3>その他</h3><div class="tg wrap"><button id="dAll">図鑑を全解放</button><button id="dOff">開発者モードを閉じる</button></div>`);

  dialogCard.onclick = (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const game = state.game;
    if (button.dataset.sp !== undefined && game) {
      game.timeScale = +button.dataset.sp;
      saveGame();
      dialogCard
        .querySelectorAll("[data-sp]")
        .forEach((other) => other.classList.toggle("on", other === button));
      return;
    }
    const unlockAllTypes = () => {
      state.collection.discoveredTypes = Object.keys(TYPES);
      saveCollection();
      button.textContent = "解放した";
    };
    const turnOffDeveloperMode = () => {
      state.collection.developerMode = false;
      saveCollection();
      updateDeveloperButton();
      closeDialog();
    };
    // 育てていない・死んでいるときに使えるのは、図鑑の全解放と閉じるだけ
    if (!game || game.deathCause) {
      if (button.id === "dAll") unlockAllTypes();
      if (button.id === "dOff") turnOffDeveloperMode();
      return;
    }
    if (button.dataset.j) {
      closeDialog();
      if (button.dataset.j === "evo") jumpToEvolution();
      else advanceTime(+button.dataset.j);
      saveGame();
      renderScreen();
      return;
    }
    if (button.id === "dHeal") {
      careForEverything();
      game.stress = 0;
      game.phoneAddiction = 0;
      game.spoiledLevel = 0;
      game.recentMeals = [];
      button.textContent = "回復した";
    }
    if (button.id === "dEv") {
      closeDialog();
      if (game.pendingEvent === null) startEvent();
      openTalkEvent();
    }
    if (button.id === "dSt") {
      game.stress = Math.min(99, game.stress + 30);
      button.textContent = "ストレス" + Math.round(game.stress) + "%";
    }
    if (button.dataset.die) {
      closeDialog();
      killPet(button.dataset.die);
    }
    if (button.id === "dAll") unlockAllTypes();
    if (button.id === "dOff") turnOffDeveloperMode();
    renderScreen();
  };
}
