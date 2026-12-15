# Source and archived art

Nothing in this folder is loaded by Tiny Taps or cached for offline play. It
sits outside `assets/` so the shipped art is easy to tell apart from the
material it was made from, and so a deploy can leave it out.

- `animal-sheets/` — the four uploaded animal grid sheets, kept unsliced for
  provenance. The storybook cutouts in `assets/animal-art/` replaced them.
- `playhouse-sheets/` — the uploaded Play House sheets.
  `scripts/slice-playhouse-art.py` cuts them into `assets/playhouse/`.
- `animal-coloring/` — the generated coloring alternatives traced by
  `scripts/trace-animal-coloring.mjs`. Coloring keeps its original sketches
  and never loads these (`npm run check` enforces it).

Baby Boo's approved reference drawings stay in `assets/babyboo/source/`,
next to the anchors `scripts/prepare-babyboo-art.py` extracts from them.
