/**
 * このファイルは何か：育成のルール本体（時間が進むと何が起きるか）。
 *
 * - 時間を5分ずつ進め、そのたびにストレス・危険・死亡・会話イベント・成長・ハプニングを判定する
 * - お世話の記録（history）や実績の解除もここで行う
 *
 * 画面の表示は ui/ と screens/ に任せ、ここからは「出して」と呼ぶだけにしている。
 */
import { ACHIEVEMENTS } from "../data/collection.js";
import { DANGER_MESSAGES, DEATHS } from "../data/deaths.js";
import { EVENTS, HAPPENINGS } from "../data/events.js";
import { BABY_LINES, LATE_NIGHT_LINES, REACTION_LINES, TEEN_LINES } from "../data/lines.js";
import { TYPES } from "../data/types.js";
import { playSound, vibrate } from "../audio.js";
import { applyLetters, dominantLetter, mbtiCode } from "./personality.js";
import { saveCollection, saveGame, state, ui, withOwnerName } from "./state.js";
import { GAME_VERSION } from "./storage.js";
import {
  BIRTH_TIME,
  DANGER_MINUTES,
  EVOLUTION_AGE,
  LAST_CARE_FIELD,
  MINUTES_PER_DAY,
  NEEDS,
  hourOf,
  minutesLeft,
  periodOf,
} from "./time.js";
import { clamp, nowMs, randomItem } from "./utils.js";
import { floatText, notify, say } from "../ui/dialog.js";
import { playDeathEffect, playEvolution } from "../screens/result.js";

/** 二世・三世…の漢数字（添字が世代） */
const GENERATION_KANJI = ["", "", "二", "三", "四", "五", "六", "七", "八", "九", "十"];

/** 1回のシミュレーションで進める最大の分数（細かく刻んで判定の取りこぼしを防ぐ） */
const STEP_MINUTES = 5;

/** 新しい子のデータを作る */
export function createGame(options) {
  const baseName = options.petName || "ぷに";
  const generationSuffix =
    options.generation > 1
      ? (GENERATION_KANJI[options.generation] || options.generation) + "世"
      : "";
  return {
    version: GAME_VERSION,
    ownerName: options.ownerName,
    generation: options.generation || 1,
    petBaseName: baseName,
    petName: baseName + generationSuffix,
    parentType: options.parentType || null,
    timeMode: options.timeMode || "real",
    // リアル＝1分で1分、爆速＝1分で168分（約1時間で7日）
    timeScale: options.timeMode === "fast" ? 168 : 1,
    clock: BIRTH_TIME,
    lastFedAt: BIRTH_TIME,
    lastWateredAt: BIRTH_TIME,
    lastBathedAt: BIRTH_TIME,
    lastSleptAt: BIRTH_TIME,
    recentMeals: [],
    stress: 0,
    axisScores: { E: 0, S: 0, T: 0, J: 0 },
    nextEventAt: BIRTH_TIME + 30,
    pendingEvent: null,
    pendingSince: 0,
    usedEvents: [],
    stage: 0,
    mbtiType: null,
    deathCause: null,
    savedAt: Date.now(),
    lastTalkAt: -999,
    nextIdleLineAt: BIRTH_TIME + 15,
    tieBreakSeed: Math.random(),
    ignoredCount: 0,
    phoneAddiction: 0,
    spoiledLevel: 0,
    history: [],
    stats: { lateNightCare: 0, gachaPulls: 0 },
    dangerNotified: {},
    lastStressLogAt: -MINUTES_PER_DAY,
  };
}

/**
 * 育成の記録を1つ足す（結果画面の「こうなった理由」や「いちばんひどかった」に使う）。
 * severity はひどさ。letters はその出来事で傾いた性格の文字。
 */
export function addHistory(text, severity, letters = "") {
  const entry = { at: state.game.clock, text, severity, letters };
  state.game.history.push(entry);
  if (state.game.history.length > 300) state.game.history.shift();
  if (ui.awayEvents) ui.awayEvents.push(entry);
}

