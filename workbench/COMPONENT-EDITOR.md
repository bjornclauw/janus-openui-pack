# Live Component Source Editor + Preview — Design

Status: design only, no code changed.
Scope: `workbench/` dev testbench only. The pack stays renderer-only:
no React, no hooks, no runtime store, no action executor, no npm runtime
dependencies, no `ctx.openui` extensions. All editor machinery lives behind
the testbench server and never ships in `render.js` / `style.css` / `pack.json`.

## 1. Goal and non-goals

**Goal:** edit any file in `src/renderers/*.js` or `src/styles/*.css` in the
browser, see the currently selected component/program re-render against the
edited source without hand-running `npm run build`, see build/parse/render
errors inline, then save safely (backup + regenerate + staleness check).

**Non-goals (explicit):**

- No changes to the renderer contract, `contract/openui-runtime-v1.md`,
  `pack.json` shape, or pack id / root `Stack`.
- No new `ctx.openui` methods (two-repo rule in `PORTING.md` still applies).
- No React/hooks/store/query transport in the pack or the editor preview path.
- No npm **runtime** dependencies. New editor dependencies, if any, are
  `devDependencies` bundled by esbuild into `workbench/dist/` only.
- No remote editing, no multi-user, no auth. Localhost dev tool only.
- No replacement for `npm test` / `npm run check`. The editor surfaces fast
  errors; the CLI remains the source of truth.

## 2. Current architecture (what the design plugs into)

| Piece | File | Role today |
| --- | --- | --- |
| Dev server | `workbench/server.mjs` | Static server on `0.0.0.0`? (see §6 — must become `127.0.0.1`). Serves `/`, `/api/fixtures`, `/api/dashboards`, `/render.js`, `/style.css`, `/contract/mock.mjs`, `/vendor/marked.mjs`, `/workbench/*`. Prebuilds React pane via `buildReactPane()`. |
| React pane build | `workbench/build.mjs` | esbuild bundles `react-pane.jsx` → `workbench/dist/react-pane.js`; writes `dist/icons.json` by scanning dashboards/fixtures/showcase for `Icon("…")`. |
| App shell | `workbench/app.js` | Owns component/dashboard lists, `select()`, `postMessage` render/theme/guide to two iframes, `compare.js` snapshots, scan-all. |
| Pack iframe | `workbench/pack-pane.js` + `pack-pane.html` | Fetches `/render.js` once, `new Function("janus", source)({openui:{register}})` into a `registrations` Map, renders the parsed tree with `renderTree()`, runs `mount()` cleanups. Theme/guide via CSS files. |
| React iframe | `workbench/react-pane.jsx` | Reference implementation. Untouched by the editor. |
| Pack build | `scripts/build-pack.mjs` | Concatenates `RENDERER_FILES` (`shared.js` + 7 groups) and `STYLE_FILES` (7 groups) in fixed order; scans `janus.openui.register("…")` calls; validates each name exists in `@openuidev/react-ui` spec and is registered exactly once; writes `pack.json` + `render.js` + `style.css`; `--check` mode reports staleness. |
| Fast preview | `scripts/preview.mjs` | Concatenates `shared.js` + requested `--group`s from `src/` (no build), parses a program with `librarySchema(manifest)`, renders through `contract/mock.mjs`. This is the semantic model for "preview without building". |
| Harness | `test/harness.mjs` | `loadRenderers(source)` (`new Function` + register map), `createHarness(manifest, source)` with `escape/formatNumber/renderChildren` ctx. Server-side preview checking should reuse this, not reimplement it. |

Key insight: `preview.mjs` already proves we can render **source modules
directly** without touching generated files. The editor is `preview.mjs` as a
service + a browser editor + a safe save path that finally runs the real
`build-pack.mjs`.

## 3. UX layout (opinionated)

Add a third top-level mode next to `Components` / `Showcase`, reusing the
existing tab pattern in `workbench/index.html`:

