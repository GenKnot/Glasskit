<p align="center">
  <img src="../src/icons/512.png" width="112" alt="Glasskit logo" />
</p>

<h1 align="center">Glasskit</h1>

<p align="center">
  為做網頁的人準備的一套小工具。<br />
  取色、量像素、截網頁，一切都攤在陽光下。
</p>

<p align="center">
  <a href="../README.md">English</a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <b>繁體中文</b> ·
  <a href="README.ja.md">日本語</a> ·
  <a href="README.ko.md">한국어</a> ·
  <a href="README.es.md">Español</a> ·
  <a href="README.fr.md">Français</a>
</p>

---

很多人的瀏覽器裡都裝著幾個每天在用的小擴充功能：取色器、截圖工具、YouTube 增強。但其中一些最熱門的擴充功能，後來被發現一直在記錄使用者開啟的每一個網頁。它們正常運作了好幾年，然後某次悄悄的更新，改變了它們在做的事。

Glasskit 把這些日常工具放進一個你真的讀得懂的擴充功能裡。程式碼沒有壓縮混淆，沒有任何執行期相依套件，也不會偷偷連網。只有在你點擊圖示或按下快捷鍵之後，它才會存取目前的分頁。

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

## 能做什麼

### 顏色

- **附放大鏡的取色器。** 凍結目前畫面，放大到像素再取色。方向鍵可以逐像素微調，按住 Shift 點擊可以連續取色。
- **全螢幕取色。** 在 Chromium 核心的瀏覽器裡，也能吸取螢幕上其他 App 的顏色。
- **常用格式一應俱全。** HEX、RGB、HSL、OKLCH，點一下就複製。
- **對比度一目了然。** 直接顯示與白字、黑字的 WCAG 對比度。
- **最近顏色與調色盤。** 調色盤可以匯出為 CSS 變數或 JSON。
- **色階產生。** 用一個顏色產生 50–950 的完整色階，以 OKLCH 計算，你的原色會精確保留在對應的那一級。可匯出為 Tailwind v3/v4、CSS、JSON 或 Adobe `.ase`。

### 測量

- **像素尺。** 滑鼠指到哪裡，就顯示到上下左右最近邊緣的距離。隨手拖一個大概的框，它會自動收縮貼合到物件的真實邊界。因為量的是畫面本身，圖片和 canvas 裡的內容也能量。
- **元素測量。** 懸停查看尺寸、內距與外距。點選一個元素，再懸停另一個，就能看到兩者之間的間距。

### 截圖

- **可見區域、整頁、框選區域或單一元素。** 整頁截圖也能處理在面板內捲動、而非整個頁面捲動的網頁應用程式。
- **多裝置尺寸。** 一鍵分別以 390、820、1440 像素寬度擷取整頁，並排比較。
- **標註。** 箭頭、方框、畫筆、文字，敏感資訊可以打馬賽克。標註會和截圖一起儲存。
- **匯出。** PNG、JPG、PDF（長頁面會自動分頁），或直接複製到剪貼簿。
- **截圖紀錄。** 最近 60 張截圖保存在你自己的裝置上，不會傳到任何地方。

### 頁面工具

- **頁面配色。** 頁面用到的所有顏色、`:root` 裡的 CSS 變數，以及圖片畫面的主色。可儲存為 `.ase`、PNG 色卡、CSS 或 JSON。
- **圖片與影片。** 頁面上的圖片、影片檔、內嵌 SVG 和網站圖示，可以單個下載，也可以打包成 ZIP。像 YouTube 那樣分段串流播放的影片本身不是檔案，無法儲存。
- **色覺模擬。** 用紅色盲、綠色盲、藍色盲或全色盲的視角檢視頁面。

### YouTube

- **倒讚數回來了。** 倒讚按鈕旁重新顯示數字，樣式與 YouTube 原生一致，還可以選擇顯示按讚比例條。

## 快捷鍵

| 操作 | 預設 |
| --- | --- |
| 取色 | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>C</kbd> |
| 整頁截圖 | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>S</kbd> |
| 框選截圖 | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>A</kbd> |
| 測量元素 | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>M</kbd> |
| 像素尺 | 自行設定 |

瀏覽器只允許每個擴充功能預設四個快捷鍵。你可以在瀏覽器的擴充功能快捷鍵頁面修改，也可以替像素尺另外設定一個。在任何工具裡，按 <kbd>Esc</kbd> 都能退出。

## 隱私

沒有統計，沒有帳號，沒有遠端程式碼。截圖、顏色和歷史紀錄都只存在本機。

| 權限 | 用途 |
| --- | --- |
| `activeTab` | 只在你點擊或按快捷鍵之後，才能存取目前分頁 |
| `scripting` | 在該分頁上顯示取色器、尺或截圖介面 |
| `storage` | 記住你的設定、最近顏色與調色盤 |
| `returnyoutubedislikeapi.com` | 查詢倒讚數。只傳送影片 ID，不帶 cookie |
| 所有網站（選用） | 只在使用多裝置截圖或打包下載 ZIP 時才會請求，隨時可以在設定中撤銷 |

倒讚數來自公開的 [Return YouTube Dislike](https://returnyoutubedislike.com) API。YouTube 已不再公開真實數字，因此這些是估算值。

## 安裝

Glasskit 尚未上架商店。從原始碼執行：

```sh
npm install
npm run build
```

- **Chrome、Edge、Brave、Opera、Comet**：開啟擴充功能頁面，開啟開發人員模式，點選「載入未封裝項目」，選擇 `dist/chromium`。
- **Firefox**：開啟 `about:debugging`，進入「這個 Firefox」→「載入臨時附加元件」，選擇 `dist/firefox/manifest.json`。Tor 瀏覽器也能使用同一版本，不過任何擴充功能都會讓瀏覽器更容易被辨識。
- **Safari**：執行 `xcrun safari-web-extension-converter dist/safari --app-name Glasskit`，建置產生的 Xcode 專案，再到 Safari 設定中啟用。

## 語言

介面預設跟隨瀏覽器語言，也可以在設定中另外選擇：English、简体中文、繁體中文、日本語、한국어、Español、Français、Deutsch、Italiano、Português (Brasil)、Русский、Türkçe。

## 開發

```sh
npm run watch   # 修改後自動重新建置
npm run check   # 型別檢查
npm test        # 單元測試
```

TypeScript 加原生 CSS，以 esbuild 打包。開發相依套件只有 TypeScript、esbuild 和 Chrome 型別定義。

## 授權

[MIT](../LICENSE)