/** 実績を解除する（初めてのときだけ通知と音） */
export function unlockAchievement(id) {
  const collection = state.collection;
  if (collection.achievements.includes(id)) return;
  collection.achievements.push(id);
  saveCollection();
  if (!ui.fastForwarding) {
    notify("実績解除：" + ACHIEVEMENTS[id].title, { kind: "ach", title: "トロフィー獲得" });
    playSound("achievement");
    vibrate([30, 40, 30]);
  }
}

/** まだ出していない質問から1つ選んで、話しかけている状態にする（全部出たら最初から） */
export function startEvent() {
  const game = state.game;
  let unused = EVENTS.map((_, index) => index).filter((index) => !game.usedEvents.includes(index));
  if (!unused.length) {
    game.usedEvents = [];
    unused = EVENTS.map((_, index) => index);
  }
  game.pendingEvent = randomItem(unused);
  game.usedEvents.push(game.pendingEvent);
  game.pendingSince = game.clock;
}

/**
 * ストレスを増減させる。
 * 危ないお世話や放置された話しかけが多いほど早くたまり、何もなければゆっくり回復する。
 */
function updateStress(minutes) {
  const game = state.game;
  const hours = minutes / 60;
  let pressure = 0;
  if (minutesLeft("food") < 720) pressure++;
  if (minutesLeft("water") < 720) pressure++;
  if (minutesLeft("bath") < MINUTES_PER_DAY * 1.5) pressure++;
  if (minutesLeft("sleep") < MINUTES_PER_DAY) pressure += 1.5;
  if (game.pendingEvent !== null && game.clock - game.pendingSince > 180) pressure++;
  game.stress = clamp(game.stress + (pressure ? pressure * 1.3 * hours : -0.6 * hours), 0, 100);
  // ストレス80%超えは、1日に1回だけ記録する
  if (game.stress > 80 && game.clock - game.lastStressLogAt > MINUTES_PER_DAY) {
    game.lastStressLogAt = game.clock;
    addHistory("ストレス80%超えまで追い込んだ", 7);
  }
}

/** お世話の残りが3時間を切ったら、1回だけ通知する */
function warnIfInDanger() {
  const game = state.game;
  for (const need of NEEDS) {
    if (minutesLeft(need) <= DANGER_MINUTES && !game.dangerNotified[need]) {
      game.dangerNotified[need] = 1;
      if (ui.fastForwarding) {
        const shortMessage = DANGER_MESSAGES[need].split("…")[0] + "…（限界）";
        ui.awayEvents && ui.awayEvents.push({ at: game.clock, text: shortMessage, severity: 0 });
      } else {
        notify(DANGER_MESSAGES[need], { title: game.petName + "（危険）" });
        playSound("warn");
        vibrate([80, 60, 80]);
      }
    }
  }
}

/** 死ぬ条件に当てはまれば死因を返す（チェックする順番も大事なので並びを変えないこと） */
function findDeathCause() {
  const game = state.game;
  if (minutesLeft("water") < 0) return "water";
  if (minutesLeft("food") < 0) return "food";
  if (minutesLeft("bath") < 0) return "bath";
  if (minutesLeft("sleep") < 0) return "sleep";
  if (game.stress >= 100) return "stress";
  if (game.phoneAddiction >= 8) return "phone";
  if (game.spoiledLevel >= 8) return "neet";
  return null;
}

/**
 * 話しかけを6時間放置したら「既読無視」にする。
 * 6回つづけて無視すると消滅（死亡）するので、そのときは true を返す。
 */
function expireIgnoredEvent() {
  const game = state.game;
  if (game.pendingEvent === null || game.clock - game.pendingSince <= 360) return false;
  game.pendingEvent = null;
  game.stress = Math.min(100, game.stress + 10);
  game.ignoredCount++;
  game.nextEventAt = game.clock + 120;
  addHistory("話しかけられたのに6時間既読無視した", 8);
  if (!ui.fastForwarding) say("……既読無視、ね。");
  if (game.ignoredCount >= 3) unlockAchievement("ign3");
  if (game.ignoredCount >= 6) {
    killPet("ghost");
    return true;
  }
  return false;
}

