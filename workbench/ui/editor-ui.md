# Editor tab UI — mock rationale

Static mock: `workbench/ui/editor-mock.html` (self-contained, inline CSS/JS only).
Theme toggle switches `html[data-theme]`; all colors come from the existing
Obsidian CSS variables copied from `workbench/theme.css`, so dark/light match
the testbench without new tokens.

## Layout (mirrors COMPONENT-EDITOR.md §3)

- **Top tabs:** `Components / Showcase / Editor` with `Editor` active
  (`aria-selected="true"`), reusing `.tb-tabs` / `.tb-tab`.
- **Left — file tree:** two open groups (`src/renderers/`, `src/styles/`)
  plus a collapsed `generated (read-only)` group. Each row reuses the
  card/dot/mini-badge language (`.tb-mini`, orange dirty dot on
  `forms.js ● unsaved`). Group ownership hints (e.g. `Form, Input, Select…`)
  come from `PORTING.md` / `COMPONENT-MAP.md`. Generated rows carry a
  `⛔ blocked` badge, `read-only` mini, and a `title` pointing at the real
  source — matching the triple guard (UI read-only + server 403 + `--check`).
- **Center — source editor:** toolbar (`file · dirty badge · group badge ·
  keybindings · Reset / Save`), a realistic `forms.js` snippet
  (`ruleAttrs` + `register("Input")`, `ctx.escape` visible), one error line
  highlighted (line 42). Below it the **Problems** panel with one entry per
  origin: `[syntax]` (line:col), `[register]` (duplicate register), `[render]`
  (last-good + `missing` marker count, preview key `#42`). Status bar shows
  `saved ✓ hh:mm:ss · generated: stale · previewing buffer · mtime/sha`.
- **Right — preview:** component picker (pinned to current selection),
  runtime toggle, Pack canvas with `buffer` badge + banner overlay
  ("previewing unsaved changes"), a believable service-request form (not lorem
  ipsum), plus a React reference strip and the `log`-channel payload.
  Status note under it states the save pipeline explicitly.

## Key decisions

1. **IDE, not admin panel:** monospace file names, gutter line numbers,
   zebra striping, error-line wash, keybinding hints, `mtime/sha/key`
   provenance — the chrome a developer trusts during hot-swap.
2. **Reuse `tb-*` language:** header, sidebar, tabs, buttons, badges, pills,
   muted text, borders, radii all match `theme.css` values; only new class
   prefix is `ed-*` scoped to this mock so nothing leaks into the pack.
3. **Honest states everywhere:** dirty vs saved, buffer vs saved preview,
   current vs stale generated, reference vs hot-swapped render. No green
   "all good" mock — stale + one error per panel shows the design under load.
4. **Narrow layout:** grid is `1.6fr / 1fr`, collapses to one column under
   1100px; sidebar stacks on top and problem rows wrap under 560px.
   Matches the existing 900px breakpoint spirit.

## Integration notes

- Real implementation keeps this markup split: tree → `editor.js` file list,
  toolbar → buffer dirty/save/reset, code → CodeMirror bundle with
  `<textarea>` fallback, problems → `POST /api/editor/check` + iframe `log`
  channel, preview → `postMessage {type:"editor-source", key, js, css}`,
  status bar → `GET /api/editor/status` poll + post-save push.
- Switching files with a dirty buffer must confirm (keep/discard); generated
  saves return 403 pointing at `src/`.
- No new `ctx.openui` methods, no runtime deps, no pack changes — all editor
  code stays behind `JANUS_EDITOR=1` per the design doc.
