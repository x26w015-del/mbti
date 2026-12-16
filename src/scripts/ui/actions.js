/**
 * このファイルは何か：お世話ボタンと会話イベントを押したときの処理。
 * どのボタンを押すと、どの数値がどう変わり、何が記録されるかがここで決まる。
 */
import { FOODS, HOBBIES, OUTINGS } from "../data/choices.js";
import { EVENTS } from "../data/events.js";
import { playSound, vibrate } from "../audio.js";
import { currentLook, petSvg } from "../art/pet.js";
import {
  addHistory,
  applyTimeOfDayBonus,
  killPet,
  markCared,
  reactionLine,
  startEvent,
  unlockAchievement,
  warnHiddenRisks,
} from "../core/engine.js";
import { applyLetters } from "../core/personality.js";
import { state, ui, withOwnerName } from "../core/state.js";
import { hourOf } from "../core/time.js";
import { clamp, escapeHtml, nowMs, randomItem } from "../core/utils.js";
import {
  bouncePet,
  closeDialog,
  dialogCard,
  floatText,
  openDialog,
  say,
  showChoiceSheet,
} from "./dialog.js";
import { renderScreen } from "./render.js";

/** 前のお世話から何時間たったか（四捨五入） */
function hoursSince(time) {
  return Math.round((state.game.clock - time) / 60);
}

/** おみず */
function giveWater() {
  const hours = hoursSince(state.game.lastWateredAt);
  if (hours >= 18) addHistory(`おみずを${hours}時間あげなかった`, hours / 2.2);
  markCared("water");
  playSound("drink");
  vibrate(15);
  bouncePet();
  say(randomItem(["ごくごく…生き返った", "水うま", "スルメ回避", "うるおい100%"]));
  floatText("潤った");
}

/** おふろ */
function giveBath() {
  const hours = hoursSince(state.game.lastBathedAt);
  if (hours >= 48) addHistory(`おふろを${hours}時間放置された`, hours / 6);
  markCared("bath");
  playSound("bath");
  vibrate(15);
  bouncePet();
  say(randomItem(["ぷはぁ〜", "カビ、さらば", "つるつる", "いいにおいになった"]));
  floatText("清潔");
}

/**
 * ねる。起きてから4時間たっていないと嫌がる。
 * 夜（21〜2時）に寝かせると J（規則正しい）、昼間（4〜18時）だと P（気まま）に傾く。
 */
function putToSleep() {
  const game = state.game;
  if (game.clock - game.lastSleptAt < 240) {
    game.stress = Math.min(100, game.stress + 5);
    addHistory("眠くないのに無理やり寝かせようとした", 3);
    playSound("refuse");
    say("ねむくない。むりやり寝かすな");
    return;
  }
  const hour = hourOf(game.clock);
  markCared("sleep");
  ui.sleepAnimationUntil = nowMs() + 2600;
  if (hour >= 21 || hour < 2) applyLetters("J", 1);
  else if (hour >= 4 && hour < 18) {
    applyLetters("P", 1);
    addHistory("昼夜逆転の生活をさせた", 2, "P");
  }
  playSound("sleep");
  say("Zzz…");
}

/**
 * ごはんを食べさせる。
 * 2時間以内に2回で「はちきれそう」、3回で破裂して死ぬ。
 */
function feed(food) {
  const game = state.game;
  const hours = hoursSince(game.lastFedAt);
  game.recentMeals = game.recentMeals.filter((mealTime) => game.clock - mealTime < 120);
  game.recentMeals.push(game.clock);
  if (hours >= 18) addHistory(`ごはんを${hours}時間も放置した`, hours / 2.2);
  markCared("food");
  applyLetters(food.letters);
  if (applyTimeOfDayBonus() === "late") {
    addHistory(`深夜に${food.name}を食べさせた`, food.lateNightSpecial ? 7 : 5, "P");
  }
  if (food.sweet) game.spoiledLevel += 1.6;
  if (food.phoneAddiction) game.phoneAddiction += 1.2;
  if (game.recentMeals.length >= 3) {
    addHistory("2時間に3回ごはんを詰め込んだ", 10);
    return killPet("burst");
  }
  if (game.recentMeals.length === 2) {
    addHistory("2時間に2回ごはんを詰め込んだ", 4);
    bouncePet();
    playSound("warn");
    vibrate([60, 40, 60]);
    say("もう…おなか…はちきれ…");
    return;
  }
  playSound("eat");
  vibrate(20);
  bouncePet();
  say(reactionLine(food.reaction));
  warnHiddenRisks();
}

/** おでかけ。ストレスが下がるが、ストレスが低すぎると甘やかし扱いになる */
function goOut(outing) {
  const game = state.game;
  applyLetters(outing.letters);
  game.stress = clamp(game.stress - outing.stressRelief, 0, 100);
  if (game.stress < 15) game.spoiledLevel += 1.2;
  if (outing.sleepCost) game.lastSleptAt -= outing.sleepCost;
  if (applyTimeOfDayBonus() === "late") addHistory(`深夜に${outing.name}へ連れ出した`, 5, "P");
  playSound("boing");
  vibrate(15);
  bouncePet();
  say(reactionLine(outing.reaction));
  warnHiddenRisks();
}

