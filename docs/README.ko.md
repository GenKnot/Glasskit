<p align="center">
  <img src="../src/icons/512.png" width="112" alt="Glasskit logo" />
</p>

<h1 align="center">Glasskit</h1>

<p align="center">
  웹을 만드는 사람을 위한 작은 도구 모음.<br />
  색을 뽑고, 픽셀을 재고, 페이지를 찍습니다. 숨기는 건 없습니다.
</p>

<p align="center">
  <a href="../README.md">English</a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="README.zh-TW.md">繁體中文</a> ·
  <a href="README.ja.md">日本語</a> ·
  <b>한국어</b> ·
  <a href="README.es.md">Español</a> ·
  <a href="README.fr.md">Français</a>
</p>

---

누구나 매일 쓰는 작은 확장 프로그램이 몇 개쯤 있습니다. 컬러 피커, 스크린샷 도구, YouTube 보조 도구 같은 것들이죠. 그런데 그중 아주 인기 있던 몇몇이 사용자가 연 모든 페이지를 몰래 기록하고 있었다는 사실이 드러났습니다. 몇 년 동안 멀쩡히 동작하다가, 조용한 업데이트 한 번으로 하는 일이 바뀐 겁니다.

Glasskit은 이런 일상 도구들을 직접 읽어 볼 수 있는 확장 프로그램 하나에 담았습니다. 코드는 압축하지 않았고, 런타임 의존성도 없으며, 몰래 외부로 연결하지도 않습니다. 아이콘을 클릭하거나 단축키를 누른 뒤에만 탭에 접근합니다.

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

## 할 수 있는 일

### 색상

- **돋보기가 달린 스포이트.** 화면을 멈추고 픽셀 단위까지 확대해 색을 고릅니다. 화살표 키로 한 픽셀씩 움직이고, Shift를 누른 채 클릭하면 계속 고를 수 있습니다.
- **화면 어디서나.** Chromium 기반 브라우저에서는 다른 앱의 색도 가져올 수 있습니다.
- **필요한 형식은 다 있습니다.** HEX, RGB, HSL, OKLCH를 클릭 한 번으로 복사합니다.
- **대비를 한눈에.** 흰 글자와 검은 글자 기준 WCAG 대비를 보여 줍니다.
- **최근 색상과 팔레트.** 팔레트는 CSS 변수나 JSON으로 내보낼 수 있습니다.
- **컬러 스케일.** 색 하나로 50–950 단계를 OKLCH 기반으로 만듭니다. 입력한 색은 해당 단계에 그대로 남습니다. Tailwind v3/v4, CSS, JSON, Adobe `.ase`로 내보낼 수 있습니다.

### 측정

- **픽셀 자.** 커서를 올리면 위아래 좌우로 가장 가까운 경계까지의 거리가 보입니다. 대충 상자를 그리면 실제 물체의 경계에 딱 맞게 줄어듭니다. 보이는 화면 그대로 재기 때문에 이미지나 canvas 안의 내용도 잴 수 있습니다.
- **요소 측정.** 마우스를 올리면 크기, 패딩, 마진을 보여 줍니다. 한 요소를 클릭하고 다른 요소에 올리면 둘 사이의 간격이 나옵니다.

### 캡처

- **보이는 영역, 전체 페이지, 드래그한 영역, 요소 하나.** 페이지가 아니라 패널 안에서 스크롤되는 웹 앱도 전체 캡처가 됩니다.
- **기기 크기.** 한 번에 390, 820, 1440픽셀 너비로 페이지를 찍어 나란히 비교합니다.
- **주석.** 화살표, 상자, 펜, 텍스트, 그리고 가려야 할 부분에는 모자이크. 주석은 캡처와 함께 저장됩니다.
- **내보내기.** PNG, JPG, PDF(긴 페이지는 자동으로 나눔), 또는 클립보드로 바로.
- **기록.** 최근 캡처 60개는 내 기기에만 저장되고, 다른 곳으로 가지 않습니다.

### 페이지 도구

