# Port new tab — UI mock (`workbench/ui/porting-mock.html`)

Static, self-contained mock (inline CSS + ~40 lines of mock-only JS, no libraries,
no server calls). Open the file directly in a browser; use the Theme select to
check `data-theme="dark"` / `"light"`.

## What the mock shows

A plausible upstream bump **0.20.3 → 0.21.0** (+2 components, 3 prop deltas) with
`ToggleGroup` selected, walking the workflow from `PORTING-WORKBENCH.md` §2:

1. **Pick** — left queue with all four statuses: `unported` (ToggleGroup,
   ToggleGroupItem data-only, Rating), `prop-delta` (DatePicker, Select, Button),
   `contract-needed` (CommandPalette, plugin-needed → STOP), `ported` (Table, Modal,
   Form, Callout). Each row carries prop counts, owner group file, and a one-line
   context, mirroring the existing `tb-card` + `tb-dot` + `tb-mini` pattern.
2. **Inspect** — center: identity (name, status badge, prop count, group),
   signature line, prop table (type / required / default / upstream zod line),
   and read-only source tabs **Zod schema / Upstream render / Pack renderer /
   Pack CSS** with realistic snippets. Pack tabs are labelled scaffold targets.
3. **Scaffold → Preview → Verify** — right column, one card per stage.

## Key UI decisions

- **Stages are colour-coded, not just labelled.** Scaffold = blue top border,
  Preview = green, Verify = accent. A `3 Scaffold · 4 Preview · 5 Verify` stepper
  (step numbers match the workflow doc) sits above the cards, and each card
  repeats its kicker (`Stage N · name — what it does`). The numbers deliberately
  start at 3 because Pick (1) and Inspect (2) are the queue + center column.
- **Preview is compact, not a second full pane pair.** Two mini panes (React
  segmented control vs dashed stub placeholder with the
  `data-openui-runtime="missing"` marker) plus a one-line compare status. The full
  React/pack iframes stay in Components; Port new reuses that pane driver for
  real (§5 of the design doc) and only needs the at-a-glance state here.
- **Contract log lives inside the Preview card**, labelled simulated, with the
  mock-double warning. `contract-needed` rows (CommandPalette) are the escape
  hatch: no scaffold action, link the two-repo contract change instead.
- **Verify is a primary action with a scoped checklist**, each line naming the
  real gate (`node --check`, preview render, coverage block, fixtures round-trip,
  `compare.js` status) and its blocked/waiting state. The card states the rule
  that the bench never runs `npm run build` unprompted.
- **Visual language reuse:** `tb-header`, `tb-tabs` (Port new active), `tb-card`,
  `tb-badge`/`tb-mini`/`tb-dot` (extended with `unported / prop-delta /
  contract-needed` statuses), `tb-sig`, `tb-muted`, `tb-button`, monospace source
  boxes. Theme comes straight from `theme.css` (`:root` + `:root[data-theme]`
  Obsidian variables); the mock copies only the tokens it uses.
- **Responsive:** 3 columns → 2 (right column becomes an auto-fit card grid at
  ≤1240px) → 1 column with a scroll-capped queue at ≤860px, following the
  existing `theme.css` breakpoint approach.

## Integration notes (for the real build)

- Queue rows map to `GET /api/manifest-diff` + `PortingTask` (`porting-tasks.json`);
  status pills already use the doc's `PortStatus` vocabulary.
- Inspector prop rows map to `GET /api/schema` + zod line from `GET /api/source`;
  source tabs map 1:1 to `schema | index | presentational` + pack renderer/CSS.
- Scaffold card = `POST /api/porting/scaffold`; contract log = mock `calls` posted
  by the pack pane; Verify card = `POST /api/porting/verify` streamed log.
- The mock fakes: all data (hardcoded bump scenario), selection (header fields
  only — prop table and sources stay ToggleGroup), and every button action.

## Open questions

- Should `prop-delta` rows show old→new inline in the queue, or only in the
  inspector? Mock shows a compact `+2 / ±1` summary; full before/after lives in
  the inspector per §4 of the design doc.
- Does the compact preview need the prop editor (§3.1), or is the editor
  center-column under the inspector? Mock leaves a slot: prop editing could dock
  above the source viewer without changing this layout.