/** しゅみ。ガチャだけは当たり外れのセリフと回数の記録がある */
function doHobby(hobby) {
  const game = state.game;
  applyLetters(hobby.letters);
  game.stress = clamp(game.stress - hobby.stressRelief, 0, 100);
  if (game.stress < 15) game.spoiledLevel += 1.2;
  if (hobby.phoneAddiction) game.phoneAddiction += hobby.phoneAddiction;
  const isLateNight = applyTimeOfDayBonus() === "late";
  if (hobby.isGacha) {
    game.stats.gachaPulls++;
    if (game.stats.gachaPulls >= 10) unlockAchievement("gacha10");
    if (isLateNight) {
      addHistory(`深夜${hourOf(game.clock)}時にガチャを引かされた`, 7, "P");
    } else if (game.stats.gachaPulls >= 5) {
      addHistory(
        `ガチャを${game.stats.gachaPulls}回も引かされた`,
        game.stats.gachaPulls * 0.7,
        "P",
      );
    }
    playSound("select");
    bouncePet();
    // 4回に1回くらい当たる
    if (Math.random() < 0.25) say("SSR出た！！！");
    else say(randomItem(["爆死した。", "天井まであと200", "すり抜けた…"]));
    warnHiddenRisks();
    return;
  }
  if (isLateNight && hobby.phoneAddiction) addHistory(`深夜に${hobby.name}させた`, 5, "P");
  playSound("select");
  vibrate(15);
  bouncePet();
  say(reactionLine(hobby.reaction));
  warnHiddenRisks();
}

/** おしゃべり。話しかけられていればそれに答え、なければこちらから話題をふる */
function talk() {
  const game = state.game;
  if (game.pendingEvent !== null) return openTalkEvent();
  if (game.clock - game.lastTalkAt < 60) {
    playSound("refuse");
    say("さっき話したじゃん");
    return;
  }
  startEvent();
  openTalkEvent();
}

/** ゲーム機のボタン（data-a の値）を押したときの処理 */
export function performAction(action) {
  const game = state.game;
  if (!game || game.deathCause || ui.dialogOpen) return;
  if (action === "water") return giveWater();
  if (action === "bath") return giveBath();
  if (action === "sleep") return putToSleep();
  if (action === "food") {
    return showChoiceSheet("なに食べさせる？", FOODS, (index) => feed(FOODS[index]));
  }
  if (action === "go") {
    return showChoiceSheet("どこ行く？", OUTINGS, (index) => goOut(OUTINGS[index]));
  }
  if (action === "hobby") {
    return showChoiceSheet("しゅみの時間", HOBBIES, (index) => doHobby(HOBBIES[index]));
  }
  if (action === "talk") talk();
}

/**
 * 話しかけられている質問のシートを開く。
 * 答えると、その答えの方向に性格が2点動く（お世話の1点より重い）。
 * 2時間以上待たせてから答えると「既読無視」として記録される。
 */
export function openTalkEvent() {
  const game = state.game;
  if (!game || game.pendingEvent === null || game.deathCause) return;
  const event = EVENTS[game.pendingEvent];
  const [color, accessory, face] = currentLook();
  playSound("voice");
  const choices = event.choices
    .map((choice, index) => `<button data-i="${index}">${escapeHtml(choice.label)}</button>`)
    .join("");
  openDialog(
    `<div class="who">${petSvg(color, accessory, face, { stage: game.stage })}` +
      `<div class="q">${escapeHtml(withOwnerName(event.question))}</div></div>` +
      `<div class="opts ${event.choices.length > 2 ? "" : "one"}">${choices}</div>` +
      '<p class="small">あとで答えるなら×で閉じてOK。6時間放置すると既読無視あつかい。</p>',
    { pausesTime: true },
  );
  dialogCard.onclick = (clickEvent) => {
    const button = clickEvent.target.closest("button[data-i]");
    if (!button) return;
    const choice = event.choices[+button.dataset.i];
    const waited = game.clock - game.pendingSince;
    closeDialog();
    if (waited >= 120) {
      addHistory(
        `話しかけられたのに${Math.round(waited / 60)}時間既読無視した`,
        Math.round(waited / 60) + 1,
      );
    }
    applyLetters(choice.letters, 2);
    addHistory(`「${choice.label}」と教えこんだ`, 1, choice.letters);
    game.pendingEvent = null;
    game.ignoredCount = 0;
    game.lastTalkAt = game.clock;
    game.nextEventAt = game.clock + 150 + Math.random() * 180;
    game.stress = Math.max(0, game.stress - 6);
    applyTimeOfDayBonus();
    playSound("select");
    vibrate(15);
    bouncePet();
    const replies = [
      "……そっか。おぼえた",
      "へぇ〜{n}ってそういう感じなんだ",
      "それ採用",
      "メモった",
    ];
    say(reactionLine(randomItem(replies)));
    renderScreen();
  };
}
