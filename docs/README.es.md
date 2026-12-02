<p align="center">
  <img src="../src/icons/512.png" width="112" alt="Glasskit logo" />
</p>

<h1 align="center">Glasskit</h1>

<p align="center">
  Una pequeña caja de herramientas para quienes hacen cosas para la web.<br />
  Elige colores, mide píxeles, captura páginas. Sin nada escondido.
</p>

<p align="center">
  <a href="../README.md">English</a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="README.zh-TW.md">繁體中文</a> ·
  <a href="README.ja.md">日本語</a> ·
  <a href="README.ko.md">한국어</a> ·
  <b>Español</b> ·
  <a href="README.fr.md">Français</a>
</p>

---

Casi todos tenemos unas cuantas extensiones que usamos a diario: un selector de color, una herramienta de capturas, algo para YouTube. Algunas de las más populares resultaron estar registrando cada página que abrían sus usuarios. Funcionaron bien durante años y, un día, una actualización silenciosa cambió lo que hacían.

Glasskit reúne esas herramientas de siempre en una sola extensión que puedes leer de verdad. El código no está minificado, no tiene dependencias en tiempo de ejecución y no se conecta a ningún sitio por su cuenta. Solo toca una pestaña después de que hagas clic en su icono o uses un atajo.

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

## Qué hace

### Color

- **Cuentagotas con lupa.** Congela la página, acércate hasta ver los píxeles y elige. Las flechas mueven un píxel cada vez y Mayús+clic mantiene el selector abierto.
- **En cualquier lugar.** En navegadores basados en Chromium también puedes tomar colores de otras apps de la pantalla.
- **Todos los formatos que necesitas.** HEX, RGB, HSL y OKLCH, a un clic de copiar.
- **El contraste de un vistazo.** Ratios WCAG frente a texto blanco y negro.
- **Colores recientes y paleta.** Exporta la paleta como variables CSS o JSON.
- **Escalas de color.** Convierte un color en una escala 50–950 creada en OKLCH. Tu color se mantiene exacto en su paso. Exporta para Tailwind v3 o v4, CSS, JSON o `.ase` de Adobe.

### Medir

- **Regla de píxeles.** Apunta a cualquier sitio y verás la distancia al borde más cercano en las cuatro direcciones. Dibuja una caja aproximada alrededor de algo y se ajusta a sus límites reales. Mide lo que ves, así que también funciona con imágenes y canvas.
- **Inspector de elementos.** Pasa el cursor para ver tamaño, padding y margin. Haz clic en un elemento, pasa por encima de otro y lee la distancia entre ellos.

### Capturar

- **Área visible, página completa, un área a mano o un solo elemento.** La página completa también funciona en apps que se desplazan dentro de un panel y no en la página.
- **Tamaños de dispositivo.** Con un clic capturas la página a 390, 820 y 1440 píxeles de ancho, para compararlas una junto a otra.
- **Anotaciones.** Flechas, cajas, lápiz, texto y pixelado para lo privado. Tus marcas se guardan con la captura.
- **Exportar.** PNG, JPG, PDF (las páginas largas se dividen) o directo al portapapeles.
- **Historial.** Tus últimas 60 capturas se quedan en tu dispositivo y en ningún otro sitio.

### Herramientas de página

- **Colores de la página.** Todos los colores que usa, sus variables CSS de `:root` y los colores principales de sus imágenes. Guárdalos como `.ase`, tarjeta PNG, CSS o JSON.
- **Imágenes y vídeos.** Cada imagen, archivo de vídeo, SVG incrustado y favicon de la página. Descárgalos uno a uno o en un ZIP. Los vídeos que se transmiten por partes, como en YouTube, no son archivos y no se pueden guardar.
- **Visión del color.** Mira la página como la vería alguien con protanopía, deuteranopía, tritanopía o acromatopsia.

### YouTube

- **Vuelven los «No me gusta».** El número aparece junto al botón, con el mismo estilo que el resto de YouTube, y con una barra de proporción opcional.

## Atajos

| Acción | Por defecto |
| --- | --- |
| Elegir un color | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>C</kbd> |
| Capturar página completa | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>S</kbd> |
| Capturar área | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>A</kbd> |
| Medir elementos | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>M</kbd> |
| Regla de píxeles | El que quieras |

Los navegadores permiten cuatro atajos por defecto por extensión. Puedes cambiarlos, o asignar uno a la regla de píxeles, en la página de atajos de extensiones de tu navegador. En cualquier herramienta, <kbd>Esc</kbd> te saca.

## Privacidad

Sin analíticas, sin cuentas, sin código remoto. Capturas, colores e historial se guardan en tu equipo y ahí se quedan.

| Permiso | Para qué |
| --- | --- |
| `activeTab` | Ver la pestaña actual, solo después de un clic o un atajo |
| `scripting` | Mostrar el cuentagotas, la regla o la captura sobre esa pestaña |
| `storage` | Recordar tus ajustes, colores recientes y paleta |
| `returnyoutubedislikeapi.com` | Consultar los «No me gusta». Solo se envía el ID del vídeo, sin cookies |
| Todos los sitios *(opcional)* | Se pide solo al usar tamaños de dispositivo o descargar medios en ZIP. Puedes revocarlo en Ajustes cuando quieras |

Los «No me gusta» vienen de la API pública de [Return YouTube Dislike](https://returnyoutubedislike.com). YouTube ya no publica las cifras reales, así que son estimaciones.

## Instalación

Glasskit aún no está en las tiendas. Para usarlo desde el código:

```sh
npm install
npm run build
```

- **Chrome, Edge, Brave, Opera, Comet**: abre la página de extensiones, activa el modo desarrollador, elige *Cargar descomprimida* y selecciona `dist/chromium`.
- **Firefox**: abre `about:debugging`, ve a *Este Firefox* → *Cargar complemento temporal* y elige `dist/firefox/manifest.json`. Tor Browser puede usar la misma versión, aunque cualquier extensión hace que el navegador sea más fácil de identificar.
- **Safari**: ejecuta `xcrun safari-web-extension-converter dist/safari --app-name Glasskit`, compila el proyecto de Xcode que se crea y activa la extensión en los ajustes de Safari.

## Idiomas

La interfaz sigue el idioma de tu navegador, o puedes elegir otro en Ajustes: English, 简体中文, 繁體中文, 日本語, 한국어, Español, Français, Deutsch, Italiano, Português (Brasil), Русский y Türkçe.

## Desarrollo

```sh
npm run watch   # recompila al guardar
npm run check   # comprobación de tipos
npm test        # pruebas unitarias
```

TypeScript y CSS sin frameworks, empaquetado con esbuild. Las únicas dependencias de desarrollo son TypeScript, esbuild y las definiciones de tipos de Chrome.

## Licencia

[MIT](../LICENSE)