/** 次の話しかけの時刻になったら話しかけてくる */
function startEventIfDue() {
  const game = state.game;
  if (game.pendingEvent !== null || game.clock < game.nextEventAt) return;
  startEvent();
  if (ui.fastForwarding) {
    const question = withOwnerName(EVENTS[game.pendingEvent].question);
    ui.awayEvents &&
      ui.awayEvents.push({ at: game.clock, text: `話しかけてきた「${question}」`, severity: 0 });
  } else {
    notify(`ねえ、${game.ownerName}…`, { opensEvent: true, title: game.petName });
    playSound("alert");
    vibrate(40);
  }
}

/** 放っておいても起きるハプニング（6〜14時間に1回） */
function triggerHappeningIfDue() {
  const game = state.game;
  if (game.clock < (game.nextHappeningAt || BIRTH_TIME + 300)) return;
  game.nextHappeningAt = game.clock + 360 + Math.random() * 480;
  const pausedByDialog = ui.dialogOpen && ui.dialogPausesTime;
  if (!ui.fastForwarding && !pausedByDialog && !(nowMs() < ui.sleepAnimationUntil)) {
    const happening = randomItem(HAPPENINGS);
    playSound("surprise");
    say("（" + happening.text + "）", 3800);
    applyLetters(happening.letters, 1);
    if (ui.awayEvents) ui.awayEvents.push({ at: game.clock, text: happening.text, severity: 0 });
  } else if (ui.fastForwarding && ui.awayEvents) {
    const happening = randomItem(HAPPENINGS);
    applyLetters(happening.letters, 1);
    ui.awayEvents.push({ at: game.clock, text: happening.text, severity: 0 });
  }
}

/** ゲーム内時間を minutes 分だけ進めて、起きることを全部判定する */
function simulateStep(minutes) {
  const game = state.game;
  game.clock += minutes;
  // スマホ依存と甘やかしは、8時間で1ずつ自然に下がる
  game.phoneAddiction = Math.max(0, game.phoneAddiction - minutes / 480);
  game.spoiledLevel = Math.max(0, game.spoiledLevel - minutes / 480);
  updateStress(minutes);
  warnIfInDanger();
  const deathCause = findDeathCause();
  if (deathCause) return killPet(deathCause);
  if (expireIgnoredEvent()) return;
  startEventIfDue();

  const age = game.clock - BIRTH_TIME;
  if (game.stage === 0 && age >= 2 * MINUTES_PER_DAY) {
    game.stage = 1;
    addHistory("思春期に突入した", 0);
    if (!ui.fastForwarding) {
      say("……なんか、自分が見えてきた");
      floatText("思春期");
      playSound("achievement");
    }
  }
  if (game.stage < 2 && age >= EVOLUTION_AGE) {
    evolveNow();
    return;
  }
  triggerHappeningIfDue();
  if (game.clock >= game.nextIdleLineAt) {
    game.nextIdleLineAt = game.clock + 80 + Math.random() * 120;
    if (!ui.fastForwarding) say(idleLine());
  }
}

/**
 * ゲーム内時間を minutes 分進める。
 * 一気に進めると判定を飛ばすので、5分ずつに分けて simulateStep を呼ぶ。
 * 死んだ・進化した・時間を止めるシートが開いた、のどれかで途中でやめる。
 */
export function advanceTime(minutes) {
  if (!state.game || state.game.deathCause) return;
  ui.stopAdvancing = false;
  let remaining = minutes;
  while (remaining > 0 && !state.game.deathCause && !ui.stopAdvancing) {
    const step = Math.min(remaining, STEP_MINUTES);
    remaining -= step;
    simulateStep(step);
    if (ui.dialogOpen && ui.dialogPausesTime && !ui.fastForwarding) break;
  }
}

/** 死なせる。死因図鑑と実績を更新して、死亡演出を出す */
export function killPet(cause) {
  const game = state.game;
  const collection = state.collection;
  if (game.deathCause) return;
  game.deathCause = cause;
  game.pendingEvent = null;
  if (!collection.discoveredDeaths.includes(cause)) collection.discoveredDeaths.push(cause);
  unlockAchievement("death1");
  if (DEATHS[cause].hidden) unlockAchievement("hidden");
  if (collection.discoveredDeaths.length >= 9) unlockAchievement("deathall");
  saveCollection();
  saveGame();
  if (!ui.fastForwarding) playDeathEffect();
}

