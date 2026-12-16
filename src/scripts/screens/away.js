/**
 * このファイルは何か：アプリを閉じている間に起きたことを見せる「留守中の出来事」レポート。
 */
import { AWAY_OK_LINES, AWAY_SAD_LINES } from "../data/lines.js";
import { playSound } from "../audio.js";
import { currentLook, petSvg } from "../art/pet.js";
import { state, withOwnerName } from "../core/state.js";
import {
  DANGER_MINUTES,
  MINUTES_PER_DAY,
  NEEDS,
  NEED_LIMITS,
  describeMoment,
  formatDuration,
  minutesLeft,
} from "../core/time.js";
import { escapeHtml, randomItem } from "../core/utils.js";
import { openDialog } from "../ui/dialog.js";

const NEED_LABELS = { food: "ごはん", water: "おみず", bath: "おふろ", sleep: "すいみん" };

/**
 * 留守中レポートを出す。
 * @param realMs 現実で何ミリ秒留守にしていたか
 * @param gameMinutes ゲーム内で何分たったか
 * @param events 留守中に起きた出来事（新しいもの6つだけ見せる）
 */
export function showAwayReport(realMs, gameMinutes, events) {
  // 半日以上たったか、どれかのお世話が残り3割を切っていたら「さみしかった」
  const lonely =
    gameMinutes > MINUTES_PER_DAY / 2 ||
    NEEDS.some((need) => minutesLeft(need) < NEED_LIMITS[need] * 0.3);
  const [color, accessory, face] = currentLook();
  const needChips = NEEDS.map((need) => {
    const left = minutesLeft(need);
    return `<span class="${left <= DANGER_MINUTES ? "r" : ""}">${NEED_LABELS[need]} あと${formatDuration(left)}</span>`;
  }).join("");
  const recentEvents = events.filter((event) => event.text).slice(-6);
  const eventList = recentEvents.length
    ? recentEvents
        .map(
          (event) =>
            `<li><b>${escapeHtml(describeMoment(event.at))}</b>${escapeHtml(event.text)}</li>`,
        )
        .join("")
    : "<li>とくに何もなかった。ずっと待ってた。</li>";
  const greeting = withOwnerName(randomItem(lonely ? AWAY_SAD_LINES : AWAY_OK_LINES));
  openDialog(
    `<h2>留守中の出来事</h2><p class="small">リアルで${formatDuration(realMs / 60000)}、ゲーム内で${formatDuration(gameMinutes)}たちました</p><div class="awp"><div class="bubble">${escapeHtml(greeting)}</div>${petSvg(color, accessory, lonely ? "sad" : face, { stage: state.game.stage })}</div><ul class="tl">${eventList}</ul><div class="dzc">${needChips}</div><div class="btns"><button class="b p" data-close>ごめん、お世話する</button></div>`,
    { pausesTime: true },
  );
  playSound(lonely ? "warn" : "voice");
}
