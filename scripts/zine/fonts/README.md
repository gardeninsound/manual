# Bundled fonts

Typst can only read TTF/OTF (not the `.woff2` the site's `@fontsource` packages
ship), so the zine PDF pipeline bundles these TrueType files and loads them via
`typst --font-path`. All three are licensed under the SIL Open Font License 1.1
(see `OFL.txt`) and sourced from the [google/fonts](https://github.com/google/fonts) repo.

| Family (Typst name) | Files | Role |
|---|---|---|
| Spectral | `Spectral-Regular/Bold/Italic/BoldItalic.ttf` | body text, captions, colophon |
| Archivo (Black) | `ArchivoBlack-Regular.ttf` | headings |
| Space Mono | `SpaceMono-Regular/Bold/Italic.ttf` | inline/code/monospace |

Note: the Archivo Black file registers under the family name **`Archivo`** in
Typst (it is the Black weight), which is why `zine.config.json` uses `"heading": "Archivo"`.
