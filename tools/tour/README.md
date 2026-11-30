<!--
  - SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
  - SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Web tour

A step-by-step tour of Cantoria's functions with the pictures of
`docs/screenshots`, in English (`docs/tour/index.html`) and German
(`docs/tour/de/index.html`). Each page is a single file with its styles and
player inline; it loads the pictures by relative path and needs no server,
no library and no network. Open it in a browser (from a clone, a download of
the repository or GitHub Pages; GitHub itself shows `.html` files as source).

The player: chapters, Previous and Next, arrow keys, Home and End, an
optional autoplay with Pause, `#step-N` in the address (e.g.
`docs/tour/de/index.html#step-9`), a frame with dimmed surroundings and an
optional zoom onto it. With "reduce motion" in the system settings nothing
moves. Light and dark theme, from 360 px width.

## Files

| File | What it is |
|---|---|
| `tour.mjs` | The script: chapters and scenes with pictures, titles, texts and highlights. Edit this. |
| `build.mjs` | Checks the script and writes the two pages (`npm run tour`). |
| `player.js` | The player, inlined into the pages. |
| `tour.test.mjs` | Runs the check and fails when the pages are not built from the current script (part of `npm test`). |

## Updating

1. Change the scenes in `tour.mjs`: the order, the texts (plain language, at
   most 200 characters, German in the du-form of the interface) or the
   pictures. A scene names a picture of `docs/screenshots` without `.png`;
   the German tour takes the one of the same name in `docs/screenshots/de`,
   or `shot: { en, de }` names two different ones.
2. After a change of the interface, take the pictures again with
   [tools/screenshots](../screenshots/README.md); the tour uses them as they
   are.
3. Run `npm run tour` and commit `tools/tour` and `docs/tour` together.
   `npm test` fails when the pages are out of date.

## Finding the highlight

`highlight: [x, y, width, height]` is in percent of the picture, so it stays
right at any size. Open the picture in an image viewer that shows the cursor
position in pixels (e.g. Paint, GIMP), read the top left corner and the size
of the area, and divide by the width or height of the picture:
x = left / width × 100, y = top / height × 100, and so on. Check the result
in the tour (`#step-N`) and nudge it by a percent where needed. When the
English and the German picture differ, give `highlight: { en: [...], de:
[...] }`; a language without a rectangle shows the whole picture. `zoom:
true` moves the view onto the rectangle; keep it for small areas.
