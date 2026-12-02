<p align="center">
  <img src="../src/icons/512.png" width="112" alt="Glasskit logo" />
</p>

<h1 align="center">Glasskit</h1>

<p align="center">
  给做网页的人准备的一套小工具。<br />
  取色、量像素、截网页，一切都摆在明处。
</p>

<p align="center">
  <a href="../README.md">English</a> ·
  <b>简体中文</b> ·
  <a href="README.zh-TW.md">繁體中文</a> ·
  <a href="README.ja.md">日本語</a> ·
  <a href="README.ko.md">한국어</a> ·
  <a href="README.es.md">Español</a> ·
  <a href="README.fr.md">Français</a>
</p>

---

很多人的浏览器里都装着几个天天用的小插件：取色器、截图工具、YouTube 增强。可其中一些最热门的插件，后来被发现一直在记录用户打开的每一个网页。它们好好地运行了好几年，然后某次悄无声息的更新，改变了它们在做的事。

Glasskit 把这些日常工具放进一个你真正读得懂的插件里。代码没有压缩混淆，没有任何运行时依赖，也不会偷偷联网。只有在你点击图标或按下快捷键之后，它才会接触当前的标签页。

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

## 能做什么

### 颜色

- **带放大镜的取色器。** 冻结当前画面，放大到像素再取色。方向键可以逐像素微调，按住 Shift 点击可以连续取色。
- **全屏取色。** 在 Chromium 内核的浏览器里，还能吸取屏幕上其他应用的颜色。
- **常用格式都有。** HEX、RGB、HSL、OKLCH，点一下就复制。
- **对比度一目了然。** 直接显示与白字、黑字的 WCAG 对比度。
- **最近颜色和调色板。** 调色板可以导出为 CSS 变量或 JSON。
- **色阶生成。** 用一个颜色生成 50–950 的完整色阶，基于 OKLCH 计算，你的原色会精确保留在对应的那一级。可导出为 Tailwind v3/v4、CSS、JSON 或 Adobe `.ase`。

### 测量

- **像素尺。** 鼠标指到哪里，就显示到上下左右最近边缘的距离。随手拖一个大概的框，它会自动收缩贴合到物体的真实边界。因为量的是画面本身，图片和 canvas 里的内容也能量。
- **元素测量。** 悬停查看尺寸、内边距和外边距。点选一个元素，再悬停另一个，就能看到两者之间的间距。

### 截图

- **可见区域、整页、框选区域或单个元素。** 整页截图也能处理那种在面板内部滚动、而不是整个页面滚动的网页应用。
- **多设备尺寸。** 一键分别以 390、820、1440 像素宽度截下整页，并排对比。
- **标注。** 箭头、方框、画笔、文字，敏感信息可以打马赛克。标注会和截图一起保存。
- **导出。** PNG、JPG、PDF（长页面会自动分页），或者直接复制到剪贴板。
- **截图历史。** 最近 60 张截图保存在你自己的设备上，不会去任何别的地方。

### 页面工具

- **页面配色。** 页面用到的所有颜色、`:root` 里的 CSS 变量，以及图片画面的主色。可保存为 `.ase`、PNG 色卡、CSS 或 JSON。
- **图片和视频。** 页面上的图片、视频文件、内嵌 SVG 和网站图标，可以单个下载，也可以打包成 ZIP。像 YouTube 那样分段流式播放的视频本身不是文件，无法保存。
- **色觉模拟。** 用红色盲、绿色盲、蓝色盲或全色盲的视角查看页面。

### YouTube

- **点踩数回来了。** 点踩按钮旁重新显示数字，样式与 YouTube 原生一致，还可以选择显示点赞比例条。

## 快捷键

| 操作 | 默认 |
| --- | --- |
| 取色 | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>C</kbd> |
| 整页截图 | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>S</kbd> |
| 框选截图 | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>A</kbd> |
| 测量元素 | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>M</kbd> |
| 像素尺 | 自行设置 |

浏览器只允许每个插件预设四个快捷键。你可以在浏览器的扩展快捷键页面修改它们，也可以给像素尺单独设置一个。在任何工具里，按 <kbd>Esc</kbd> 都能退出。

## 隐私

没有统计，没有账号，没有远程代码。截图、颜色和历史记录都只保存在本地。

| 权限 | 用途 |
| --- | --- |
| `activeTab` | 只在你点击或按快捷键之后，才能访问当前标签页 |
| `scripting` | 在该标签页上显示取色器、尺子或截图界面 |
| `storage` | 记住你的设置、最近颜色和调色板 |
| `returnyoutubedislikeapi.com` | 查询点踩数。只发送视频 ID，不带 cookie |
| 所有网站（可选） | 只在使用多设备截图或打包下载 ZIP 时才会请求，随时可以在设置里撤销 |

点踩数来自公开的 [Return YouTube Dislike](https://returnyoutubedislike.com) API。YouTube 已经不再公开真实数字，所以这些是估算值。

## 安装

Glasskit 还没有上架应用商店。从源码运行：

```sh
npm install
npm run build
```

- **Chrome、Edge、Brave、Opera、Comet**：打开扩展程序页面，开启开发者模式，点击「加载已解压的扩展程序」，选择 `dist/chromium`。
- **Firefox**：打开 `about:debugging`，进入「此 Firefox」→「临时载入附加组件」，选择 `dist/firefox/manifest.json`。Tor 浏览器也能用同一个版本，不过任何插件都会让浏览器更容易被识别。
- **Safari**：运行 `xcrun safari-web-extension-converter dist/safari --app-name Glasskit`，编译生成的 Xcode 项目，然后在 Safari 设置里启用。

## 语言

界面默认跟随浏览器语言，也可以在设置里单独选择：English、简体中文、繁體中文、日本語、한국어、Español、Français、Deutsch、Italiano、Português (Brasil)、Русский、Türkçe。

## 开发

```sh
npm run watch   # 修改后自动重新构建
npm run check   # 类型检查
npm test        # 单元测试
```

TypeScript 加原生 CSS，用 esbuild 打包。开发依赖只有 TypeScript、esbuild 和 Chrome 类型定义。

## 许可证

[MIT](../LICENSE)
