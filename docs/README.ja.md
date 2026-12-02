<p align="center">
  <img src="../src/icons/512.png" width="112" alt="Glasskit logo" />
</p>

<h1 align="center">Glasskit</h1>

<p align="center">
  ウェブをつくる人のための、小さな道具箱。<br />
  色を取る、ピクセルを測る、ページを撮る。隠しごとはありません。
</p>

<p align="center">
  <a href="../README.md">English</a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="README.zh-TW.md">繁體中文</a> ·
  <b>日本語</b> ·
  <a href="README.ko.md">한국어</a> ·
  <a href="README.es.md">Español</a> ·
  <a href="README.fr.md">Français</a>
</p>

---

ブラウザには、毎日使う小さな拡張機能がいくつか入っているものです。カラーピッカー、スクリーンショット、YouTube の便利ツール。ところが、とても人気のあったものの中に、ユーザーが開いたページをすべて記録していたものがありました。何年も普通に動いていて、ある日の目立たないアップデートで中身が変わったのです。

Glasskit は、そうした日常の道具を「中身を読める」ひとつの拡張機能にまとめました。コードは圧縮しておらず、実行時の依存関係もなく、勝手に外部と通信することもありません。タブに触れるのは、アイコンをクリックするかショートカットを押したときだけです。

<p align="center">
  <img src="images/color.png" width="49%" alt="Color picker" />
  <img src="images/ruler.png" width="49%" alt="Pixel ruler" />
</p>
<p align="center">
  <img src="images/annotate.png" width="49%" alt="Capture and annotate" />
  <img src="images/scale.png" width="49%" alt="Color scale" />
</p>
<p align="center">
  <img src="images/page-colors.png" width="49%" alt="Page colors" />
</p>

## できること

### カラー

- **ルーペ付きスポイト。** 画面を一時停止し、ピクセル単位まで拡大して色を取れます。矢印キーで 1 ピクセルずつ動かせて、Shift を押しながらクリックすれば続けて取得できます。
- **画面全体から取得。** Chromium 系のブラウザでは、ほかのアプリの色も拾えます。
- **必要な形式がそろっています。** HEX・RGB・HSL・OKLCH をワンクリックでコピー。
- **コントラストがすぐわかる。** 白と黒の文字に対する WCAG のコントラスト比を表示します。
- **最近の色とパレット。** パレットは CSS 変数や JSON として書き出せます。
- **カラースケール。** ひとつの色から 50–950 の段階を OKLCH で作成します。元の色は該当する段階にそのまま残ります。Tailwind v3/v4、CSS、JSON、Adobe の `.ase` に書き出せます。

### 測定

- **ピクセル定規。** カーソルを置くだけで、上下左右のいちばん近い境界までの距離がわかります。対象をざっくり囲むようにドラッグすると、実際の輪郭にぴたりと吸着します。見えているものを測るので、画像や canvas の中身も測れます。
- **要素の測定。** ホバーでサイズ・パディング・マージンを表示。ひとつをクリックしてから別の要素にホバーすると、その間隔がわかります。

### キャプチャ

- **表示範囲・ページ全体・選択範囲・要素ひとつ。** ページではなくパネルの中だけがスクロールするウェブアプリでも、全体を撮れます。
- **デバイスサイズ。** ワンクリックで幅 390・820・1440 ピクセルのページをまとめて撮影し、並べて見比べられます。
- **注釈。** 矢印、四角、ペン、テキスト、見せたくない部分にはモザイク。注釈はキャプチャと一緒に保存されます。
- **書き出し。** PNG・JPG・PDF（長いページは自動でページ分割）、またはクリップボードへ。
- **履歴。** 最新 60 件のキャプチャはお使いのデバイスに保存され、ほかのどこにも送られません。

### ページツール

- **ページの色。** ページで使われているすべての色、`:root` の CSS 変数、画像のおもな色。`.ase`、PNG のカラーカード、CSS、JSON で保存できます。
- **画像と動画。** ページ内の画像・動画ファイル・インライン SVG・ファビコンを一覧にし、1 つずつでも ZIP でまとめてでもダウンロードできます。YouTube のように細切れで配信される動画はファイルではないため保存できません。
- **色覚シミュレーション。** 1 型・2 型・3 型色覚、1 色覚の人の見え方でページを確認できます。

### YouTube

- **低評価数が戻ってきます。** 低評価ボタンの横に数が表示され、見た目も YouTube に溶け込みます。高評価の比率バーも表示できます。

## ショートカット

| 操作 | 初期設定 |
| --- | --- |
| 色を取得 | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>C</kbd> |
| ページ全体をキャプチャ | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>S</kbd> |
| 範囲をキャプチャ | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>A</kbd> |
| 要素を測定 | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>M</kbd> |
| ピクセル定規 | 自分で設定 |

ブラウザが拡張機能ごとに用意できる初期ショートカットは 4 つまでです。ブラウザの拡張機能ショートカット設定で変更したり、ピクセル定規に割り当てたりできます。どのツールも <kbd>Esc</kbd> で終了します。

## プライバシー

分析なし、アカウントなし、リモートコードなし。スクリーンショット、色、履歴はローカルに保存され、外に出ることはありません。

| 権限 | 理由 |
| --- | --- |
| `activeTab` | クリックやショートカットのあとにだけ、現在のタブを扱えるようにする |
| `scripting` | そのタブにスポイト・定規・キャプチャの表示を重ねる |
| `storage` | 設定、最近の色、パレットを覚えておく |
| `returnyoutubedislikeapi.com` | 低評価数を取得する。送るのは動画 ID だけで、Cookie は付けません |
| すべてのサイト（任意） | デバイスサイズのキャプチャや ZIP ダウンロードを使うときだけ求めます。設定からいつでも取り消せます |

低評価数は公開されている [Return YouTube Dislike](https://returnyoutubedislike.com) API によるものです。YouTube は実際の数を公開していないため、推定値になります。

## インストール

Glasskit はまだストアに公開していません。ソースから動かすには：

```sh
npm install
npm run build
```

- **Chrome・Edge・Brave・Opera・Comet**：拡張機能ページでデベロッパーモードをオンにし、「パッケージ化されていない拡張機能を読み込む」から `dist/chromium` を選びます。
- **Firefox**：`about:debugging` を開き、「この Firefox」→「一時的なアドオンを読み込む」で `dist/firefox/manifest.json` を選びます。Tor Browser でも同じものが使えますが、拡張機能を入れるとブラウザが識別されやすくなります。
- **Safari**：`xcrun safari-web-extension-converter dist/safari --app-name Glasskit` を実行し、作成された Xcode プロジェクトをビルドしてから、Safari の設定で有効にします。

## 言語

表示言語はブラウザに合わせるほか、設定から個別に選ぶこともできます：English、简体中文、繁體中文、日本語、한국어、Español、Français、Deutsch、Italiano、Português (Brasil)、Русский、Türkçe。

## 開発

```sh
npm run watch   # 変更のたびに再ビルド
npm run check   # 型チェック
npm test        # ユニットテスト
```

TypeScript と素の CSS を esbuild でまとめています。開発用の依存関係は TypeScript、esbuild、Chrome の型定義だけです。

## ライセンス

[MIT](../LICENSE)
