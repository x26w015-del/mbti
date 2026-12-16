/**
 * このファイルは何か：アプリの入口。
 * ボタンとイベントをつなぎ、時間を進めるループを回し、起動時の画面を決める。
 *
 * 読む順番のおすすめ：このファイル → core/state.js → core/engine.js → ui/render.js → screens/
 */
import { TYPES } from "./data/types.js";
import { playSound, unlockAudio, vibrate } from "./audio.js";
import { currentLook, petSvg } from "./art/pet.js";
import { advanceTime, idleLine } from "./core/engine.js";
import { saveCollection, saveGame, state, ui } from "./core/state.js";
import { findElement, nowMs } from "./core/utils.js";
import { performAction, openTalkEvent } from "./ui/actions.js";
import { bouncePet, notify, say } from "./ui/dialog.js";
import {
  applySkin,
  forceRedraw,
  renderScreen,
  updateDeveloperButton,
  updateSoundButton,
} from "./ui/render.js";
import { showAwayReport } from "./screens/away.js";
import { showCollection } from "./screens/collection.js";
import { playEvolution, showDeathCertificate } from "./screens/result.js";
import { showIntro } from "./screens/intro.js";
import { showDeveloperPanel, showSettings } from "./screens/settings.js";

/** 画面を描き直す間隔（ミリ秒）。毎フレーム描くと重いので間引く */
const RENDER_INTERVAL = 140;
/** 自動保存の間隔（ミリ秒） */
const SAVE_INTERVAL = 2000;
/** 1フレームで進める現実時間の上限（ミリ秒）。タブが止まっていたときに一気に進みすぎないように */
const MAX_FRAME_MS = 5000;

/** 時間が止まっている状況か（タイトル画面・時間を止めるシートが開いている） */
function isTimePaused() {
  return ui.introOpen || (ui.dialogOpen && ui.dialogPausesTime);
}

/**
 * アプリを閉じていた・裏に回していた時間ぶん、ゲームの時間をまとめて進める。
 * @param realMs 留守にしていた現実のミリ秒
 * @param showReport 留守中レポートを出してよいか
 */
function catchUp(realMs, showReport) {
  const game = state.game;
  if (!game || game.deathCause) return;
  const gameMinutes = (realMs / 60000) * game.timeScale;
  if (gameMinutes < 1) return;
  ui.fastForwarding = true;
  ui.awayEvents = [];
  advanceTime(gameMinutes);
  const events = ui.awayEvents;
  ui.awayEvents = null;
  ui.fastForwarding = false;
  saveGame();
  forceRedraw();
  renderScreen();
  if (state.game.deathCause) return showDeathCertificate(true);
  if (ui.evolutionPending) {
    ui.evolutionPending = false;
    return playEvolution();
  }
  // ゲーム内で30分以上・現実で1分以上たったときだけレポートを出す
  if (showReport && gameMinutes >= 30 && realMs > 60000)
    showAwayReport(realMs, gameMinutes, events);
}

/** 毎フレーム呼ばれる：時間を進め、ときどき描き直し、ときどき保存する */
function onFrame(timestamp) {
  const elapsed = Math.min(timestamp - ui.lastFrameAt, MAX_FRAME_MS);
  ui.lastFrameAt = timestamp;
  const game = state.game;
  if (game && !game.deathCause && !isTimePaused() && game.timeScale > 0) {
    // 現実の経過秒 × 速さ ÷ 60 ＝ ゲーム内で進める分
    advanceTime(((elapsed / 1000) * game.timeScale) / 60);
  }
  if (timestamp - ui.lastRenderAt > RENDER_INTERVAL) {
    ui.lastRenderAt = timestamp;
    renderScreen();
  }
  if (timestamp - ui.lastSaveAt > SAVE_INTERVAL) {
    ui.lastSaveAt = timestamp;
    saveGame();
  }
  requestAnimationFrame(onFrame);
}

// アプリが裏に回ったら保存し、戻ってきたら留守の時間ぶん進める（5分以上ならレポートも出す）
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    ui.hiddenAt = Date.now();
    saveGame();
  } else if (ui.hiddenAt) {
    const awayMs = Date.now() - ui.hiddenAt;
    ui.hiddenAt = 0;
    ui.lastFrameAt = nowMs();
    if (state.game && !state.game.deathCause && !isTimePaused()) {
      catchUp(awayMs, awayMs > 5 * 60000);
    }
  }
});
window.addEventListener("pagehide", saveGame);

// どのボタンを押しても小さなタップ音と振動（音はユーザー操作のあとでないと鳴らせないので、ここで準備もする）
document.addEventListener(
  "pointerdown",
  (event) => {
    unlockAudio();
    if (event.target.closest("button,a")) {
      playSound("tap");
      vibrate(6);
    }
  },
  { passive: true },
);