```
[Components] [Showcase] [Editor]          ← new tb-tab #tab-editor
```

When `state.mode === "editor"`, the `.tb-view` region switches to an
editor grid (CSS grid, 3 columns on wide screens, stacked on narrow):

```
┌──────────────┬────────────────────────────┬─────────────────────┐
│ 1. Files     │ 2. Source editor           │ 3. Preview          │
│              │                            │                     │
│ ▸ renderers/ │  toolbar: file, dirty-dot, │  component picker   │
│   layout.js  │  group, keybindings hint   │  (mirrors app       │
│   content.js │  ───────────────────────── │  selection)         │
│   …          │  CodeMirror textarea       │  ─────────────────── │
│ ▸ styles/    │  ───────────────────────── │  pack iframe        │
│ ▸ generated/ │  4. Problems panel         │  (hot-swapped src)  │
│   render.js⛔│  syntax / register / render │  runtime toggle     │
│   style.css⛔ │  ───────────────────────── │  ─────────────────── │
│              │  5. Status bar             │  diff-vs-React mini │
└──────────────┴────────────────────────────┴─────────────────────┘
```

Concrete elements (ids follow existing `tb-*` naming):

1. **File tree** (`#editor-files`): two static groups, `src/renderers/` and
   `src/styles/`, filenames from `GET /api/editor/files`. Each row shows the
   group ownership from `PORTING.md` (e.g. `forms.js — Form, Input, …`) and a
   dirty dot. Third collapsed group `generated (read-only)`: `render.js`,
   `style.css`, `pack.json` — clicking shows a read-only notice + "open real
   source" link; attempting to type is blocked client-side AND server-side
   (403, see §6).
2. **Source editor** (`#editor-source`): CodeMirror 6 (JS + CSS modes),
   bundled to `workbench/dist/editor.js` (see §5). Plain `<textarea>`
   fallback if the bundle is absent so the testbench never hard-breaks.
   Debounced (400 ms) `check` on edit. Dirty indicator, `Cmd/Ctrl+S` to save,
   `Cmd/Ctrl+Enter` to force preview refresh.
3. **Preview** (`#editor-pack` iframe): reuses `pack-pane.html/js` with one
   addition — it accepts hot-swapped source (see §5, message `editor-source`).
   Component/program picker mirrors the main `state.selected`; a "pin to
   current component" default keeps context while editing. Runtime-simulation
   checkbox mirrored from the main header.
4. **Problems panel** (`#editor-problems`): three severities in one list,
   each row prefixed by origin tag:
   - `[syntax]` — `node --check` equivalent / esbuild transform failure with
     line:col, run on every keystroke-debounce via `POST /api/editor/check`.
   - `[register]` — duplicate `register("X")`, unknown component (not in
     upstream spec), or file edited that registers nothing (warn, not error).
   - `[render]` — exception thrown by the edited renderer for the current
     program/tree, plus `data-openui-runtime="missing"` marker count from
     the existing `postLog()` payload. Render errors never blank the editor;
     the last good source stays rendered with an error banner overlay.
5. **Status bar** (`#editor-status`): `saved ✓ hh:mm:ss · generated files
   IN SYNC / STALE (rebuild)` + file `mtime` + short sha. Stale state is
   polled (`GET /api/editor/status`, 5 s) and also pushed after any save.

Behavioral rules:

- Unsaved buffer ⇒ preview uses the **buffer** (hot-swap), status bar shows
  `previewing unsaved changes`. Save ⇒ buffer becomes file, full rebuild
  runs, preview reloads from `/render.js` + `/style.css`.
- Switching files with a dirty buffer ⇒ confirm dialog (keep / discard).
  Never silently drop edits.
- Editing a generated file is impossible: tree marks it `⛔ read-only`, the
  editor pane is `readonly`, and the server rejects the save with a message
  pointing at the real source file + owning group.

