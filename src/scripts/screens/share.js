/**
 * このファイルは何か：SNSシェア用の画像（育成証明書・死亡診断書）を Canvas で描き、
 * プレビュー・保存・シェアする画面。
 */
import { DEATHS } from "../data/deaths.js";
import { TYPES } from "../data/types.js";
import { playSound } from "../audio.js";
import { TOMB_SVG, petSvg } from "../art/pet.js";
import { unlockAchievement } from "../core/engine.js";
import { worstHistoryEntry } from "../core/personality.js";
import { state, withOwnerName } from "../core/state.js";
import { dayNumberOf, describeMoment } from "../core/time.js";
import { clamp, findElement } from "../core/utils.js";
import { copyText, dialogCard, openDialog } from "../ui/dialog.js";
import { deathShareText, evolutionShareText, showDeathCertificate, showResult } from "./result.js";

/**
 * Claude の中で開いたときだけ使える「画像を保存」機能。
 * GitHub Pages などふつうのブラウザでは null のままで、保存ボタンは出ない（画像の長押しで保存できる）。
 */
let downloadsCapability = null;
try {
  if (window.claude && typeof claude.use === "function") {
    downloadsCapability = claude.use("downloads").catch(() => null);
  }
} catch (error) {}

/** SVG の文字列を画像として読みこむ（Canvas に描くため） */
function loadSvgImage(svg) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  });
}

/**
 * Canvas に文字を折り返して書く。maxLines 行を超えたら最後を「…」にする。
 * 次に書ける y 座標を返す。
 */
function drawWrappedText(context, text, x, y, maxWidth, lineHeight, maxLines) {
  const lines = [];
  let line = "";
  for (const character of text) {
    if (context.measureText(line + character).width > maxWidth && line) {
      lines.push(line);
      line = character;
    } else line += character;
  }
  if (line) lines.push(line);
  const visible = lines.slice(0, maxLines);
  if (lines.length > maxLines) visible[maxLines - 1] = visible[maxLines - 1].slice(0, -1) + "…";
  visible.forEach((text, index) => context.fillText(text, x, y + index * lineHeight));
  return y + visible.length * lineHeight;
}

