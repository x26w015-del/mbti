/**
 * 「ごはん」「おでかけ」「しゅみ」で出てくる選択肢。
 *
 * 共通の項目
 * - name / note: ボタンに出る名前と小さい説明
 * - letters: 選ぶとこの方向に性格が1ずつ傾く（例："SJ"）
 * - reaction: 選んだあとにぷにが言うセリフの候補
 *
 * ごはんだけの項目
 * - sweet: 甘いもの。食べさせすぎると「ニート化」に近づく
 * - lateNightSpecial: 深夜に食べさせると、ひどかった育成として重めに記録される
 * - phoneAddiction: スマホ依存度がこの分だけ上がる
 *
 * おでかけ・しゅみの項目
 * - stressRelief: ストレスがこの分だけ下がる（マイナスなら上がる）
 * - sleepCost: 睡眠がこの分（分）だけ削られる
 * - isGacha: ガチャ（当たり外れのセリフと回数カウントがある）
 */
export const FOODS = [
  {
    name: "いつもの定食",
    note: "毎日同じ時間に同じもの",
    letters: "SJ",
    reaction: "安定の味。これでいい",
  },
  {
    name: "謎の新作スイーツ",
    note: "見たことない色してる",
    letters: "NP",
    reaction: "舌が未来に行った",
    sweet: true,
  },
  {
    name: "みんなでたこパ",
    note: "具は各自持ち寄り",
    letters: "EF",
    reaction: "わいわい最高〜",
  },
  {
    name: "プロテインと鶏むね",
    note: "効率こそ正義",
    letters: "TJ",
    reaction: "タンパク質、充填完了",
  },
  {
    name: "深夜のラーメン",
    note: "背脂マシマシ",
    letters: "P",
    reaction: "罪の味がする",
    lateNightSpecial: true,
  },
  {
    name: "映えパンケーキ",
    note: "食べる前に30枚撮る",
    letters: "ES",
    reaction: "まだ食べないで、撮るから",
    sweet: true,
    phoneAddiction: 1,
  },
  {
    name: "おばあちゃんの煮物",
    note: "実家の安心感",
    letters: "SF",
    reaction: "なんか泣きそう",
  },
  {
    name: "コンビニ新作ぜんぶ買い",
    note: "迷ったら全部",
    letters: "NP",
    reaction: "財布は軽い。心も軽い",
    sweet: true,
  },
];

export const OUTINGS = [
  {
    name: "クラブでオール",
    note: "睡眠は犠牲になった",
    letters: "EP",
    stressRelief: 18,
    reaction: "耳がキーンってしてる",
    sleepCost: 300,
  },
  {
    name: "ひとりで美術館",
    note: "静かに感性を磨く",
    letters: "IN",
    stressRelief: 12,
    reaction: "あの絵、わたしだった",
  },
  {
    name: "みんなでBBQ",
    note: "肉と陽キャ",
    letters: "ESF",
    stressRelief: 14,
    reaction: "炭のにおいが青春",
  },
  {
    name: "ディベート大会",
    note: "相手を論破しにいく",
    letters: "ET",
    stressRelief: 8,
    reaction: "3人泣かせた",
  },
  {
    name: "推しのライブ遠征",
    note: "夜行バスで6時間",
    letters: "EFP",
    stressRelief: 20,
    reaction: "推しと目が合った（気がする）",
    sleepCost: 180,
  },
  {
    name: "図書館で自習",
    note: "計画どおりに3時間",
    letters: "IJS",
    stressRelief: 6,
    reaction: "予定どおり。完璧",
  },
  {
    name: "アニメの聖地巡礼",
    note: "あのシーンの電柱に会いに",
    letters: "INF",
    stressRelief: 12,
    reaction: "この電柱…本物だ…",
  },
];

export const HOBBIES = [
  {
    name: "論文を読みあさる",
    note: "知識こそ快楽",
    letters: "INT",
    stressRelief: 8,
    reaction: "世界の解像度が上がった",
  },
  {
    name: "推しの絵を描く",
    note: "尊さを形に",
    letters: "NF",
    stressRelief: 12,
    reaction: "描けた。尊い",
  },
  {
    name: "計画表どおり筋トレ",
    note: "1分たりとも狂わせない",
    letters: "SJT",
    stressRelief: 8,
    reaction: "筋肉は裏切らない",
  },
  {
    name: "ガチャを回す",
    note: "爆死もまた人生",
    letters: "P",
    stressRelief: 14,
    reaction: "",
    phoneAddiction: 1,
    isGacha: true,
  },
  {
    name: "ストーリー更新",
    note: "今日も存在証明",
    letters: "E",
    stressRelief: 6,
    reaction: "いいね来た？来た？",
    phoneAddiction: 1.5,
  },
  {
    name: "エゴサーチ",
    note: "自分の評判をチェック",
    letters: "IF",
    stressRelief: -4,
    reaction: "見なきゃよかった",
    phoneAddiction: 1.5,
  },
  {
    name: "家計簿アプリ",
    note: "1円単位で管理",
    letters: "SJ",
    stressRelief: 6,
    reaction: "今月+12円。勝ち",
  },
  {
    name: "作曲（DTM）",
    note: "深夜に神曲が降ってくる",
    letters: "NP",
    stressRelief: 12,
    reaction: "これ、バズる気がする",
  },
];
