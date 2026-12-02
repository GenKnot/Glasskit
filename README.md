<p align="center">
  <img src="src/icons/512.png" width="112" alt="Glasskit logo" />
</p>

<h1 align="center">Glasskit</h1>

<p align="center">
  A small toolkit for people who make things for the web.<br />
  Pick colors, measure pixels, capture pages. Nothing hidden.
</p>

<p align="center">
  <b>English</b> ·
  <a href="docs/README.zh-CN.md">简体中文</a> ·
  <a href="docs/README.zh-TW.md">繁體中文</a> ·
  <a href="docs/README.ja.md">日本語</a> ·
  <a href="docs/README.ko.md">한국어</a> ·
  <a href="docs/README.es.md">Español</a> ·
  <a href="docs/README.fr.md">Français</a>
</p>

---

Most of us have a handful of little browser extensions we use every day: a color picker, a screenshot tool, something for YouTube. Some of the most popular ones have turned out to be watching every page their users opened. They worked fine for years, then one quiet update changed what they did.

Glasskit puts those everyday tools in one extension you can actually read. The code isn't minified, there are no runtime dependencies, and nothing calls home. It only touches a tab after you click its icon or press a shortcut.

<p align="center">
  <img src="docs/images/color.png" width="49%" alt="Color picker" />
  <img src="docs/images/ruler.png" width="49%" alt="Pixel ruler" />
</p>
<p align="center">
  <img src="docs/images/annotate.png" width="49%" alt="Capture and annotate" />
  <img src="docs/images/scale.png" width="49%" alt="Color scale" />
</p>
<p align="center">
  <img src="docs/images/page-colors.png" width="49%" alt="Page colors" />
</p>

## What it does

### Color

- **Eyedropper with a loupe.** Freeze the page, zoom into the pixels and pick. Arrow keys nudge one pixel at a time, Shift-click keeps the picker open.
- **Pick anywhere.** In Chromium browsers you can also sample from other apps on screen.
- **Every format you need.** HEX, RGB, HSL and OKLCH, one click to copy.
- **Contrast at a glance.** WCAG ratios against white and black text.
- **Recent colors and a palette.** Export the palette as CSS variables or JSON.
- **Color scales.** Turn one color into a 50–950 ramp built in OKLCH. Your color stays exact at its step. Export for Tailwind v3 or v4, CSS, JSON or Adobe `.ase`.

### Measure

- **Pixel ruler.** Point anywhere and see the distance to the nearest edge in all four directions. Drag a rough box around something and it snaps to the object's real bounds. Works on what you see, so it measures images and canvases too.
- **Element inspector.** Hover to see size, padding and margin. Click one element, hover another, and read the spacing between them.

### Capture

- **Visible area, full page, a dragged area or a single element.** Full-page capture also handles apps that scroll inside a panel rather than the page.
- **Device sizes.** One click captures the page at 390, 820 and 1440 pixels wide, side by side.
- **Annotate.** Arrows, boxes, a pen, text and pixelation for anything private. Your marks are saved with the capture.
- **Export.** PNG, JPG, PDF (long pages split into pages) or straight to the clipboard.
- **History.** Your last 60 captures stay on your device, never anywhere else.

### Page tools

- **Page colors.** Every color a page uses, its `:root` CSS variables and the main colors of its imagery. Save as `.ase`, a PNG swatch card, CSS or JSON.
- **Images and videos.** Every image, video file, inline SVG and favicon on the page. Download them one by one or as a ZIP. Videos that stream in pieces, like YouTube, aren't files and can't be saved.
- **Color vision.** See the page as someone with protanopia, deuteranopia, tritanopia or achromatopsia would.

### YouTube

- **Dislikes are back.** Counts appear next to the dislike button, styled like the rest of YouTube, with an optional like ratio bar.

## Shortcuts

| Action | Default |
| --- | --- |
| Pick a color | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>C</kbd> |
| Capture full page | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>S</kbd> |
| Capture area | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>A</kbd> |
| Measure elements | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>M</kbd> |
| Pixel ruler | Set your own |

Browsers allow four default shortcuts per extension. You can change any of them, or give the pixel ruler one, on your browser's extension shortcuts page. Inside every tool, <kbd>Esc</kbd> gets you out.

## Privacy

No analytics, no accounts, no remote code. Screenshots, colors and history are stored locally and stay there.

| Permission | Why it's needed |
| --- | --- |
| `activeTab` | Lets Glasskit see the current tab, only after you click or use a shortcut |
| `scripting` | Places the picker, ruler or capture overlay on that tab |
| `storage` | Remembers your settings, recent colors and palette |
| `returnyoutubedislikeapi.com` | Looks up dislike counts. Only the video ID is sent, with no cookies |
| All sites *(optional)* | Requested only when you use device sizes or download media as a ZIP. You can revoke it in Settings at any time |

Dislike counts come from the public [Return YouTube Dislike](https://returnyoutubedislike.com) API. YouTube no longer publishes the real numbers, so these are estimates.

## Install

Glasskit isn't in the stores yet. To run it from source:

```sh
npm install
npm run build
```

- **Chrome, Edge, Brave, Opera, Comet** — open the extensions page, turn on Developer mode, choose *Load unpacked* and select `dist/chromium`.
- **Firefox** — open `about:debugging`, then *This Firefox* → *Load Temporary Add-on*, and pick `dist/firefox/manifest.json`. Tor Browser can use the same build, though any extension makes a browser easier to fingerprint.
- **Safari** — run `xcrun safari-web-extension-converter dist/safari --app-name Glasskit`, build the Xcode project it creates, then turn the extension on in Safari's settings.

## Languages

The interface follows your browser's language, or pick one yourself in Settings: English, 简体中文, 繁體中文, 日本語, 한국어, Español, Français, Deutsch, Italiano, Português (Brasil), Русский and Türkçe.

## Development

```sh
npm run watch   # rebuild on change
npm run check   # type check
npm test        # unit tests
```

TypeScript and plain CSS, bundled with esbuild. The only dev dependencies are TypeScript, esbuild and Chrome's type definitions.

## License

[MIT](LICENSE)
