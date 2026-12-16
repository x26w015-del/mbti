/**
 * このファイルは何か：メイン画面（ゲーム機）の表示を、今の状態に合わせて描き直す。
 * 1秒に何度も呼ばれるので、変わっていない部分は描き直さないようにしている。
 */
import { TYPES } from "../data/types.js";
import { PERIOD_LABELS } from "../data/periods.js";
import { BABY_COLOR, TOMB_SVG, currentLook, petSvg } from "../art/pet.js";
import { roomSvg } from "../art/room.js";
import { personalityHint } from "../core/personality.js";
import { state, ui } from "../core/state.js";
import {
  BIRTH_TIME,
  DANGER_MINUTES,
  EVOLUTION_AGE,
  MINUTES_PER_DAY,
  NEEDS,
  NEED_LIMITS,
  dayNumberOf,
  formatDuration,
  formatShortDuration,
  hourOf,
  minutesLeft,
  periodOf,
} from "../core/time.js";
import { clamp, findElement, nowMs, padTwoDigits } from "../core/utils.js";

/** 着せ替えシェルごとの、ブラウザのツールバーの色 */
const THEME_COLORS = {
  pink: "#ff4d8d",
  skeleton: "#8c5ce6",
  gal: "#b9bfcc",
  neon: "#0c0b18",
  gold: "#d9a514",
};

/** 着せ替えシェルを反映する */
export function applySkin() {
  findElement("#app").dataset.skin = state.collection.shellSkin;
  const themeMeta = document.querySelector("meta[name=theme-color]");
  if (themeMeta) themeMeta.content = THEME_COLORS[state.collection.shellSkin] || "#ff4d8d";
}

/** 右上の音ボタンを「音あり／消音中」の表示にする */
export function updateSoundButton() {
  const muted = state.collection.muted;
  findElement("#sndOn").toggleAttribute("hidden", muted);
  findElement("#sndOff").toggleAttribute("hidden", !muted);
  const button = findElement("#bSnd");
  button.classList.toggle("off", muted);
  button.setAttribute("aria-pressed", String(!muted));
  findElement("#sndL").textContent = muted ? "消音中" : "音あり";
}

/** 開発者モードのときだけ DEV ボタンを出す */
export function updateDeveloperButton() {
  findElement("#bDev").hidden = !state.collection.developerMode;
}

/** 成長段階の説明（液晶の左下） */
function stageLabel(game) {
  if (game.deathCause) return "安らかに";
  if (game.stage === 0) return "たまご期（無個性）";
  if (game.stage === 1) return `思春期　きざし ${personalityHint()}`;
  return `${TYPES[game.mbtiType].title}・${TYPES[game.mbtiType].nickname}`;
}

/** 液晶の上の時計・進化までの時間・メンタル */
function renderHud(game, period) {
  const age = game.clock - BIRTH_TIME;
  const hour = hourOf(game.clock);
  const minute = Math.floor(game.clock % 60);
  findElement("#clk").textContent =
    `Day ${Math.min(dayNumberOf(game.clock), 99)}  ${padTwoDigits(hour)}:${padTwoDigits(minute)}`;
  findElement("#per").textContent =
    PERIOD_LABELS[period] + (game.generation > 1 ? ` ・ ${game.generation}世` : "");
  findElement("#evo").textContent = game.deathCause
    ? "GAME OVER"
    : game.stage === 2
      ? `${game.mbtiType} 完全体`
      : `進化まで ${formatDuration(EVOLUTION_AGE - age)}`;
  findElement("#stg").textContent = stageLabel(game);
  // メンタルの目盛り：ストレス20%ごとに1つ点灯。70%を超えたら赤
  const litCount = Math.ceil(game.stress / 20);
  findElement("#men")
    .querySelectorAll("i")
    .forEach((dot, index) => {
      dot.className = index < litCount ? (game.stress > 70 ? "on hot" : "on") : "";
    });
}

