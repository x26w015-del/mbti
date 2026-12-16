/**
 * ぷにから話しかけてくる質問（会話イベント）。
 * 選んだ答えの letters（例："E" や "SJ"）の方向に、性格の4つの軸が傾く。
 * {n} は育ての親の名前に置きかわる。
 */
export const EVENTS = [
  {
    question: "最近映画見てないなぁ…どんなのが{n}のおすすめ？",
    choices: [
      {
        label: "みんなでワイワイ観るアクション！",
        letters: "E",
      },
      {
        label: "ひとりで考察する難解なやつ",
        letters: "I",
      },
      {
        label: "泣けるヒューマンドラマ",
        letters: "F",
      },
      {
        label: "伏線回収が論理的なミステリー",
        letters: "T",
      },
    ],
  },
  {
    question: "旅行いくなら、どっち派？",
    choices: [
      {
        label: "分刻みのしおりを作る",
        letters: "J",
      },
      {
        label: "ノープランで現地のノリ",
        letters: "P",
      },
    ],
  },
  {
    question: "友達2人がケンカしてる…どうしよ",
    choices: [
      {
        label: "どっちが正しいか事実を整理しな",
        letters: "T",
      },
      {
        label: "まず2人の気持ちを聞いてあげて",
        letters: "F",
      },
    ],
  },
  {
    question: "休みの日、なにしてたい？",
    choices: [
      {
        label: "人に会いまくる",
        letters: "E",
      },
      {
        label: "布団と一体化する",
        letters: "I",
      },
    ],
  },
  {
    question: "あの雲、なにに見える？",
    choices: [
      {
        label: "ただの積乱雲",
        letters: "S",
      },
      {
        label: "宇宙クジラの卵",
        letters: "N",
      },
    ],
  },
  {
    question: "宿題の締め切り、明日なんだけど…",
    choices: [
      {
        label: "え、もう終わってるでしょ？",
        letters: "J",
      },
      {
        label: "今夜から本気出せばいける",
        letters: "P",
      },
    ],
  },
  {
    question: "告白されたら、どう決める？",
    choices: [
      {
        label: "メリデメ表を作る",
        letters: "T",
      },
      {
        label: "ときめいたら即OK",
        letters: "F",
      },
    ],
  },
  {
    question: "新しいゲーム買った！まず何する？",
    choices: [
      {
        label: "説明書を全部読む",
        letters: "SJ",
      },
      {
        label: "説明書？捨てた",
        letters: "NP",
      },
    ],
  },
  {
    question: "パーティ誘われた…行くべき？",
    choices: [
      {
        label: "行け。主役になれ",
        letters: "E",
      },
      {
        label: "体調不良ってことにしな",
        letters: "I",
      },
    ],
  },
  {
    question: "将来なにになったらいいと思う？",
    choices: [
      {
        label: "安定の公務員",
        letters: "SJ",
      },
      {
        label: "宇宙で起業",
        letters: "NE",
      },
    ],
  },
  {
    question: "道で泣いてる人がいた…",
    choices: [
      {
        label: "すぐ声かけてハンカチ渡しな",
        letters: "FE",
      },
      {
        label: "まず状況を観察しな",
        letters: "TI",
      },
    ],
  },
  {
    question: "部屋、めっちゃ散らかってきた",
    choices: [
      {
        label: "今すぐラベリング収納",
        letters: "J",
      },
      {
        label: "散らかってる方が落ち着く",
        letters: "P",
      },
    ],
  },
  {
    question: "{n}って占い信じる？",
    choices: [
      {
        label: "統計的に意味ない",
        letters: "TS",
      },
      {
        label: "運命ってあると思う",
        letters: "FN",
      },
    ],
  },
  {
    question: "グループLINEが未読100件…",
    choices: [
      {
        label: "全部読んでスタンプ返す",
        letters: "EF",
      },
      {
        label: "通知オフ。それが答え",
        letters: "IT",
      },
    ],
  },
  {
    question: "昨日見た夢の話していい？",
    choices: [
      {
        label: "聞く聞く！一緒に考察しよ",
        letters: "N",
      },
      {
        label: "夢より今日の晩ごはんの話しよ",
        letters: "S",
      },
    ],
  },
  {
    question: "ルールって破るためにある？",
    choices: [
      {
        label: "ルールは守るためにある",
        letters: "JS",
      },
      {
        label: "バレなきゃセーフ",
        letters: "P",
      },
    ],
  },
  {
    question: "インスタのストーリー、毎日上げるべき？",
    choices: [
      {
        label: "毎日上げて存在証明",
        letters: "E",
      },
      {
        label: "親しい友達限定で月1",
        letters: "I",
      },
      {
        label: "ストーリーで哲学を語る",
        letters: "N",
      },
    ],
  },
  {
    question: "「MBTIなに？」って聞かれたらどうする？",
    choices: [
      {
        label: "当たってるよね〜って盛り上がる",
        letters: "EF",
      },
      {
        label: "16分類で人間測れる？ってマジレス",
        letters: "TN",
      },
      {
        label: "まだ確定してない（ガチ）",
        letters: "P",
      },
    ],
  },
  {
    question: "バイトのシフト、急に代わってって言われた",
    choices: [
      {
        label: "予定崩れるから断る",
        letters: "J",
      },
      {
        label: "困ってるなら代わる",
        letters: "F",
      },
      {
        label: "時給上がるなら考える",
        letters: "T",
      },
    ],
  },
  {
    question: "推しの熱愛報道が出た…",
    choices: [
      {
        label: "推しの幸せが私の幸せ",
        letters: "F",
      },
      {
        label: "ソース確認するまで信じない",
        letters: "TS",
      },
      {
        label: "担降りして新しい沼へ",
        letters: "NP",
      },
    ],
  },
  {
    question: "深夜2時、テンションおかしくなってきた",
    choices: [
      {
        label: "今から友達と通話する",
        letters: "EP",
      },
      {
        label: "寝ろ。明日に響く",
        letters: "J",
      },
      {
        label: "謎のポエムを書き始める",
        letters: "NF",
      },
    ],
  },
  {
    question: "好きな人のストーリーに足跡つけちゃった",
    choices: [
      {
        label: "むしろリアクション送る",
        letters: "E",
      },
      {
        label: "一旦スマホを投げる",
        letters: "I",
      },
      {
        label: "偶然を装う理論を組み立てる",
        letters: "TN",
      },
    ],
  },
  {
    question: "TikTokで流れてきたダンス、踊る？",
    choices: [
      {
        label: "撮って即投稿",
        letters: "EP",
      },
      {
        label: "完璧になるまで練習してから",
        letters: "JS",
      },
      {
        label: "踊らない。見る専",
        letters: "I",
      },
    ],
  },
  {
    question: "バイト先の店長が理不尽すぎる",
    choices: [
      {
        label: "証拠を集めて論破",
        letters: "TJ",
      },
      {
        label: "同僚と愚痴大会",
        letters: "EF",
      },
      {
        label: "何も言わずにバックれる",
        letters: "IP",
      },
    ],
  },
  {
    question: "卒業旅行どこ行く？",
    choices: [
      {
        label: "王道のハワイ",
        letters: "S",
      },
      {
        label: "誰も知らない島",
        letters: "N",
      },
      {
        label: "行き先はくじ引き",
        letters: "P",
      },
    ],
  },
  {
    question: "誕生日プレゼント、何がうれしい？",
    choices: [
      {
        label: "実用的なもの",
        letters: "ST",
      },
      {
        label: "手紙がいちばん",
        letters: "F",
      },
      {
        label: "サプライズならなんでも",
        letters: "NP",
      },
    ],
  },
  {
    question: "BeRealの通知きた！",
    choices: [
      {
        label: "2分以内に即撮る",
        letters: "EJ",
      },
      {
        label: "盛れるまで粘る",
        letters: "P",
      },
      {
        label: "通知オフにしてる",
        letters: "I",
      },
    ],
  },
  {
    question: "恋人に求めるものは？",
    choices: [
      {
        label: "話が論理的",
        letters: "T",
      },
      {
        label: "価値観の一致",
        letters: "FN",
      },
      {
        label: "一緒にいて楽しい",
        letters: "EP",
      },
    ],
  },
  {
    question: "レポートのテーマが決まんない",
    choices: [
      {
        label: "AIに聞いて効率よく",
        letters: "TS",
      },
      {
        label: "自分が気になることを掘る",
        letters: "N",
      },
      {
        label: "締め切り直前に降ってくる",
        letters: "P",
      },
    ],
  },
  {
    question: "友達が髪切ってきた！なんて言う？",
    choices: [
      {
        label: "似合う！天才！",
        letters: "FE",
      },
      {
        label: "前の方がよかったって正直に",
        letters: "T",
      },
      {
        label: "え、切った？（気づかない）",
        letters: "SI",
      },
    ],
  },
  {
    question: "初対面の人と2人きりになった…",
    choices: [
      {
        label: "話題を振りまくる",
        letters: "E",
      },
      {
        label: "スマホを見て耐える",
        letters: "I",
      },
      {
        label: "相手を観察して分析する",
        letters: "TI",
      },
    ],
  },
  {
    question: "宝くじで3億当たったらどうする？",
    choices: [
      {
        label: "全額インデックス投資",
        letters: "TJ",
      },
      {
        label: "とりあえず世界一周",
        letters: "NP",
      },
      {
        label: "家族と友達に配る",
        letters: "F",
      },
    ],
  },
  {
    question: "SNSで炎上してる人を見つけた",
    choices: [
      {
        label: "引用で一言いう",
        letters: "ET",
      },
      {
        label: "そっと見守る",
        letters: "IF",
      },
      {
        label: "経緯を全部調べる",
        letters: "NT",
      },
    ],
  },
  {
    question: "カラオケで最初に歌う曲は？",
    choices: [
      {
        label: "みんな知ってる定番",
        letters: "SE",
      },
      {
        label: "誰も知らない神曲",
        letters: "NI",
      },
      {
        label: "盛り上がるなら何でも",
        letters: "P",
      },
    ],
  },
  {
    question: "集合時間、何分前に着く？",
    choices: [
      {
        label: "10分前行動が基本",
        letters: "J",
      },
      {
        label: "ジャストに滑り込む",
        letters: "S",
      },
      {
        label: "集合時間に「15分遅れる」と送る",
        letters: "P",
      },
    ],
  },
  {
    question: "推しのグッズ、いくつ買う？",
    choices: [
      {
        label: "観賞用・保存用・布教用",
        letters: "JS",
      },
      {
        label: "目が合った分だけ",
        letters: "PF",
      },
      {
        label: "推しは心の中にいる",
        letters: "NI",
      },
    ],
  },
  {
    question: "失恋した友達になんて言う？",
    choices: [
      {
        label: "次いこ次！",
        letters: "ET",
      },
      {
        label: "朝まで話聞くよ",
        letters: "F",
      },
      {
        label: "失恋ソングのプレイリスト送る",
        letters: "NI",
      },
    ],
  },
  {
    question: "バイト代入った！どうする？",
    choices: [
      {
        label: "即、推しに課金",
        letters: "PF",
      },
      {
        label: "貯金と積立",
        letters: "JT",
      },
      {
        label: "友達とパーッと焼肉",
        letters: "E",
      },
    ],
  },
  {
    question: "今日のコーデ、決まらない",
    choices: [
      {
        label: "毎日同じ服（制服化）",
        letters: "SJ",
      },
      {
        label: "気分で原宿系",
        letters: "NP",
      },
      {
        label: "流行りをチェックして合わせる",
        letters: "ES",
      },
    ],
  },
  {
    question: "AIに仕事奪われるってホント？",
    choices: [
      {
        label: "AIを使う側になる",
        letters: "TJ",
      },
      {
        label: "人の気持ちは奪えない",
        letters: "F",
      },
      {
        label: "AIと友達になる",
        letters: "NE",
      },
    ],
  },
  {
    question: "既読スルーされて3時間たつ…",
    choices: [
      {
        label: "追いLINEする",
        letters: "E",
      },
      {
        label: "何がいけなかったか分析する",
        letters: "TI",
      },
      {
        label: "布団でぴえんする",
        letters: "F",
      },
    ],
  },
  {
    question: "学校（会社）やめたい…",
    choices: [
      {
        label: "辞める前に計画を立てな",
        letters: "JT",
      },
      {
        label: "気持ちが大事。休みな",
        letters: "F",
      },
      {
        label: "明日やめよう。今やめよう",
        letters: "P",
      },
    ],
  },
  {
    question: "MBTIの相性診断って信じる？",
    choices: [
      {
        label: "ネタとして楽しむ",
        letters: "EP",
      },
      {
        label: "根拠ないよね",
        letters: "T",
      },
      {
        label: "ちょっと気にしちゃう",
        letters: "F",
      },
    ],
  },
  {
    question: "エモい写真撮りに行こ？",
    choices: [
      {
        label: "フィルムカメラで夕焼け",
        letters: "NF",
      },
      {
        label: "スマホで十分でしょ",
        letters: "ST",
      },
      {
        label: "撮るより目に焼き付ける",
        letters: "I",
      },
    ],
  },
  {
    question: "誰かに見られてる気がする…",
    choices: [
      {
        label: "気のせい。科学的に",
        letters: "ST",
      },
      {
        label: "前世の因縁かも",
        letters: "NF",
      },
      {
        label: "それ、私だよ",
        letters: "E",
      },
    ],
  },
];

