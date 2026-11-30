<!--
  - SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
  - SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Web tour

A step-by-step tour of Cantoria's functions with the pictures of
`docs/screenshots`, in German (`docs/tour/de/index.html`) and English
(`docs/tour/index.html`). Each page is a single file with its styles and
player inline; it loads the pictures by relative path and needs no server,
no library and no network. Open it in a browser (from a clone, a download of
the repository or GitHub Pages; GitHub itself shows `.html` files as source).

The start screen asks "What do you do in the choir?" and offers a path per
role: singing in the choir, conducting, looking after the archive, the
board, and "Show everything". Each path shows only its scenes, from simple to
complex, and ends with "How to get started". The address holds path and
step: `#weg=singen&schritt=3` (German), `#path=sing&step=3` (English);
`#step-N` opens the path "Show everything".

The player: chapters (a numbered list beside the picture on a wide screen,
one row to scroll on a phone), Previous and Next, arrow keys, Home and End,
an optional autoplay with Pause (at least 15 seconds per scene, longer for
longer texts), a frame with dimmed surroundings and an optional zoom onto
it. Each scene shows who does it ("Done by: …"), optionally a hint "Try it"
and, in the closing scenes, a short list of next steps with a link to a
guide. With "reduce motion" in the system settings nothing moves or
scrolls. Light and dark theme, from 360 px width.

## Files

| File | What it is |
|---|---|
| `tour.mjs` | The script: roles, paths, chapters and scenes with pictures, texts, highlights. Edit this. |
| `build.mjs` | Checks the script and writes the two pages (`npm run tour`). |
| `player.js` | The player, inlined into the pages. |
| `tour.test.mjs` | Runs the check, checks the paths (the singers' path is short and never shows the page "Due") and fails when the pages are not built from the current script (part of `npm test`). |

## Updating

1. Change the scenes in `tour.mjs`. A scene names a picture of
   `docs/screenshots` without `.png`; the German tour takes the one of the
   same name in `docs/screenshots/de`, or `shot: { en, de }` names two
   different ones. `roles` says in which paths the scene appears, `who`
   who does it, `path` makes it the closing scene of one path.
2. Texts: German first, du-form as in the interface, plain language, at most
   200 characters; titles as tasks ("How to …"). Explain a term the first
   time it appears (copy, shelf mark, version, digital notes). `alt`
   describes the picture briefly; screen readers read title and text anyway.
3. After a change of the interface, take the pictures again with
   [tools/screenshots](../screenshots/README.md); the tour uses them as they
   are.
4. Run `npm run tour` and commit `tools/tour` and `docs/tour` together.
   `npm test` fails when the pages are out of date.

**Still to do:** German pictures of the concert folder and the stage view
(`concert-folder`, `stage-view` in `docs/screenshots/de`). Until then the
German tour shows the English ones (`deFromEnglish: true`), and its texts
do not quote their buttons. The picture `settings-roles` still shows the
roles before their grouping; take it again.

## Finding the highlight

`highlight: [x, y, width, height]` is in percent of the picture, so it stays
right at any size. Open the picture in an image viewer that shows the cursor
position in pixels (e.g. Paint, GIMP), read the top left corner and the size
of the area, and divide by the width or height of the picture:
x = left / width × 100, y = top / height × 100, and so on. Check the result
in the tour (`#step-N`) and nudge it by a percent where needed. When the
English and the German picture differ, give `highlight: { en: [...], de:
[...] }`; a language without a rectangle shows the whole picture. `zoom:
true` enlarges the rectangle to about 85 % of the picture (at most 2.5
times); keep it for small areas, and leave out parts that are cut off at the
edge of the picture.