// お世話ボタン（ごはん・おみず・おふろ・ねる・おでかけ・しゅみ・はなす）
document.querySelectorAll("[data-a]").forEach((button) =>
  button.addEventListener("click", () => {
    performAction(button.dataset.a);
    renderScreen();
  }),
);

// 「！ ねえ、…」の吹き出しをタップしたら会話をひらく
findElement("#bub").onclick = () => {
  if (state.game && state.game.pendingEvent !== null && !ui.dialogOpen) openTalkEvent();
};

// 上から出る通知をタップしたら引っこめる（会話の通知なら会話をひらく）
findElement("#notif").onclick = () => {
  const notification = findElement("#notif");
  notification.classList.remove("show");
  if (notification.dataset.ev && state.game && state.game.pendingEvent !== null && !ui.dialogOpen) {
    openTalkEvent();
  }
};

/** 分裂のおふざけ：左右にぷにの分身を出して、少ししたら消す（--clone-offset で左右にずらす） */
function spawnClones() {
  const [color, accessory, face] = currentLook();
  [-1, 1].forEach((direction) => {
    const clone = document.createElement("div");
    clone.className = "clone";
    clone.style.setProperty("--clone-offset", direction * 55 + "%");
    clone.innerHTML = petSvg(color, accessory, face, { stage: state.game.stage });
    findElement("#lcd").appendChild(clone);
    setTimeout(() => clone.remove(), 2650);
  });
}

// ぷにをタップ：連続でつつくと反応が変わる（5回・10回・16回・24回・30回で分裂）
let petTapCount = 0;
let lastPetTapAt = 0;
findElement("#pet").addEventListener("click", () => {
  const game = state.game;
  if (!game || game.deathCause || ui.dialogOpen || ui.introOpen) return;
  unlockAudio();
  if (game.pendingEvent !== null) return openTalkEvent();
  const now = nowMs();
  // 1.4秒以内のタップなら「連続」として数える
  petTapCount = now - lastPetTapAt < 1400 ? petTapCount + 1 : 1;
  lastPetTapAt = now;
  playSound("boing");
  bouncePet();
  if (now < ui.sleepAnimationUntil) {
    say("……zzz（起こすな）");
    return;
  }
  if (petTapCount === 5) say("なに？");
  else if (petTapCount === 10) {
    say("うざ。");
    game.stress = Math.min(100, game.stress + 3);
  } else if (petTapCount === 16) say("通報するぞ");
  else if (petTapCount === 24) say("……増えてやる");
  else if (petTapCount === 30) {
    petTapCount = 0;
    game.stress = Math.min(100, game.stress + 8);
    playSound("surprise");
    spawnClones();
    setTimeout(() => say("増えた（気のせい）"), 1200);
  } else if (petTapCount < 5) say(idleLine());
});

// ヘッダーのボタン
findElement("#bDex").onclick = () => {
  if (!ui.introOpen) showCollection();
};
findElement("#bSet").onclick = () => {
  if (!ui.introOpen) showSettings();
};
findElement("#bDev").onclick = () => showDeveloperPanel();
findElement("#bSnd").onclick = () => {
  state.collection.muted = !state.collection.muted;
  saveCollection();
  updateSoundButton();
  unlockAudio();
  playSound("select");
};

// ロゴを2.5秒以内に7回タップすると、開発者モードの ON/OFF が切りかわる
let logoTapTimes = [];
findElement("#logo").onclick = () => {
  const now = Date.now();
  logoTapTimes = logoTapTimes.filter((time) => now - time < 2500);
  logoTapTimes.push(now);
  if (logoTapTimes.length >= 7) {
    logoTapTimes = [];
    state.collection.developerMode = !state.collection.developerMode;
    saveCollection();
    updateDeveloperButton();
    notify(state.collection.developerMode ? "開発者モード ON" : "開発者モード OFF", {
      title: "DEV",
    });
    playSound("achievement");
  }
};

// ヘッダーの「MBTI」の文字：進化するまでは16タイプがくるくる入れかわり、進化後は確定したタイプ
const ALL_TYPE_CODES = Object.keys(TYPES);
let rotatingIndex = 0;
setInterval(() => {
  const game = state.game;
  findElement("#rot").textContent =
    game && game.stage === 2 ? game.mbtiType : ALL_TYPE_CODES[rotatingIndex++ % 16];
}, 650);

// ===== 起動 =====
applySkin();
updateSoundButton();
updateDeveloperButton();
if (state.game) {
  // 前回保存してからの時間ぶん進める
  const awayMs = Date.now() - state.game.savedAt;
  renderScreen();
  if (state.game.deathCause) showDeathCertificate(false, true);
  else catchUp(awayMs, true);
} else {
  renderScreen();
  showIntro(0);
}
requestAnimationFrame(onFrame);

// オフラインでも開けるように Service Worker を登録する（https で、ほかのページに埋めこまれていないときだけ）
try {
  if (
    "serviceWorker" in navigator &&
    window.top === window.self &&
    location.protocol === "https:"
  ) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
} catch (error) {}
