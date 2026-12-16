/**
 * 時間帯（深夜・朝・昼・夕方・夜）の名前と、液晶の部屋の配色。
 */
/** 時間帯のキー → 画面に出す日本語 */
export const PERIOD_LABELS = {
  late: "深夜",
  morning: "朝",
  day: "昼",
  evening: "夕方",
  night: "夜",
};

/**
 * 時間帯ごとの部屋の色。
 * skyTop/skyBottom: 窓の空のグラデーション、wall/wallStripe: 壁と縦じま、
 * floor/floorLine: 床と床板の線、outline: 窓枠や棚などの濃い色
 */
export const ROOM_PALETTES = {
  morning: {
    skyTop: "#bfe6ff",
    skyBottom: "#ffe2b8",
    wall: "#f4ead0",
    wallStripe: "#ebdfc0",
    floor: "#d9b98c",
    floorLine: "#c9a578",
    outline: "#3a2f22",
  },
  day: {
    skyTop: "#6fc4ff",
    skyBottom: "#c8ecff",
    wall: "#f6efdc",
    wallStripe: "#ede3c8",
    floor: "#d4b083",
    floorLine: "#c19d70",
    outline: "#3a2f22",
  },
  evening: {
    skyTop: "#ff8a5c",
    skyBottom: "#a86bd6",
    wall: "#f1d6c2",
    wallStripe: "#e6c6b0",
    floor: "#b98a68",
    floorLine: "#a77a5a",
    outline: "#3a2622",
  },
  night: {
    skyTop: "#151f4a",
    skyBottom: "#2c3a78",
    wall: "#5f638f",
    wallStripe: "#575b86",
    floor: "#45436b",
    floorLine: "#3c3a62",
    outline: "#1a1630",
  },
  late: {
    skyTop: "#070b24",
    skyBottom: "#141a45",
    wall: "#34365f",
    wallStripe: "#2f3158",
    floor: "#27264a",
    floorLine: "#222142",
    outline: "#0e0c20",
  },
};