## 4. Data model

```ts
type EditableKind = "renderer" | "style";

interface SourceFile {
  path: string;            // "src/renderers/forms.js" (allowlist-checked)
  kind: EditableKind;
  group: string;           // "forms" — basename, maps to PORTING.md ownership
  components: string[];    // register() names found by scan (renderers only)
  mtimeMs: number;
  sha1: string;            // sha1 of file on disk
  size: number;
}

interface EditorBuffer {
  path: string;
  diskSha1: string;        // sha1 when loaded / last saved
  content: string;         // current textarea content
  dirty: boolean;          // content sha1 !== diskSha1
}

interface GeneratedArtifact {
  path: "render.js" | "style.css" | "pack.json";
  sha1: string;
  mtimeMs: number;
}

interface EditorStatus {
  files: SourceFile[];
  generated: GeneratedArtifact[];
  stale: boolean;          // disk generated !== fresh build output
  staleFiles: string[];    // subset that differs, e.g. ["render.js"]
}
```

Client state (new `editor` slice in `app.js`, or a separate
`workbench/editor.js` module — preferred, see §8):

```js
const editor = {
  open: null,              // path
  buffers: new Map(),      // path -> EditorBuffer
  problems: [],            // {origin:"syntax"|"register"|"render", line, col, message}
  status: null,            // EditorStatus
  previewKey: 0,           // increments per hot-swap; echoed by iframe
};
```

Hashing: `node:crypto` `createHash("sha1")` on the server; client compares
opaque strings only. `mtimeMs` is advisory (conflict hint); `sha1` is the
conflict authority (optimistic concurrency on save).

## 5. Build / watch strategy (no `npm run build` by hand)

There is **no file watcher**. The browser is the watcher. Three distinct
operations:

### 5.1 Live check (keystroke path, <50 ms target)

`POST /api/editor/check { path, content }` →

```json
{
  "syntaxOk": true,
  "registers": ["Form", "Input"],
  "registerErrors": [{"message": "duplicate register ..."}],
  "error": null
}
```

Server implementation: reuse `test/harness.mjs` `loadRenderers()` inside
try/catch for JS (catches syntax errors with line info via the thrown
`SyntaxError`), plus the same `janus.openui.register("…")` regex scan as
`build-pack.mjs` to detect duplicates and unknown names (needs `pack.json`
component list in memory — the server already loads `pack.json`). For CSS:
brace-balance + `/* unclosed` heuristic only; full CSS validation is a
non-goal, the preview render is the validator. No shell, no child process,
no esbuild needed on this path (esbuild transform is an optional
second opinion, not required for MVP).

### 5.2 Live preview (buffer path, no disk writes)

The server **never writes** on preview. Two supported transports (implement
(a), keep (b) as fallback):

- (a, preferred) **Client-side assembly + `postMessage`.** The client already
  has all open buffers; on debounce it `GET`s the remaining group sources
  once (cached), overlays dirty buffers, concatenates in canonical
  `RENDERER_FILES` order (`shared.js` first, edited group in its slot) and
  the matching CSS, then posts `{ type: "editor-source", key, js, css }` to
  the editor preview iframe. `pack-pane.js` gains ~30 lines: on
  `editor-source`, dispose `cleanups`, clear `registrations`, `new
  Function("janus", js)` again, replace the `<link href="/style.css">` with
  an injected `<style data-editor>` element, re-render current tree. On
  exception: keep last good registrations, show banner, report
  `{ origin: "render", message, stack }` via existing `log` channel.
- (b, fallback) `POST /api/editor/preview { overrides }` → `{ js, css }`
  assembled server-side (same concatenation, buffers overlaid). Useful if
  group sources grow large for client assembly.

No iframe reload on this path (preserves scroll/mount state where possible;
`mount()` cleanups still re-run — documented in §9 risks).

### 5.3 Save (disk path, the only path that writes)