/** 角の丸い四角のパスを作る（塗る・線を引くのは呼んだ側） */
function roundedRectPath(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

const PIXEL_FONT = '"DotGothic16",monospace';
const ROUND_FONT = '"M PLUS Rounded 1c",sans-serif';
const INK = "#1a1033";

/**
 * シェア画像を描いて canvas を返す。
 * @param kind "evo"（育成証明書）/ "death"（死亡診断書）
 * @param size "story"（縦長 1080×1920）/ "sq"（正方形 1080×1080）
 */
async function drawShareCard(kind, size) {
  // フォントが読みこまれる前に描くと別の字体になるので、先に読みこみを待つ
  try {
    await Promise.all([
      document.fonts.load('60px "DotGothic16"'),
      document.fonts.load('800 40px "M PLUS Rounded 1c"'),
      document.fonts.load('500 30px "M PLUS Rounded 1c"'),
    ]);
  } catch (error) {}
  const game = state.game;
  const isStory = size === "story";
  const width = 1080;
  const height = isStory ? 1920 : 1080;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  const isEvolution = kind === "evo";
  const type = isEvolution ? TYPES[game.mbtiType] : null;
  const themeColor = isEvolution ? type.color : "#3b3552";

  // 背景：テーマ色に白い水玉
  context.fillStyle = themeColor;
  context.fillRect(0, 0, width, height);
  context.fillStyle = "rgba(255,255,255,.14)";
  for (let y = 0, row = 0; y < height + 36; y += 36, row++) {
    for (let x = row % 2 ? 18 : 0; x < width + 36; x += 36) {
      context.beginPath();
      context.arc(x, y, 5, 0, 7);
      context.fill();
    }
  }
  // 白いカード
  const margin = 54;
  roundedRectPath(context, margin, margin, width - 2 * margin, height - 2 * margin, 48);
  context.fillStyle = "#fffdf7";
  context.fill();
  context.lineWidth = 8;
  context.strokeStyle = INK;
  context.stroke();
  context.textAlign = "center";
  context.textBaseline = "alphabetic";

  const picture = await loadSvgImage(
    isEvolution ? petSvg(type.color, type.accessory, type.face) : TOMB_SVG,
  );
  const worst = worstHistoryEntry();
  const footer = `#お前のせいでMBTI　第${game.generation}世代・Day${dayNumberOf(game.clock)}`;

  /** 4つの軸のバー */
  const drawAxes = (x, y, barWidth, gap, fontSize) => {
    const scores = game.axisScores;
    [
      ["E", "I", scores.E],
      ["S", "N", scores.S],
      ["T", "F", scores.T],
      ["J", "P", scores.J],
    ].forEach(([plus, minus, score], index) => {
      const rowY = y + index * gap;
      context.font = `${fontSize}px ${PIXEL_FONT}`;
      context.fillStyle = score >= 0 ? themeColor : "#b8b2c8";
      context.fillText(plus, x + fontSize * 0.4, rowY + fontSize * 0.35);
      context.fillStyle = score < 0 ? themeColor : "#b8b2c8";
      context.fillText(minus, x + barWidth - fontSize * 0.4, rowY + fontSize * 0.35);
      const trackX = x + fontSize * 1.2;
      const trackWidth = barWidth - fontSize * 2.4;
      roundedRectPath(context, trackX, rowY - 12, trackWidth, 24, 12);
      context.fillStyle = "#ece7f6";
      context.fill();
      roundedRectPath(
        context,
        trackX,
        rowY - 12,
        (trackWidth * clamp(50 + score * 4, 6, 94)) / 100,
        24,
        12,
      );
      context.fillStyle = themeColor;
      context.fill();
    });
  };

  /** 「いちばんひどかった育成」の枠（縦長のときだけ） */
  const drawWorstBox = (y, boxHeight, fontSize) => {
    if (!worst) return;
    roundedRectPath(context, 120, y, width - 240, boxHeight, 28);
    context.fillStyle = "#ffe3ee";
    context.fill();
    context.fillStyle = "#c4245e";
    context.font = `800 ${fontSize * 0.8}px ${ROUND_FONT}`;
    context.fillText("いちばんひどかった育成", width / 2, y + fontSize * 1.4);
    context.fillStyle = INK;
    context.font = `800 ${fontSize}px ${ROUND_FONT}`;
    const text = `${describeMoment(worst.at)} ${worst.text}`;
    drawWrappedText(context, text, width / 2, y + fontSize * 2.8, width - 320, fontSize * 1.35, 2);
  };

  // 見出し
  context.fillStyle = INK;
  context.font = `${isStory ? 58 : 46}px ${PIXEL_FONT}`;
  context.fillText(
    isEvolution ? "育 成 証 明 書" : "死 亡 診 断 書",
    width / 2,
    isStory ? 200 : 150,
  );
  context.fillStyle = "#6b6480";
  context.font = `800 ${isStory ? 36 : 30}px ${ROUND_FONT}`;
  const typeNote = game.mbtiType ? "（" + game.mbtiType + "）" : "";
  context.fillText(
    isEvolution
      ? `${game.ownerName}の育て方のせいで`
      : `${game.ownerName}に育てられた${game.petName}${typeNote}`,
    width / 2,
    isStory ? 268 : 200,
  );

  const death = DEATHS[game.deathCause];
  if (isStory) {
    if (isEvolution) {
      context.fillStyle = themeColor;
      context.font = `240px ${PIXEL_FONT}`;
      context.fillText(game.mbtiType, width / 2, 520);
      context.drawImage(picture, 250, 520, 580, 580);
      context.fillStyle = INK;
      context.font = `800 58px ${ROUND_FONT}`;
      context.fillText(`${type.title}／${type.nickname}`, width / 2, 1150);
      context.font = `500 40px ${ROUND_FONT}`;
      context.fillStyle = "#4a4360";
      context.fillText(`「${withOwnerName(type.lines[0])}」`, width / 2, 1218);
      drawAxes(170, 1300, 740, 62, 44);
      drawWorstBox(1540, 210, 40);
    } else {
      context.drawImage(picture, 300, 300, 480, 480);
      context.fillStyle = "#6b6480";
      context.font = `800 40px ${ROUND_FONT}`;
      context.fillText("死因", width / 2, 850);
      context.fillStyle = "#c4245e";
      context.font = `800 74px ${ROUND_FONT}`;
      let y = drawWrappedText(context, death.title, width / 2, 945, width - 260, 90, 3);
      context.fillStyle = INK;
      context.font = `500 40px ${ROUND_FONT}`;
      y = drawWrappedText(context, death.description, width / 2, y + 40, width - 300, 58, 4);
      context.font = `800 44px ${ROUND_FONT}`;
      context.fillText(`享年 ${dayNumberOf(game.clock)}日目`, width / 2, y + 50);
      drawWorstBox(1540, 210, 40);
    }
    context.fillStyle = "#6b6480";
    context.font = `800 34px ${ROUND_FONT}`;
    context.fillText(footer, width / 2, height - 120);
  } else {
    if (isEvolution) {
      context.drawImage(picture, 90, 240, 420, 420);
      context.textAlign = "center";
      context.fillStyle = themeColor;
      context.font = `170px ${PIXEL_FONT}`;
      context.fillText(game.mbtiType, 760, 430);
      context.fillStyle = INK;
      context.font = `800 40px ${ROUND_FONT}`;
      drawWrappedText(context, `${type.title}／${type.nickname}`, 760, 505, 440, 50, 2);
      drawAxes(150, 690, 780, 46, 32);
      context.textAlign = "center";
    } else {
      context.drawImage(picture, 90, 250, 380, 380);
      context.fillStyle = "#c4245e";
      context.font = `800 56px ${ROUND_FONT}`;
      let y = drawWrappedText(context, death.title, 750, 340, 460, 70, 3);
      context.fillStyle = INK;
      context.font = `500 30px ${ROUND_FONT}`;
      y = drawWrappedText(context, death.description, 750, y + 20, 440, 44, 4);
      context.font = `800 36px ${ROUND_FONT}`;
      context.fillText(`享年 ${dayNumberOf(game.clock)}日目`, 750, y + 30);
    }
    if (worst) {
      context.fillStyle = INK;
      context.font = `800 30px ${ROUND_FONT}`;
      const text = `いちばんひどかった：${describeMoment(worst.at)} ${worst.text}`;
      drawWrappedText(context, text, width / 2, isEvolution ? 880 : 860, width - 240, 40, 2);
    }
    context.fillStyle = "#6b6480";
    context.font = `800 28px ${ROUND_FONT}`;
    context.fillText(footer, width / 2, height - 100);
  }
  return canvas;
}

/**
 * シェア画面を開く：画像のプレビュー、サイズ切りかえ、保存、シェア、テキストコピー、Xに投稿。
 * @param kind "evo"（進化）/ "death"（死亡）
 */
export function showShareDialog(kind) {
  const game = state.game;
  let size = "story";
  let imageBlob = null;
  let imageUrl = null;
  let drawing = false;
  const goBack = kind === "evo" ? showResult : () => showDeathCertificate(false, true);
  const shareText = kind === "evo" ? evolutionShareText() : deathShareText();
  openDialog(
    `<h2>${kind === "evo" ? "育成証明書" : "死亡診断書"}をシェア</h2><div class="seg"><button data-sz="story" class="on">ストーリー 9:16</button><button data-sz="sq">X・インスタ 1:1</button></div><div class="prev" id="prev"><p class="small">生成中…</p></div>
  <div class="btns"><button class="b p" id="sv" hidden>画像を保存</button><button class="b k" id="sh">シェア</button></div>
  <div class="btns"><button class="b" id="cp">テキストをコピー</button><a class="b" href="https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}" target="_blank" rel="noopener">Xに投稿</a></div>
  <p class="small" id="hint">画像は長押しでも保存できます。</p><div class="btns"><button class="b g" id="bk">もどる</button></div>`,
    { locked: kind === "death", pausesTime: true },
  );

  /** 今のサイズで画像を作り直して、プレビューに出す */
  const redrawPreview = async () => {
    if (drawing) return;
    drawing = true;
    findElement("#prev").innerHTML = '<p class="small">生成中…</p>';
    try {
      const canvas = await drawShareCard(kind, size);
      imageBlob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      if (imageUrl) URL.revokeObjectURL(imageUrl);
      imageUrl = URL.createObjectURL(imageBlob);
      const preview = new Image();
      preview.alt = "シェア画像";
      preview.src = imageUrl;
      findElement("#prev").replaceChildren(preview);
    } catch (error) {
      findElement("#prev").innerHTML =
        '<p class="small">画像を作れませんでした。テキストでシェアしてね。</p>';
    }
    drawing = false;
  };
  redrawPreview();
  unlockAchievement("share");
  if (downloadsCapability) {
    downloadsCapability.then((downloads) => {
      const saveButton = findElement("#sv");
      if (downloads && saveButton) saveButton.hidden = false;
    });
  }

  dialogCard.onclick = async (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.sz) {
      size = button.dataset.sz;
      dialogCard
        .querySelectorAll("[data-sz]")
        .forEach((other) => other.classList.toggle("on", other === button));
      redrawPreview();
      return;
    }
    if (button.id === "sv" && imageBlob) {
      const downloads = await downloadsCapability;
      if (!downloads) return;
      try {
        await downloads.save({
          filename: `omaesei-${kind === "evo" ? game.mbtiType : game.deathCause}-${size}.png`,
          data: imageBlob,
        });
        button.textContent = "保存した！";
      } catch (error) {
        const code = error && error.code;
        if (code === "declined") button.textContent = "キャンセルした";
        else if (code === "rate_limited") button.textContent = "少し待ってもう一度";
        else {
          button.hidden = true;
          findElement("#hint").textContent =
            "この画面では保存できません。画像を長押しして保存してね。";
        }
      }
      return;
    }
    if (button.id === "sh") {
      // スマホのシェア機能が使えれば画像ごとシェア。使えなければ文だけコピーして案内する
      let shared = false;
      try {
        if (imageBlob && navigator.canShare) {
          const file = new File([imageBlob], "omaesei.png", { type: "image/png" });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], text: shareText });
            shared = true;
          }
        }
      } catch (error) {
        if (error && error.name === "AbortError") shared = true;
      }
      if (!shared) {
        await copyText(shareText, null);
        findElement("#hint").textContent =
          "シェア文をコピーしました。画像を長押しで保存して、TikTok・インスタ・Xに貼ってね。";
        playSound("pop");
      }
      return;
    }
    if (button.id === "cp") return copyText(shareText, button);
    if (button.id === "bk") {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
      goBack();
    }
  };
}
