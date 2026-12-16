/**
 * このファイルは何か：ゲーム内の時計と、お世話の残り時間の計算。
 *
 * ゲーム内の時刻は「分」で数える（clock）。0 が1日目の0:00。
 * ぷにはいつも1日目の朝8:00（480分）に生まれる。
 */
import { PERIOD_LABELS } from "../data/periods.js";
import { state } from "./state.js";

export const MINUTES_PER_DAY = 1440;
/** 生まれる時刻（1日目の8:00） */
export const BIRTH_TIME = 480;
/** この日数がたつと進化する（7日目の朝） */
export const EVOLUTION_AGE = 7 * MINUTES_PER_DAY;

/** お世話の種類 */
export const NEEDS = ["food", "water", "bath", "sleep"];

/** それぞれのお世話を、何分しないと死ぬか */
export const NEED_LIMITS = {
  food: MINUTES_PER_DAY,
  water: MINUTES_PER_DAY,
  bath: 3 * MINUTES_PER_DAY,
  sleep: 2 * MINUTES_PER_DAY,
};

/** お世話の種類 → 最後にお世話した時刻を入れておく項目名 */
export const LAST_CARE_FIELD = {
  food: "lastFedAt",
  water: "lastWateredAt",
  bath: "lastBathedAt",
  sleep: "lastSleptAt",
};

/** 残りがこの分数を切ったら「危険」（ランプが赤く点滅し、通知が出る） */
export const DANGER_MINUTES = 180;

/** 時刻 → 0〜23時 */
export function hourOf(clock) {
  return Math.floor(clock / 60) % 24;
}

/** 時刻 → 時間帯（late=深夜、morning=朝、day=昼、evening=夕方、night=夜） */
export function periodOf(clock) {
  const hour = hourOf(clock);
  if (hour < 5) return "late";
  if (hour < 10) return "morning";
  if (hour < 16) return "day";
  if (hour < 19) return "evening";
  return "night";
}

/** 時刻 → 何日目か（生まれた日が1日目） */
export function dayNumberOf(clock) {
  return Math.floor((clock - BIRTH_TIME) / MINUTES_PER_DAY) + 1;
}

/** 時刻 → 「Day3 深夜」のような表記（育成の記録に使う） */
export function describeMoment(clock) {
  return `Day${dayNumberOf(clock)} ${PERIOD_LABELS[periodOf(clock)]}`;
}

/** お世話の残り時間（分）。マイナスなら限界を超えている */
export function minutesLeft(need) {
  const game = state.game;
  return NEED_LIMITS[need] - (game.clock - game[LAST_CARE_FIELD[need]]);
}

/** 分 → 「2日3時間」「5時間12分」「40分」 */
export function formatDuration(minutes) {
  const value = Math.max(0, minutes);
  if (value >= MINUTES_PER_DAY) {
    return `${Math.floor(value / MINUTES_PER_DAY)}日${Math.floor((value % MINUTES_PER_DAY) / 60)}時間`;
  }
  if (value >= 60) return `${Math.floor(value / 60)}時間${Math.floor(value % 60)}分`;
  return `${Math.floor(value)}分`;
}

/** 分 → 「23h」「40m」（ボタンの下の小さい表示用） */
export function formatShortDuration(minutes) {
  if (minutes >= 60) return `${Math.floor(minutes / 60)}h`;
  return `${Math.max(0, Math.floor(minutes))}m`;
}
