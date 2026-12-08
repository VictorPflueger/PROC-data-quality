# Vici, copied into this prototype

These files come unchanged from Vici, Victor Pflüger's design system
(<https://victorpflueger.github.io/ViciDesign/index.html>): version **v2.0.0** as it stands on main at commit **`bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235`**
(7 December 2026). The release is not tagged yet, so this one commit of main is the pin for every prototype rebuilt
on Vici 2.0. The prototype loads these files from here rather than from a CDN, so every page is served from this
site alone.

| File here | What it is |
|---|---|
| `dist/*` | Vici's `dist/` folder: the stylesheet (`vici.css`, `vici.min.css`), its tokens (`vici-tokens.css`, `tokens.json`), the icon sprite, the theme script and `vici.js` with the How it works guide and the behaviours of its components |
| `assets/fonts/*` | Source Sans 3, Source Serif 4 and Source Code Pro, as the stylesheet expects them, with the SIL Open Font License of each family |
| `assets/brand/*` | Victor's portrait for the byline |
| `assets/brand/icons/*` | The brand's favicons, app icons, lockup images, web manifest and where they come from |
| `assets/logo/*` | Vici's logo files at the top of the folder |
| `assets/logo/vertex/*` | The vertex logo, its lockups and small sizes |
| `assets/logo/monogram/*` | The monogram |
| `assets/logo/wordmark/*` | The wordmark |
| `assets/logo/archive/*/*` | Earlier logos (facet, honeycomb, vertex-hex), kept by Vici as an archive and unused here |
| `assets/marks/*` | LinkedIn's and GitHub's marks, as their owners publish them, and where they come from |
| `assets/docs/*` | The scripts and styles of Vici's own documentation pages, copied with `assets/` and unused here |
| `LICENSE` | Vici's licence |

Keep the folder structure: the stylesheet finds the fonts at `../assets/fonts/`. Never edit these
files; a fix belongs in Vici, and comes here with its next release. `tests/vici.mjs` and `tests/vici-files.mjs`
compare every file with ViciDesign at the commit above.

**Licence.** `LICENSE` covers all of it: Vici's code is MIT-licensed; the fonts are under the SIL Open Font
License; Victor Pflüger's name, portrait and logo are reserved for his own use; LinkedIn's and GitHub's marks
belong to their owners.

**Updating.** Copy `dist/` and `assets/` from ViciDesign at the new release, and `LICENSE`, over these, change
the commit above and in the GitHub Actions workflow, then run the tests and look at the page in light and dark.