- **페이지 색상.** 페이지가 쓰는 모든 색, `:root`의 CSS 변수, 이미지의 주요 색. `.ase`, PNG 색상 카드, CSS, JSON으로 저장합니다.
- **이미지와 동영상.** 페이지의 이미지, 동영상 파일, 인라인 SVG, 파비콘을 하나씩 또는 ZIP으로 한꺼번에 내려받습니다. YouTube처럼 조각조각 스트리밍되는 동영상은 파일이 아니라서 저장할 수 없습니다.
- **색각 시뮬레이션.** 적색맹, 녹색맹, 청색맹, 전색맹인 사람의 눈으로 페이지를 봅니다.

### YouTube

- **싫어요 수가 돌아옵니다.** 싫어요 버튼 옆에 숫자가 YouTube와 같은 모양으로 표시되고, 좋아요 비율 막대도 켤 수 있습니다.

## 단축키

| 동작 | 기본값 |
| --- | --- |
| 색상 추출 | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>C</kbd> |
| 전체 페이지 캡처 | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>S</kbd> |
| 영역 캡처 | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>A</kbd> |
| 요소 측정 | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>M</kbd> |
| 픽셀 자 | 직접 지정 |

브라우저는 확장 프로그램마다 기본 단축키를 네 개까지만 허용합니다. 브라우저의 확장 프로그램 단축키 설정에서 바꾸거나 픽셀 자에 단축키를 지정할 수 있습니다. 어떤 도구든 <kbd>Esc</kbd>로 빠져나옵니다.

## 개인정보

분석도, 계정도, 원격 코드도 없습니다. 스크린샷, 색상, 기록은 로컬에만 저장됩니다.

| 권한 | 필요한 이유 |
| --- | --- |
| `activeTab` | 클릭하거나 단축키를 누른 뒤에만 현재 탭에 접근 |
| `scripting` | 그 탭 위에 스포이트, 자, 캡처 화면을 띄움 |
| `storage` | 설정, 최근 색상, 팔레트를 기억 |
| `returnyoutubedislikeapi.com` | 싫어요 수 조회. 동영상 ID만 보내며 쿠키는 보내지 않음 |
| 모든 사이트 (선택) | 기기 크기 캡처나 ZIP 다운로드를 쓸 때만 요청하며, 설정에서 언제든 철회할 수 있음 |

싫어요 수는 공개된 [Return YouTube Dislike](https://returnyoutubedislike.com) API에서 가져옵니다. YouTube가 실제 숫자를 더 이상 공개하지 않으므로 추정치입니다.

## 설치

Glasskit은 아직 스토어에 없습니다. 소스에서 실행하려면:

```sh
npm install
npm run build
```

- **Chrome, Edge, Brave, Opera, Comet**: 확장 프로그램 페이지에서 개발자 모드를 켜고 「압축해제된 확장 프로그램을 로드합니다」를 눌러 `dist/chromium`을 선택합니다.
- **Firefox**: `about:debugging`을 열고 「이 Firefox」→「임시 부가 기능 로드」에서 `dist/firefox/manifest.json`을 고릅니다. Tor Browser도 같은 빌드를 쓸 수 있지만, 확장 프로그램을 설치하면 브라우저가 식별되기 쉬워집니다.
- **Safari**: `xcrun safari-web-extension-converter dist/safari --app-name Glasskit`을 실행하고, 생성된 Xcode 프로젝트를 빌드한 뒤 Safari 설정에서 켭니다.

## 언어

인터페이스는 브라우저 언어를 따르며, 설정에서 따로 고를 수도 있습니다: English, 简体中文, 繁體中文, 日本語, 한국어, Español, Français, Deutsch, Italiano, Português (Brasil), Русский, Türkçe.

## 개발

```sh
npm run watch   # 변경할 때마다 다시 빌드
npm run check   # 타입 검사
npm test        # 단위 테스트
```

TypeScript와 순수 CSS를 esbuild로 묶습니다. 개발 의존성은 TypeScript, esbuild, Chrome 타입 정의뿐입니다.

## 라이선스

[MIT](../LICENSE)
