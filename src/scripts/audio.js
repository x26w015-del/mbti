/**
 * このファイルは何か：効果音とバイブ。
 * 音声ファイルは使わず、Web Audio API でピコピコ音をその場で作って鳴らす。
 */
import { state } from "./core/state.js";

let audioContext = null;

/**
 * 1つの音を鳴らす。
 * @param frequency 高さ（Hz）
 * @param duration 長さ（秒）
 * @param options at=何秒後に鳴らすか、type=波の形、to=最後に向かう高さ、volume=音量
 */
function beep(frequency, duration, options = {}) {
  if (!audioContext) return;
  const startAt = audioContext.currentTime + (options.at || 0);
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = options.type || "square";
  oscillator.frequency.setValueAtTime(frequency, startAt);
  if (options.to) oscillator.frequency.exponentialRampToValueAtTime(options.to, startAt + duration);
  // プツッと鳴らないように、音量を一瞬で上げてから duration かけて0近くまで下げる
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(options.volume || 0.06, startAt + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + duration + 0.03);
}

/** 効果音の名前 → 鳴らし方 */
const SOUNDS = {
  tap: () => beep(1046, 0.035, { volume: 0.035 }),
  select: () => {
    beep(660, 0.06);
    beep(990, 0.09, { at: 0.06 });
  },
  eat: () => {
    beep(520, 0.06);
    beep(390, 0.06, { at: 0.09 });
    beep(520, 0.07, { at: 0.18 });
  },
  drink: () => beep(280, 0.2, { to: 900, type: "triangle", volume: 0.09 }),
  bath: () => {
    [0, 1, 2, 3].forEach((i) => beep(700 + i * 180, 0.06, { at: i * 0.06, type: "triangle" }));
  },
  sleep: () => {
    [660, 550, 440].forEach((frequency, i) =>
      beep(frequency, 0.15, { at: i * 0.15, type: "triangle" }),
    );
  },
  alert: () => {
    beep(1320, 0.07);
    beep(1320, 0.07, { at: 0.12 });
  },
  warn: () => beep(150, 0.28, { type: "sawtooth", volume: 0.05 }),
  pop: () => beep(1200, 0.05, { to: 1800, volume: 0.04 }),
  refuse: () => {
    beep(220, 0.1);
    beep(160, 0.16, { at: 0.1 });
  },
  /** しゃべっている風のランダムな短い音 */
  voice: () => {
    for (let i = 0; i < 5; i++) {
      beep(500 + Math.random() * 500, 0.04, { at: i * 0.06, volume: 0.04 });
    }
  },
  achievement: () => {
    [784, 988, 1175, 1568].forEach((frequency, i) => beep(frequency, 0.1, { at: i * 0.07 }));
  },
  evolve: () => {
    [523, 659, 784, 1047, 784, 1047].forEach((frequency, i) =>
      beep(frequency, 0.16, { at: i * 0.13 }),
    );
    [523, 659, 784, 1047].forEach((frequency) => beep(frequency, 1, { at: 0.82, volume: 0.04 }));
  },
  /** 少しずらした2音を重ねて、わざと不協和音にしている */
  death: () => {
    [
      [220, 233],
      [196, 208],
      [147, 156],
    ].forEach(([low, high], i) => {
      beep(low, 0.42, { at: i * 0.4, type: "sawtooth", volume: 0.045 });
      beep(high, 0.42, { at: i * 0.4, type: "sawtooth", volume: 0.045 });
    });
  },
  reelTick: () => beep(1800, 0.025, { volume: 0.03 }),
  reelStop: () => {
    beep(1319, 0.09, { volume: 0.07 });
    beep(1760, 0.12, { at: 0.07, volume: 0.06 });
  },
  explosion: () => {
    beep(90, 0.6, { to: 40, type: "sawtooth", volume: 0.16 });
    [0, 0.08, 0.16].forEach((at) =>
      beep(400 + Math.random() * 400, 0.08, { at, to: 100, volume: 0.05 }),
    );
  },
  surprise: () => {
    beep(500, 0.12, { to: 900, type: "sine", volume: 0.07 });
    beep(900, 0.12, { at: 0.14, to: 500, type: "sine", volume: 0.07 });
  },
  boing: () => beep(300, 0.25, { to: 700, type: "sine", volume: 0.09 }),
};

/**
 * 音を出せるようにする。
 * スマホのブラウザは、ユーザーが画面に触れたあとでないと音を出せないので、タップのたびに呼ぶ。
 */
export function unlockAudio() {
  try {
    if (!audioContext) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) audioContext = new AudioContextClass();
    }
    if (audioContext && audioContext.state === "suspended") audioContext.resume();
  } catch (error) {}
}

/** 効果音を鳴らす。消音中や、まだ音を出せない状態なら何もしない */
export function playSound(name) {
  if (state.collection.muted || !audioContext || audioContext.state !== "running") return;
  SOUNDS[name]();
}

/** スマホを震わせる（設定でバイブがオフなら何もしない） */
export function vibrate(pattern) {
  if (state.collection.vibration) {
    try {
      navigator.vibrate && navigator.vibrate(pattern);
    } catch (error) {}
  }
}
