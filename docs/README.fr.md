<p align="center">
  <img src="../src/icons/512.png" width="112" alt="Glasskit logo" />
</p>

<h1 align="center">Glasskit</h1>

<p align="center">
  Une petite boîte à outils pour celles et ceux qui fabriquent le web.<br />
  Prélever des couleurs, mesurer des pixels, capturer des pages. Rien de caché.
</p>

<p align="center">
  <a href="../README.md">English</a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="README.zh-TW.md">繁體中文</a> ·
  <a href="README.ja.md">日本語</a> ·
  <a href="README.ko.md">한국어</a> ·
  <a href="README.es.md">Español</a> ·
  <b>Français</b>
</p>

---

On a tous quelques extensions qu’on utilise chaque jour : une pipette, un outil de capture, un petit plus pour YouTube. Certaines parmi les plus populaires se sont révélées enregistrer chaque page ouverte par leurs utilisateurs. Elles ont fonctionné sans souci pendant des années, puis une mise à jour discrète a changé ce qu’elles faisaient.

Glasskit rassemble ces outils du quotidien dans une seule extension que l’on peut vraiment lire. Le code n’est pas minifié, il n’y a aucune dépendance à l’exécution, et rien ne se connecte en douce. Glasskit n’accède à un onglet qu’après un clic sur son icône ou un raccourci clavier.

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

## Ce qu’il fait

### Couleur

- **Pipette avec loupe.** La page se fige, vous zoomez jusqu’au pixel et vous prélevez. Les flèches déplacent d’un pixel, Maj+clic garde la pipette ouverte.
- **Partout à l’écran.** Dans les navigateurs Chromium, vous pouvez aussi prélever dans d’autres applications.
- **Tous les formats utiles.** HEX, RGB, HSL et OKLCH, copiés en un clic.
- **Le contraste d’un coup d’œil.** Ratios WCAG face à un texte blanc ou noir.
- **Couleurs récentes et palette.** Exportez la palette en variables CSS ou en JSON.
- **Gammes de couleurs.** Transformez une couleur en gamme 50–950 construite en OKLCH. Votre couleur reste exacte à son palier. Export pour Tailwind v3 ou v4, CSS, JSON ou `.ase` d’Adobe.

### Mesurer

- **Règle en pixels.** Pointez n’importe où pour voir la distance jusqu’au bord le plus proche, dans les quatre directions. Tracez un cadre approximatif autour d’un objet : il se resserre sur ses vrais contours. La règle mesure ce que vous voyez, images et canvas compris.
- **Inspecteur d’éléments.** Survolez pour voir taille, padding et margin. Cliquez sur un élément, survolez-en un autre, et lisez l’espace qui les sépare.

### Capturer

- **Zone visible, page entière, zone tracée ou un seul élément.** La page entière fonctionne aussi pour les applications qui défilent dans un panneau plutôt que dans la page.
- **Tailles d’appareil.** Un clic capture la page à 390, 820 et 1440 pixels de large, à comparer côte à côte.
- **Annoter.** Flèches, cadres, crayon, texte et pixelisation pour ce qui doit rester privé. Vos annotations sont gardées avec la capture.
- **Exporter.** PNG, JPG, PDF (les longues pages sont découpées) ou directement dans le presse-papiers.
- **Historique.** Vos 60 dernières captures restent sur votre appareil, nulle part ailleurs.

### Outils de page

- **Couleurs de la page.** Toutes les couleurs utilisées, les variables CSS de `:root` et les couleurs dominantes des images. À enregistrer en `.ase`, en carte de nuancier PNG, en CSS ou en JSON.
- **Images et vidéos.** Chaque image, fichier vidéo, SVG intégré et favicon de la page, à télécharger un par un ou en ZIP. Les vidéos diffusées par morceaux, comme sur YouTube, ne sont pas des fichiers et ne peuvent pas être enregistrées.
- **Vision des couleurs.** Voyez la page comme une personne atteinte de protanopie, de deutéranopie, de tritanopie ou d’achromatopsie.

### YouTube

- **Le retour des « Je n’aime pas ».** Le compteur réapparaît à côté du bouton, dans le style de YouTube, avec une barre de ratio en option.

## Raccourcis

| Action | Par défaut |
| --- | --- |
| Prélever une couleur | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>C</kbd> |
| Capturer la page entière | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>S</kbd> |
| Capturer une zone | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>A</kbd> |
| Mesurer les éléments | <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>M</kbd> |
| Règle en pixels | À vous de choisir |

Les navigateurs autorisent quatre raccourcis par défaut par extension. Vous pouvez les modifier, ou en attribuer un à la règle en pixels, depuis la page des raccourcis d’extensions de votre navigateur. Dans chaque outil, <kbd>Échap</kbd> permet d’en sortir.

## Confidentialité

Ni statistiques, ni compte, ni code distant. Captures, couleurs et historique sont stockés localement et y restent.

| Autorisation | Pourquoi |
| --- | --- |
| `activeTab` | Accéder à l’onglet courant, uniquement après un clic ou un raccourci |
| `scripting` | Afficher la pipette, la règle ou la capture sur cet onglet |
| `storage` | Retenir vos réglages, couleurs récentes et palette |
| `returnyoutubedislikeapi.com` | Récupérer les « Je n’aime pas ». Seul l’ID de la vidéo est envoyé, sans cookies |
| Tous les sites *(facultatif)* | Demandé seulement pour les tailles d’appareil ou le téléchargement en ZIP. Révocable à tout moment dans les réglages |

Les compteurs proviennent de l’API publique [Return YouTube Dislike](https://returnyoutubedislike.com). YouTube ne publie plus les vrais chiffres : ce sont donc des estimations.

## Installation

Glasskit n’est pas encore sur les stores. Pour le lancer depuis les sources :

```sh
npm install
npm run build
```

- **Chrome, Edge, Brave, Opera, Comet** : ouvrez la page des extensions, activez le mode développeur, choisissez *Charger l’extension non empaquetée* et sélectionnez `dist/chromium`.
- **Firefox** : ouvrez `about:debugging`, puis *Ce Firefox* → *Charger un module complémentaire temporaire*, et choisissez `dist/firefox/manifest.json`. Tor Browser peut utiliser la même version, mais toute extension rend un navigateur plus facile à identifier.
- **Safari** : lancez `xcrun safari-web-extension-converter dist/safari --app-name Glasskit`, compilez le projet Xcode généré, puis activez l’extension dans les réglages de Safari.

## Langues

L’interface suit la langue de votre navigateur, ou celle que vous choisissez dans les réglages : English, 简体中文, 繁體中文, 日本語, 한국어, Español, Français, Deutsch, Italiano, Português (Brasil), Русский et Türkçe.

## Développement

```sh
npm run watch   # recompile à chaque modification
npm run check   # vérification des types
npm test        # tests unitaires
```

TypeScript et CSS natif, assemblés avec esbuild. Les seules dépendances de développement sont TypeScript, esbuild et les définitions de types de Chrome.

## Licence

[MIT](../LICENSE)
