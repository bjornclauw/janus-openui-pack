---
title: Generated pack files are committed
summary: pack.json, render.js and style.css live at the repository root and CI checks they are current
status: accepted
review_status: unreviewed
created: 2026-12-10
last_reviewed: 2026-12-10
---

# Generated pack files are committed

## Choice

`pack.json`, `render.js` and `style.css` are generated from `src/` but committed at the repository root. `npm run check` fails when they are stale, and the release workflow attaches them to each release.

## Reason

Janus, the catalogue and people installing by hand can take the pack from a checkout or a release without a build step. The catalogue's screenshot workflow points straight at the repository root.

## Consequences

- Never edit the three files; run `npm run build` and commit the result with the source change.
- Anything that reads the pack from a checkout (the catalogue, a Janus test pin) sees the generated files of that commit.