/** 放っておくと勝手に起きるハプニング。text が吹き出しに出て、letters の方向に性格が少し動く */
export const HAPPENINGS = [
  {
    text: "勝手にスマホで謎のサプリをポチった",
    letters: "P",
  },
  {
    text: "鏡の自分にケンカを売って負けた",
    letters: "ET",
  },
  {
    text: "急に悟りを開いた（3秒で戻った）",
    letters: "N",
  },
  {
    text: "知らない人のストーリーに長文DMを送った",
    letters: "EF",
  },
  {
    text: "部屋の隅で哲学してた",
    letters: "IN",
  },
  {
    text: "冷蔵庫のプリンに名前を書いた",
    letters: "J",
  },
  {
    text: "UFOにさらわれかけて、丁寧に断った",
    letters: "T",
  },
  {
    text: "推しの夢を見て号泣した",
    letters: "F",
  },
  {
    text: "なぜか確定申告してた",
    letters: "SJ",
  },
  {
    text: "壁に向かってプレゼンしてた",
    letters: "ET",
  },
  {
    text: "観葉植物に人生相談してた",
    letters: "IF",
  },
  {
    text: "美容院を予約した（髪はない）",
    letters: "P",
  },
  {
    text: "自分のMBTIを3回診断し直した",
    letters: "N",
  },
  {
    text: "エアコンのリモコンと同盟を結んだ",
    letters: "E",
  },
];
