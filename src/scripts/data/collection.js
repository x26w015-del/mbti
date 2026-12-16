/**
 * 着せ替えシェルと実績（トロフィー）の一覧。
 */
/**
 * 筐体の着せ替え。キーは CSS の [data-skin="..."] と対応している。
 * - swatch: 設定画面の丸い見本の background（CSS の値をそのまま入れている）
 * - unlockAt: 性格図鑑がこの数そろうまで選べない
 */
export const SKINS = {
  pink: {
    label: "バブルガムピンク",
    swatch: "#ff4d8d",
  },
  skeleton: {
    label: "スケルトンパープル",
    swatch: "rgba(140,92,230,.7)",
  },
  gal: {
    label: "平成ギャルシルバー",
    swatch: "linear-gradient(135deg,#f6f7fb,#9aa1b2,#e9ebf1)",
  },
  neon: {
    label: "サイバーネオン",
    swatch: "#0c0b18;box-shadow:0 0 0 2px #5ff6ff,0 0 8px #ff2fd0",
  },
  gold: {
    label: "黄金",
    swatch: "linear-gradient(140deg,#ffe58a,#d9a514,#fff1b0)",
    unlockAt: 8,
  },
};

/** 実績。キーは engine.js の unlockAchievement() に渡す ID */
export const ACHIEVEMENTS = {
  evo1: {
    title: "はじめての進化",
    description: "7日間生き延びさせた",
  },
  dex4: {
    title: "性格コレクター",
    description: "図鑑4種",
  },
  dex8: {
    title: "性格マニア",
    description: "図鑑8種。黄金シェル解放",
  },
  dex16: {
    title: "全人格制覇",
    description: "16タイプコンプリート",
  },
  death1: {
    title: "はじめての死",
    description: "1回死なせた",
  },
  hidden: {
    title: "闇を見た",
    description: "隠し死因を発見",
  },
  deathall: {
    title: "死因コンプリート",
    description: "9種の死因すべて",
  },
  clutch: {
    title: "ギリ生存",
    description: "残り30分以内にお世話",
  },
  night5: {
    title: "深夜の住人",
    description: "深夜に5回お世話",
  },
  gacha10: {
    title: "ガチャ廃人",
    description: "ガチャを10回引かせた",
  },
  ign3: {
    title: "既読無視の達人",
    description: "3回連続で既読無視",
  },
  gen2: {
    title: "二世誕生",
    description: "2世代目を進化させた",
  },
  compat: {
    title: "相性厨",
    description: "相性診断をした",
  },
  share: {
    title: "拡散希望",
    description: "シェア画像をつくった",
  },
};