`POST /api/editor/save { path, content, baseSha1 }`:

1. Allowlist + traversal check (§6). Reject generated paths with 403.
2. `baseSha1` must equal current disk sha1, else 409 `{"conflict": true,
   "diskSha1", "diskMtime"}` — client shows "file changed on disk (another
   editor / git checkout). Load disk / keep mine / diff".
3. Write backup: `workbench/.editor-backups/<group>/<file>.<iso-ts>.bak`
   (gitignored, capped at 20 per file, oldest pruned).
4. Atomic write: temp file + rename.
5. Run the real build **in-process**: refactor `scripts/build-pack.mjs` so
   its body becomes an importable `buildPack({ checkOnly })` (CLI wrapper
   stays). Server imports it — no `child_process`, no shell.
6. Recompute `EditorStatus`, return `{ saved, backup, generated, stale }`.
   Client reloads editor preview iframe from `/render.js` (cache-busted) to
   confirm saved state renders, clears dirty dot, updates status bar.

Staleness detection (`GET /api/editor/status`): server keeps in-memory
`pack.json` + source reads; `stale = current generated bytes !==
buildPack-output bytes` computed the same way `--check` does. The editor
also warns at load if generated files are already stale ("someone edited
`src/` since the last build").

MVP debouncing: check 400 ms after keystroke; preview hot-swap 600 ms;
status poll 5 s. Later: esbuild incremental context if concatenation becomes
slow (it won't — sources are small).

## 6. Server API and security

All routes under `/api/editor/*`, served by the existing
`workbench/server.mjs` (extend the `createServer` handler, no new server).

| Method + route | Body | Returns |
| --- | --- | --- |
| `GET /api/editor/files` | — | `{ files: SourceFile[] }` |
| `GET /api/editor/file?path=…` | — | `{ path, content, sha1, mtimeMs }` |
| `POST /api/editor/check` | `{ path, content }` | `{ syntaxOk, registers, registerErrors, error }` |
| `POST /api/editor/preview` | `{ overrides: { [path]: content } }` | `{ js, css, warnings }` (fallback path) |
| `POST /api/editor/save` | `{ path, content, baseSha1 }` | `{ saved, backup, generated, stale, status }` |
| `GET /api/editor/status` | — | `EditorStatus` |

Security (all mandatory, all testable):

1. **Localhost only.** `server.listen(port, "127.0.0.1")`. Document that
   binding to `0.0.0.0` is a defect. Add a startup log line with the bind
   address.
2. **Path allowlist, not blocklist.** `const EDITABLE =
   /^src\/(renderers|styles)\/[a-z]+\.(js|css)$/`. Anything else → 403.
   Generated files (`render.js`, `style.css`, `pack.json`) are never in the
   set; saves to them return `403 { error: "generated file — edit src/…" }`.
3. **Traversal-proof resolution.** After allowlist match, `resolve(root,
   path)` and assert `startsWith(root + sep)`. The existing `inside()` helper
   is the pattern to reuse. Reject `..`, absolute paths, backslashes,
   null bytes, and query strings smuggled into `path`.
4. **No shell, no arbitrary commands.** Build runs via imported
   `buildPack()`. No `child_process`, no `node -e` of editor content outside
   `new Function` sandbox-equivalent already used by harness/preview (which
   executes renderer source by design — that is the feature, and it runs in
   the developer's own Node process, same trust level as `npm run preview`
   today).
5. **Backups + diffs.** Every save writes a timestamped backup first and
   returns `{ backup, diff }` where `diff` is a capped (e.g. 200-line)
   unified diff for the "what changed" confirmation. Prune to 20 backups.
6. **Optimistic concurrency.** `baseSha1` required on save; mismatch → 409.
   Prevents clobbering external edits (git pull, second editor tab).
7. **Body limits.** `Content-Length` cap 512 KB per request; oversized → 413.
   Editor content is small; this bounds accidental pastes.
8. **Dev-only gating.** All `/api/editor/*` routes return 404 unless the
   server was started with `JANUS_EDITOR=1` (or `--editor` flag). Default
   `npm run testbench` shows no Editor tab (client hides it after
   `GET /api/editor/status` → 404). This keeps the comparison testbench
   pristine and makes "editor code never runs in review mode" enforceable.
9. **No persistence of secrets.** Nothing in the editor path reads or logs
   env vars, vault paths, or note contents.

## 7. How custom components fit (future flow, constrained by today's scanner)

Today `scripts/build-pack.mjs` has **fixed** `RENDERER_FILES` /
`STYLE_FILES` lists and `pack.json` components derive from
`@openuidev/react-ui` upstream — a custom Janus component cannot exist
without touching the scanner. The design keeps that invariant and adds one
sanctioned extension point:

- **New group `custom.js` / `custom.css`** (`src/renderers/custom.js`,
  `src/styles/custom.css`), appended **last** in both lists. Created once
  (empty IIFE + header comment) as part of the editor MVP groundwork.
- Editor "New custom component" wizard (Phase 2, §10) scaffolds into
  `custom.js` only — never into `shared.js` or another group's file
  (enforces the PORTING.md "do not edit another group's files" rule
  mechanically):
  1. Name input → validated: `PascalCase`, not colliding with upstream spec
     names or existing registrations (checked via `/api/editor/check`).
  2. Template inserted at the end of the `custom.js` IIFE:
     ```js
     janus.openui.register("MyCard", (props, ctx) => {
       return `<div class="janus-openui-my-card">${ctx.escape(props.title ?? "")}</div>`;
     });
     ```
     (function-style first; `{ render, mount }` object-style offered as a
     second snippet for interactive components).
  3. Matching CSS skeleton appended to `custom.css` using only
     `var(--…)` tokens; a lint rule in `check` rejects `#[0-9a-f]{3,6}`,
     `rgb(`, `hsl(` outside comments.
  4. Fixture scaffold: appends a block to
     `examples/component-showcase.md` (required by `test:coverage`) and
     regenerates fixtures via the existing `generate-fixtures.mjs`
     (`npm run fixtures` equivalent, in-process import like `buildPack`).
  5. Scene suggestion: prints the one-line OpenUI program to paste into a
     dashboard showcase file — dashboards stay hand-authored.
- Manifest consequences (explicit): custom names are **not** in the upstream
  spec, so `build-pack.mjs`'s "unknown renderer" throw must gain a
  `CUSTOM_COMPONENTS` exemption list derived from scanning `custom.js`
  first. `pack.json` gains them with `"render": name` and a
  `"custom": true` marker plus props from a JSDoc-adjacent schema comment
  (Phase 2 detail; MVP wizard is disabled until that scanner change lands —
  the editor must not silently produce components the build rejects).

Until Phase 2, the editor supports editing all existing groups; the "new
component" button is present but explains it is parked pending the
`custom.js` scanner exemption.

## 8. Concrete code outline

New files (all under `workbench/`, none in `src/` except the empty
`custom.js`/`custom.css` groundwork noted above):

```
workbench/editor.html        # editor mode markup (loaded as template into index.html view,
                             # or standalone route /editor served by server.mjs)
workbench/editor.js           # file tree, buffers, debounce, save, status poll (type="module")
workbench/editor-pane.html    # preview iframe: clone of pack-pane.html with editor channel
workbench/editor-codemirror.js # esbuild entry: imports codemirror JS/CSS modes → dist/editor.js
workbench/dist/editor.js      # built artifact (gitignored, like react-pane.js)
```

Changed files:

```
workbench/server.mjs   # 127.0.0.1 bind; JANUS_EDITOR gate; /api/editor/* routes;
                       # import { buildPack } from ../scripts/build-pack.mjs
workbench/app.js        # mode="editor" tab wiring; delegate to editor.js (no editor logic inline)
workbench/pack-pane.js  # + onEditorSource handler (clear regs, re-exec, swap <style>, re-render)
workbench/index.html    # Editor tab button + editor grid containers
scripts/build-pack.mjs  # extract export async function buildPack({checkOnly}) — CLI thin wrapper
package.json            # "testbench:editor": "JANUS_EDITOR=1 node workbench/server.mjs"
                        # (+ devDeps for codemirror in Phase 1, see below)
```

Message protocol (`postMessage`, `*` origin like existing panes — same trust
domain, localhost page to localhost iframe):

```js
// parent → editor preview iframe
{ type: "editor-source", key: 12, js: "<concatenated renderers>",
  css: "<concatenated styles>", program: "root = Stack([...])", tree: {...} }
// iframe → parent (reuse existing "log" channel, add editor fields)
{ type: "log", pane: "editor-pack", key: 12,
  data: { runtime, calls, actions, markers, editorError: null | {message, stack, line} } }
{ type: "ready", pane: "editor-pack" }
```

`key` echo lets the parent ignore late renders after rapid typing (only the
highest key updates the Problems panel render section).

`pack-pane.js` addition sketch:

```js
let editorCssEl = null;
window.addEventListener("message", event => {
  const message = event.data || {};
  // ... existing render/theme/guide handlers ...
  if (message.type === "editor-source") return applyEditorSource(message);
});
function applyEditorSource({ key, js, css, program, tree, runtime }) {
  try {
    cleanups.forEach(fn => { try { fn(); } catch {} });
    cleanups = []; mounts = []; registrations.clear();
    new Function("janus", js)({ openui: { register: (n, r) => registrations.set(n, r) } });
    if (!editorCssEl) {
      document.querySelector('link[href="/style.css"]')?.remove();
      editorCssEl = Object.assign(document.createElement("style"), { dataset: { editor: "true" } });
      document.head.appendChild(editorCssEl);
    }
    editorCssEl.textContent = css;
    render(tree ?? parseProgram(program), runtime);
    postLog(key, null);
  } catch (error) { postLog(key, serializeError(error)); /* keep last good */ }
}
```

Server route sketch (`workbench/server.mjs`):

```js
const EDITABLE = /^src\/(renderers|styles)\/[a-z]+\.(js|css)$/;
function editorPath(p) {
  if (!EDITABLE.test(p)) return null;
  const full = resolve(root, p);                       // node:path resolve
  return full === root || full.startsWith(root + sep) ? full : null;
}
// in handler, before static routes:
if (pathname.startsWith("/api/editor/")) {
  if (process.env.JANUS_EDITOR !== "1") return notFound(response);
  return handleEditor(request, response, pathname);
}
```

`handleEditor` dispatches `files | file | check | preview | save | status`,
each with method check, JSON body cap, and allowlist validation. `check`
imports `{ loadRenderers }` from `../test/harness.mjs`; `save` imports
`{ buildPack }` from `../scripts/build-pack.mjs` and `buildFixtures` from
`../scripts/generate-fixtures.mjs` (fixtures regen only in Phase 2 custom
flow; plain saves do not touch fixtures).

Editor highlighting choice (opinionated): **CodeMirror 6**, added as
`devDependencies` (`codemirror`, `@codemirror/lang-javascript`), bundled via
a new `buildEditorPane()` in `workbench/build.mjs` mirroring
`buildReactPane()` → `workbench/dist/editor.js`. Rationale: real JS/CSS
modes, no runtime cost to the pack (testbench-only bundle, same pattern the
repo already accepts for React). If reviewers reject the dep, the fallback
is a dependency-free `<textarea>` + read-only `<pre>` tokenizer overlay —
acceptable for MVP but worse for bracket matching, so CodeMirror is the
recommendation.

## 9. Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| Hot-swap executes untrusted-while-typing JS via `new Function` | Same trust level as `npm run preview` today (developer's own machine, own source). Never exposed off-localhost (§6.1, §6.8). Syntax-checked before execution; exceptions keep last good registrations. |
| `mount()` cleanups leak across hot-swaps (timers, listeners) | `applyEditorSource` runs all `cleanups` before clearing (existing pattern in `render()`); document that global side effects in `mount` are a bug — query `container` only (PORTING.md rule restated in editor hint text). |
| Concatenation order bugs (group A references group B helper) | Client/server assembly uses the canonical `RENDERER_FILES` order imported from one shared constant (export it from `build-pack.mjs` alongside `buildPack`). `shared.js` is never editable (allowlist excludes it — deliberate: shared helpers change rarely and break everything). |
| Unsaved-buffer vs saved-file confusion ("why did CI fail?") | Status bar always shows dirty state + preview provenance (`buffer` vs `saved`); save is explicit `Cmd/Ctrl+S`; `EditorStatus.stale` banner when disk and generated diverge. |
| CSS bleed across components in preview | Same as production (global `style.css`) — that is the point of the preview. Editor shows which file each rule came from via file tree; no CSS modules, consistent with Obsidian-variable architecture. |
| Concurrent edits (two tabs, git checkout) | `baseSha1` optimistic concurrency → 409 with both SHAs; backups make recovery trivial. |
| Editor scope creep (becomes an IDE / component store) | Phase gates in §10; non-goals in §1 are acceptance criteria. No program editing in MVP (program picker is read-only; program authoring stays in fixtures/dashboards). |
| Generated-file edits bypassing the build | Triple guard: UI read-only + server 403 + `--check` in CI still catches drift. |

## 10. MVP vs later phases

**MVP (this design, ~1 reviewable change set):**

- `buildPack()` extraction (no behavior change; CLI output identical).
- Server: localhost bind, `JANUS_EDITOR` gate, `files/file/check/status/save`
  routes (skip `preview` route — use client-side assembly path (a)).
- Client: Editor tab, file tree, CodeMirror-or-textarea editor, debounced
  check + hot-swap preview against current component, Problems panel
  (syntax/register/render), status bar with stale badge, save with backup +
  rebuild + 409 conflicts.
- `pack-pane.js` `editor-source` handler in the editor preview iframe only.
- Empty `src/renderers/custom.js` + `src/styles/custom.css` wired into the
  build lists (zero components; proves ordering, reserves the extension
  point). Docs: this file + a `PORTING.md` pointer paragraph.

**Phase 2 — custom component wizard:** name validation, snippet insertion,
CSS-variable lint, `CUSTOM_COMPONENTS` scanner exemption, showcase +
fixture scaffolding, `test:coverage` integration.

**Phase 3 — nice-to-haves (only if MVP proves out):** program scratchpad
(edit the OpenUI program text live alongside source), upstream diff view
("what changed in `@openuidev/react-ui` X.Y.Z for this component"),
per-component isolation toggle (render group-under-edit standalone), backup
browser/restore UI.

## 11. Acceptance checklist

- [ ] `npm run testbench` (no flag): no Editor tab, no `/api/editor/*`
      (404), byte-identical behavior to today.
- [ ] `JANUS_EDITOR=1 npm run testbench`: Editor tab works; edit
      `forms.js`, see preview update without running build.
- [ ] Syntax error in buffer → `[syntax]` problem with line number, preview
      keeps last good render + banner.
- [ ] Duplicate/unknown `register()` → `[register]` problem naming the file.
- [ ] Save → backup written, `render.js`/`style.css` regenerated, status bar
      shows IN SYNC, `npm run check` passes.
- [ ] Direct save attempt to `render.js` → 403 with pointer to `src/`.
- [ ] External file change + save → 409 conflict, no silent overwrite.
- [ ] `npm test` still green; no new runtime dependencies in `package.json`
      `dependencies` (there are none — keep it that way).
