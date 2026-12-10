# janus-openui-pack

The official OpenUI component pack for the
[Janus](https://github.com/bjornclauw/obsidian-janus) Obsidian plugin.

Janus renders OpenUI Lang natively. This repository is the **renderer-only component pack**:
it owns the official vocabulary manifest, the native renderers and the pack CSS. The Janus
plugin repository owns parsing, validation, the pack loader, prompt assembly and the OpenUI
runtime. See its
[OpenUI integration guide](https://github.com/bjornclauw/obsidian-janus/blob/main/docs/openui-integration-guide.md).

## What this repository is

- The official pack for the 82-component base `openuiLibrary` from
  `@openuidev/react-ui`, pinned in `package.json`.
- A source tree of per-group renderers (`src/renderers/`) and styles (`src/styles/`), plus a
  generator that writes `pack.json`, `render.js` and `style.css`.
- A native, framework-free pack: plain classic JavaScript, no React, no runtime dependencies.

## What this repository is not

- Not the Janus plugin, parser, loader, prompt builder or installer.
- Not the OpenUI runtime. State and bindings, actions, queries/mutations, streaming and form
  validation belong to the Janus plugin.
- Not a React project and not a copy of `@openuidev/react-ui`. React hooks and providers are
  not copied here; the React pack is only the behaviour reference.
- Not a place for Janus-specific component names, a reduced vocabulary or hand-edited
  generated files.
- Not the chat library. This pack covers the base `openuiLibrary`; `SectionBlock`,
  `SectionItem`, `FollowUpBlock` and `FollowUpItem` from `openuiChatLibrary` are out of scope
  unless that is explicitly decided.

## Runtime boundary

This repository owns native renderers, local UI behaviour and CSS only. The OpenUI runtime —
state and bindings, actions, queries/mutations, streaming and form validation — lives in the
Janus plugin and is built on `@openuidev/lang-core`. The full capability checklist is in the
[OpenUI runtime contract](https://github.com/bjornclauw/obsidian-janus/blob/main/docs/openui-runtime-contract.md).

The pack-facing contract **v1 is frozen** in
[`contract/openui-runtime-v1.md`](contract/openui-runtime-v1.md). It defines the `ctx.openui`
object (`run`, state fields, form fields, validation, streaming/loading flags and optional
host bridges). `contract/mock.mjs` is the local test double. The React pack consumes the same
capabilities through `@openuidev/react-lang` hooks; we mirror the capabilities, not the React
hook code. Do not add React hooks or runtime state to this repository.

The current target is **local interactive parity** with an HTML/CSS/JS widget: state fields,
local `@Set`/`@Reset`/`@OpenUrl` actions, forms and validation. `@ToAssistant`, streaming,
Query/Mutation and a model/tool provider are later host integrations, not pack work.

## Contributing

[`PORTING.md`](PORTING.md) is the contributor rule set: source layout, the renderer contract,
the interactive boundary and the done checklist. The frozen runtime API is
[`contract/openui-runtime-v1.md`](contract/openui-runtime-v1.md); `contract/mock.mjs` is the
test double.

A renderer task usually does not need the Janus plugin source or the Obsidian API: `pack.json`
has the exact props, the upstream `@openuidev/react-ui` source is in `node_modules`, and
`npm run preview` renders a program locally. Switch to `obsidian-janus` only for a contract
change, the manifest format, prompt integration or runtime behaviour.

Run `npm test`, `npm run test:note` and `npm run check` before reporting a change. Real-pair
integration (the loader, runtime and pack together) is tested in `obsidian-janus` against a
pinned pack artifact; this repository tests against the contract mock and does not import the
plugin or Obsidian.

## Install

1. In Janus, open **Settings → OpenUI components** and use **Open folder**, or create the
   folder manually.
2. Remove the `janus-test` pack if it is installed. Component names are globally unique, so
   the test pack and the official pack cannot be installed together.
3. Copy `pack.json`, `render.js` and `style.css` into
   `<vault>/Janus/openui/packs/openui-official/`.
4. Use **Reload** in the same settings section.

## Build

```sh
npm ci
npm run build
npm run fixtures
npm test
npm run test:note
npm run check
```

`npm run build` regenerates `pack.json`, `render.js` and `style.css` from the source modules
in `src/renderers/` and `src/styles/`. `npm run check` fails if any generated file is stale.
`npm test` parses the generated prompt examples, renders every component with empty props,
exercises the mounted interactions through jsdom and runs the `ctx.openui` contract mock
tests. `npm run test:contract` runs only the contract tests. `npm run test:note` parses and renders
`examples/component-showcase.md` and fails when a component is missing from it.

`npm run test:coverage` (also part of `npm test`) derives per-component fixtures from the
showcase note: every component is rendered from real props, every free-text prop is checked
for escaping and for reaching the output, interactive markup is checked for accessible names,
and rendering is compared across two passes. The showcase is therefore the fixture source of
truth: a new component needs a block there before the coverage test accepts it.

`npm run fixtures` regenerates `workbench/fixtures.json`, one example program per component
generated from `pack.json`; `npm run fixtures:check` fails when it is stale, and `npm test`
includes that check. The testbench uses the same file for both the React and pack panes.

`examples/component-showcase.md` is the canonical showcase note. Copy it into the vault to
inspect every component in Obsidian.

## Testbench

`npm run testbench` builds and serves a local page at <http://localhost:4173>. Pick any
component and the page renders its generated fixture twice: the real `@openuidev/react-ui`
component on the left, the pack on the right. The event panes show what each side did; the
runtime toggle renders the pack without `ctx.openui` so you can see the inert markers. The
sidebar shows a structural status per component, **Scan all** compares the whole vocabulary,
and the differences panel lists text, controls, counts and images that differ. Image fixtures
also expose a landscape/portrait/mixed orientation toggle, and components with child items
show **More items**, which repeats those items up to 3x so overflow controls can be exercised.
It is dev tooling and is not part of the pack.

The **Showcase** tab renders curated multi-component scenes for real
audiences and Obsidian workflows: maintenance, incident response, request intake, deal room,
growth analytics, task manager, knowledge runbook and media library. They use the same
React/pack panes and the panes expand to the full scene height. Each pane has a fullscreen
button for clean inspection or screenshots. Each scene lives in
`workbench/dashboards/`; run `node scripts/check-dashboards.mjs`,
`node scripts/check-component-coverage.mjs` or `npm test` after editing one.

The workbench pack pane includes a preview-only `highlight` mock so `CodeBlock` tokens appear
locally. It is test tooling: the real highlighter and token CSS belong to the host, and the pack
stylesheet stays free of `.token` colours.

## Native renderer coverage

All 82 components from `@openuidev/react-ui` have native renderers. `pack.json` is the
authoritative list, and [`examples/component-showcase.md`](examples/component-showcase.md)
exercises every one of them in context.

Each group owns one `src/renderers/<group>.js` and one `src/styles/<group>.css`; the build
concatenates them and scans registrations to update the manifest. `PORTING.md` lists which
group owns which component.

Notes:

- Text is escaped; `MarkDownRenderer` uses `ctx.openui.markdown` when the host provides it and
  falls back to escaped paragraphs.
- Icons use `ctx.openui.icon` when available; otherwise they render a glyph for common names and
  a neutral dot placeholder.
- `CodeBlock` uses `ctx.openui.highlight` when the host provides it and otherwise escapes the
  source. Janus owns the highlighter and token colours; the pack ships neither.
- `LineChart` and `AreaChart` treat `natural` as `linear` until a spline is worth the code.
- Negative bar values are clamped to zero.
- Interactive components keep local UI live (tabs, accordion, carousel, modal, slider display,
  chips selection, editable cell typing). Actions, field values, defaults, validation and
  submit call `ctx.openui`; the Janus local runtime provides them now, and an older plugin
  without the runtime leaves those interactions inert and marked `data-openui-runtime="missing"`.
  The pack does not own state, actions, queries, streaming or validation, and it no longer emits
  DOM events.

## Updating upstream

1. Bump `@openuidev/react-ui` in `package.json` to the new pinned version.
2. Run `npm install` and `npm run build`.
3. Review the manifest diff for renamed components or changed props.
4. Add a renderer in the matching `src/renderers/` group for any new component; the build
   marks every registered component automatically.
5. Run `npm test` and update the renderers if the vocabulary changed.
6. Commit the generated files and lockfile together.

CI fails when the committed `pack.json`, `render.js` or `style.css` do not match the
sources, then builds the pack and uploads `openui-official.zip` as a workflow artifact.

## Release

Bump `version` in `package.json`, run `npm run build`, commit the manifest, then push a
matching `v*` tag. The release workflow refuses a tag that does not match the package
version, verifies the pack, runs the tests, builds the pack from source, and attaches
`openui-official.zip` plus the individual pack files to the GitHub release.

Janus should install a released pack only after the Obsidian policy on downloading plugin
data is confirmed. Manual install remains the fallback.

## Trust

Packs run with the same trust as Janus widgets. There is no sandbox. Only install packs you
wrote or reviewed.

## License

MIT. The generated manifest includes component names, signatures and descriptions from
`@openuidev/react-ui`, which is MIT licensed. The native renderers and stylesheet are part of
this repository.
