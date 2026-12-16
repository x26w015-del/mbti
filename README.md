# お前のせいでMBTI

7日間で白いスライム「ぷに」を育てる、ネタ系の育成ゲームです。
お世話のしかたや会話での答え方によって性格（E/I・S/N・T/F・J/P）が傾き、
7日目に16タイプのどれかに進化します。お世話を放っておくと死にます。

- 公開ページ：https://x26w015-del.github.io/mbti/
- スマホ向け。ホーム画面に追加するとアプリのように全画面で遊べます。
- サーバーはありません。データはすべてブラウザの localStorage に保存され、外部には送りません。

## フォルダの見方

```
index.html          公開用の完成品（ビルドで自動生成。直接編集しない）
sw.js               オフライン用 Service Worker（ビルドで自動生成）
manifest.json       ホーム画面に追加したときの名前・アイコンの設定
icon.svg, icon-*.png アイコン
.nojekyll           GitHub Pages にファイルをそのまま公開させるための空ファイル

src/
  index.html        画面の骨組み（HTML）のテンプレート
  sw.js             Service Worker の元ファイル
  styles/           見た目（CSS）。ビルド時にこの順でつながる
    base.css          色・フォントなどの共通設定
    header.css        上部のロゴとボタン
    device.css        ゲーム機の本体・液晶・部屋・ぷに
    controls.css      お世話ボタンとゲージ
    dialog.css        シート（ポップアップ）と通知
    screens.css       結果・図鑑・設定などの各画面
    intro.css         タイトル画面
    effects.css       進化の演出などの動き
  scripts/          動き（JavaScript）
    main.js           入口。ボタンをつなぎ、時間を進めるループを回す
    audio.js          効果音（Web Audio で 8bit 風の音を作る）と振動
    core/             ゲームの中心（画面に依存しない部分）
      state.js          今の状態（育成中のデータ・図鑑・画面の一時状態）
      storage.js        localStorage への保存と、古い保存形式の変換
      engine.js         時間の進行・死亡判定・進化・会話イベント
      personality.js    性格の採点（4つの軸）とタイプの決定
      time.js           ゲーム内時間の計算と表示
      utils.js          小さな便利関数
    data/             文章や数値のデータ（ここを書きかえると中身が変わる）
      types.js          16タイプの名前・色・セリフ・相性
      events.js         会話イベントの質問と選択肢、ハプニング
      choices.js        ごはん・おでかけ・しゅみの選択肢
      deaths.js         死因
      lines.js          ぷにのひとりごと
      collection.js     着せ替えと実績
      periods.js        時間帯ごとの部屋の色
    art/              絵（SVG を文字列で作る）
      pet.js            ぷにの絵
      room.js           部屋の絵
    ui/               メイン画面まわり
      render.js         メイン画面の描画
      actions.js        お世話ボタンを押したときの処理
      dialog.js         シート・通知・吹き出しなどの共通部品
    screens/          各画面
      intro.js          タイトル・名前・時間の流れの選択
      result.js         進化の演出・結果・死亡診断書
      collection.js     図鑑・プロフィール・相性診断
      settings.js       設定・開発者モード
      share.js          シェア画像の作成
      away.js           留守中レポート
tools/build.mjs     ビルドスクリプト
```

## 読む順番のコツ

1. `src/scripts/main.js` … アプリ全体の流れ（起動 → ループ → ボタン）をつかむ
2. `src/scripts/core/state.js` … どんなデータを持っているか
3. `src/scripts/core/engine.js` … 時間が進むと何が起きるか（ここがゲームの心臓）
4. `src/scripts/core/personality.js` … 性格の採点のしくみ
5. `src/scripts/ui/actions.js` … ボタンを押したときに性格がどう傾くか
6. あとは `screens/` の気になる画面を開く

文章やバランスを変えたいだけなら、`src/scripts/data/` だけ見れば足ります。

### 採点のしくみ（かんたんに）

性格は E・S・T・J の4つの数値で持っています。プラスなら E/S/T/J、マイナスなら I/N/F/P です。
お世話や会話の選択肢には `"EF"` や `"NP"` のような文字がついていて、
選ぶとその文字の方向へ点数が動きます（会話の答えは2点、お世話は1点など、重みは場面ごとに違います）。
7日目に4つの数値の符号を見てタイプを決めます（ちょうど0のときは、生まれたときに決めた乱数で決まります）。

## ビルドと公開の手順

必要なもの：Node.js 18 以上

```sh
npm install        # 初回だけ
npm run build      # src/ から直下の index.html と sw.js を作る
npm run format     # Prettier で整形
```

公開は GitHub Pages の「main ブランチの直下」をそのまま使っています（GitHub Actions は使いません）。

1. `src/` を編集する
2. `npm run build` で直下の `index.html` を作り直す
3. `src/` と `index.html`・`sw.js` をいっしょにコミットして main に push する
4. 1〜2分で https://x26w015-del.github.io/mbti/ に反映される

`index.html` は CSS と JavaScript を中に埋めこんだ1ファイルなので、それだけで動きます
（フォントだけは Google Fonts から読みこみます。読めないときは端末のフォントで表示されます）。

### 更新が反映されないとき

オフライン対応のため、一度開いたページは端末に保存されます。
ビルドのたびに `sw.js` の版番号が変わるので、新しい版は「次に開いたとき」に入れかわります。
すぐ見たいときは、ページを一度閉じてからもう一度開いてください。

## Claude の中で開いたときだけ動くもの

このアプリは最初 Claude のアーティファクトとして作りました。そのなごりで、次のものが残っています。
ふつうのブラウザでは何もしないので、そのままで問題ありません。

- `share.js` の `claude.use("downloads")` … 「画像を保存」ボタン（ふつうのブラウザでは出ない。画像の長押しで保存できる）
- 設定画面の `<claude-share>` … 共有ボタン（ふつうのブラウザでは何も表示されない）
- `src/index.html` の `<meta name="claude:search">` … 説明文

## 保存データ

| キー         | 中身                                                           |
| ------------ | -------------------------------------------------------------- |
| `omaesei_v2` | 育成中の子（version 3 形式。古い形式は読みこみ時に自動で変換） |
| `omaesei_g2` | 図鑑・実績・設定                                               |

設定画面の「すべてのデータを消す」で両方消えます。

## 使用技術

- HTML / CSS / JavaScript（フレームワークなし、ES モジュール）
- SVG（ぷにと部屋の絵）、Canvas（シェア画像）、Web Audio API（効果音）
- Service Worker / Web App Manifest（オフライン・ホーム画面に追加）
- [esbuild](https://esbuild.github.io/)（JavaScript を1つにまとめる）
- [Prettier](https://prettier.io/)（整形。1行100文字）
- GitHub Pages（公開）