/** ぷに本体（寝顔・震え・汗・お墓）。見た目が変わったときだけ描き直す */
function renderPet(game, period, now) {
  // 「ねる」直後か、深夜で寝てから6時間以内なら寝ている
  const sleeping =
    now < ui.sleepAnimationUntil || (period === "late" && game.clock - game.lastSleptAt < 360);
  const danger = NEEDS.some((need) => minutesLeft(need) < NEED_LIMITS[need] * 0.2);
  const dirty = game.clock - game.lastBathedAt > 2 * MINUTES_PER_DAY;
  const shivering = !sleeping && (game.stress > 60 || dirty);
  const motion = game.deathCause ? "dead" : sleeping ? "sleep" : shivering ? "shiver" : "idle";
  const [color, accessory, face] = currentLook();
  const key = [
    game.deathCause,
    color,
    accessory,
    face,
    sleeping,
    dirty,
    game.stage,
    motion,
    danger,
  ].join("|");
  if (key === ui.drawnPetKey) return;
  ui.drawnPetKey = key;
  const pet = findElement("#pet");
  pet.className = "pet " + motion;
  pet.innerHTML = game.deathCause
    ? TOMB_SVG
    : petSvg(color, accessory, face, { sleep: sleeping, dirty, stage: game.stage }) +
      (danger && !sleeping ? '<i class="drop"></i>' : "") +
      (sleeping ? '<i class="zz">Z<b>z</b><b>z</b></i>' : "");
}

/** 吹き出し：セリフがあればセリフ、話しかけていれば黄色い呼び出し */
function renderBubble(game, now) {
  const bubble = findElement("#bub");
  let key;
  if (game.deathCause) key = "";
  else if (now < ui.speechUntil) key = "s" + ui.speechText;
  else if (game.pendingEvent !== null) key = "a" + game.ownerName;
  else key = "";
  if (key === ui.drawnBubbleKey) return;
  ui.drawnBubbleKey = key;
  if (!key) {
    bubble.hidden = true;
    return;
  }
  const isCall = key[0] === "a";
  bubble.hidden = false;
  bubble.className = isCall ? "bubble alert" : "bubble";
  bubble.textContent = isCall ? `！ ねえ、${game.ownerName}…` : ui.speechText;
}

/** お世話ボタンのまわりの残り時間ゲージ・危険ランプ・おしゃべりのバッジ */
function renderGauges(game) {
  let anyDanger = false;
  for (const need of NEEDS) {
    const left = game.deathCause ? 0 : minutesLeft(need);
    const percent = clamp((left / NEED_LIMITS[need]) * 100, 0, 100);
    const ring = document.querySelector(`.ring[data-a="${need}"]`);
    if (left <= DANGER_MINUTES && !game.deathCause) anyDanger = true;
    ring.querySelector(".val").style.strokeDasharray = `${percent} 100`;
    ring.className =
      "ring " +
      (game.deathCause ? "" : left <= DANGER_MINUTES ? "dz" : percent < 35 ? "warn" : "ok");
    ring.querySelector(".rt").textContent = game.deathCause
      ? "--"
      : "あと" + formatShortDuration(left);
  }
  const lamp = game.deathCause
    ? "off"
    : anyDanger
      ? "dz"
      : game.pendingEvent !== null
        ? "warn"
        : "";
  findElement("#led").className = "led " + lamp;
  findElement("#talkB").classList.toggle("badge", game.pendingEvent !== null && !game.deathCause);
}

/** メイン画面を今の状態に合わせて描く */
export function renderScreen() {
  const game = state.game;
  if (!game) {
    // まだ育てていない（タイトル画面の裏）：朝の部屋に、たまご期のぷにだけ
    if (ui.drawnPeriod !== "morning") {
      ui.drawnPeriod = "morning";
      findElement("#scene").innerHTML = roomSvg("morning");
    }
    if (ui.drawnPetKey !== "egg") {
      ui.drawnPetKey = "egg";
      findElement("#pet").innerHTML = petSvg(BABY_COLOR, null, "flat", { stage: 0 });
    }
    return;
  }
  const period = periodOf(game.clock);
  if (period !== ui.drawnPeriod) {
    ui.drawnPeriod = period;
    findElement("#scene").innerHTML = roomSvg(period);
  }
  const now = nowMs();
  renderHud(game, period);
  renderPet(game, period, now);
  renderBubble(game, now);
  renderGauges(game);
}

/** 次に renderScreen したとき、ぷにと部屋を必ず描き直させる */
export function forceRedraw({ room = false } = {}) {
  ui.drawnPetKey = "";
  if (room) ui.drawnPeriod = "";
}
