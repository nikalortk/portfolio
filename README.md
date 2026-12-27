<img src="assets/icon.svg" width="64" height="64" alt="">

# portfolio

One page about me: the languages I write, my English level, GitHub, LinkedIn and email.
Point at a language and the dots behind the page form its signs.

Open `index.html` in a browser. There is nothing to install or build.

- `index.html` has all the text and links. Every text is there twice, `lang="en"` and `lang="ka"`, so change both.
- `styles.css` has the layout and the light and dark colours.
- `dots.js` draws the dots.
- `main.js` runs the programming languages, the link underlines, and the switches for Georgian and the theme.

To add a language, copy one of the buttons in `index.html`, in both the English and the Georgian text, and change:

| Attribute | What it is | Example |
| --- | --- | --- |
| `--c` | its colour | `#e8562a` |
| `data-marks` | the two signs the dots form | `<>` |
| `data-open`, `data-close` | the code around the name | `<h1>`, `</h1>` |

The fonts are [Archivo](https://github.com/Omnibus-Type/Archivo), [Geist Mono](https://github.com/vercel/geist-font) and [Noto Sans Georgian](https://github.com/notofonts/georgian), cut down to the letters the page needs. Their licences are in `assets/fonts`.

Created in [T3 Code](https://t3.codes).