/** 7日目になったので、今の性格でタイプを決めて進化させる */
export function evolveNow() {
  const game = state.game;
  const collection = state.collection;
  game.stage = 2;
  game.mbtiType = mbtiCode();
  if (!collection.discoveredTypes.includes(game.mbtiType)) {
    collection.discoveredTypes.push(game.mbtiType);
  }
  saveCollection();
  unlockAchievement("evo1");
  [4, 8, 16].forEach((count) => {
    if (collection.discoveredTypes.length >= count) unlockAchievement("dex" + count);
  });
  if (game.generation > 1) unlockAchievement("gen2");
  addHistory(`${game.mbtiType}に進化した`, 0);
  saveGame();
  ui.stopAdvancing = true;
  if (ui.fastForwarding) ui.evolutionPending = true;
  else playEvolution();
}

/** ぷにのひとりごとを選ぶ。困っていることがあれば、それを優先して言う */
export function idleLine() {
  const game = state.game;
  if (minutesLeft("water") < 300) return "のど、カラカラ…スルメになりそう";
  if (minutesLeft("food") < 300) return "おなかすいた…{n}、わすれてない？";
  if (minutesLeft("bath") < MINUTES_PER_DAY) return "なんか…自分くさい";
  if (minutesLeft("sleep") < MINUTES_PER_DAY * 0.6) return "ねむ…いしきが…";
  if (game.stress > 60) return "むり。メンタル限界。";
  if (game.phoneAddiction >= 5) return "通知…通知きてない…？";
  if (game.spoiledLevel >= 5) return "もう…なにもしたくない…養って";
  if (game.stage === 2) return randomItem(TYPES[game.mbtiType].lines);
  if (periodOf(game.clock) === "late" && Math.random() < 0.4) return randomItem(LATE_NIGHT_LINES);
  if (game.stage === 1) return randomItem(TEEN_LINES[dominantLetter()]);
  return randomItem(BABY_LINES);
}

/**
 * お世話のあとの返事を選ぶ。
 * own はその選択肢ならではのセリフ。性格が出てくるほど、その性格らしいセリフが混ざる。
 */
export function reactionLine(own) {
  const game = state.game;
  if (game.stage === 2 && Math.random() < 0.55) return randomItem(TYPES[game.mbtiType].lines);
  if (periodOf(game.clock) === "late" && Math.random() < 0.45) return randomItem(LATE_NIGHT_LINES);
  if (game.stage === 0) {
    return Math.random() < 0.5 ? randomItem(["……", "もぐ…", "（無）", "……すき？"]) : own;
  }
  return Math.random() < 0.5 ? own : randomItem(REACTION_LINES[dominantLetter()]);
}

/**
 * 時間帯によるおまけの性格の傾き。
 * 深夜（0〜5時）にお世話すると P（気まま）に、早朝（5〜8時）だと J（計画的）に1点動く。
 * 深夜なら "late"、早朝なら "early" を返す。
 */
export function applyTimeOfDayBonus() {
  const game = state.game;
  const hour = hourOf(game.clock);
  if (periodOf(game.clock) === "late") {
    applyLetters("P", 1);
    game.stats.lateNightCare++;
    if (game.stats.lateNightCare >= 5) unlockAchievement("night5");
    return "late";
  }
  if (hour >= 5 && hour < 8) {
    applyLetters("J", 1);
    return "early";
  }
  return "";
}

/** お世話した記録をつける（残り30分以内なら「ギリ生存」の実績） */
export function markCared(need) {
  const game = state.game;
  if (minutesLeft(need) < 30) unlockAchievement("clutch");
  game[LAST_CARE_FIELD[need]] = game.clock;
  game.dangerNotified[need] = 0;
}

/** スマホ依存・甘やかしが危ない水準なら、ぷにがそれっぽいことを言う */
export function warnHiddenRisks() {
  const game = state.game;
  if (game.phoneAddiction >= 5) say("通知…通知きてない…？");
  else if (game.spoiledLevel >= 5) say("もう…なにもしたくない…養って");
}
