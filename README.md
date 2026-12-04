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

## Guardrails

- Edit `src/renderers/<group>.js` and `src/styles/<group>.css`. Never edit `pack.json`,
  `render.js` or `style.css` by hand; run `npm run build` instead.
- Do not edit `src/renderers/shared.js` for group-specific helpers or another group's files.
  Keep helpers in your own group file.
- Do not add `import` or `require` to renderer sources. The build concatenates them into one
  classic script.
- Keep the pack id `openui-official` and the root `Stack`. Do not add a second pack or a
  second root.
- Use exact upstream component names and props. Do not rename props or add Janus-specific
  components.
- Escape every text and attribute value with `ctx.escape`; never inject raw HTML.
- Use Obsidian CSS variables only; no hardcoded colours.
- Keep interactivity local to `mount`. Do not add a state store, action executor, query
  transport, streaming or validation service to this repository.
- The current DOM events are the temporary bridge until the plugin runtime lands.
- Read `PORTING.md` before adding or changing a renderer.
- Run `npm test`, `npm run test:note` and `npm run check` before reporting a change.

## Working independently

A renderer task usually does **not** need the Janus plugin source or the Obsidian API. Use:

- `pack.json` for exact props and signatures;
- `PORTING.md` for the renderer contract and source layout;
- `contract/openui-runtime-v1.md` for the frozen `ctx.openui` contract;
- `contract/mock.mjs` for contract tests;
- the upstream `@openuidev/react-ui` source in `node_modules` for behaviour;
- `npm run preview`, `npm test`, `npm run test:note` and `npm run check` for local checks.

You only need the `obsidian-janus` repository when changing the pack contract, the manifest
format, the prompt integration or runtime behaviour. If a task needs `ctx.janus`, vault
access, the assistant, persistent state, actions, queries, streaming or validation, stop:
that is a runtime change and belongs in `obsidian-janus`.

Contract extensions are a two-repo change. Do not invent a `ctx.openui` method in this
repository; define the contract and implement the runtime in `obsidian-janus` first, then
update the pack renderers and tests.

Real-pair integration (the actual loader, runtime and pack) is tested in `obsidian-janus`
against a pinned pack artifact. This repository stays self-contained: it tests renderers
against a contract mock and does not import the plugin or Obsidian.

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

`examples/component-showcase.md` is the canonical showcase note. Copy it into the vault to
inspect every component in Obsidian.

## Native renderer coverage

All 82 components from `@openuidev/react-ui` have native renderers:

- Layout: `Stack`, `Card`, `CardHeader`, `Separator`, `Tabs`, `Accordion`, `Steps`, `Carousel`, `Modal`.
- Content: `TextContent`, `MarkDownRenderer`, `Callout`, `TextCallout`, `Image`, `ImageBlock`, `ImageGallery`, `CodeBlock`, `InlineHeader`.
- Data: `Table`, `Col`, `Tag`, `Icon`, `TagBlock`, `EntityList`, `ListBlock`, `ListItem`, `EditableTable`.
- Charts: `BarChart`, `LineChart`, `AreaChart`, `RadarChart`, `HorizontalBarChart`, `PieChart`, `RadialChart`, `SingleStackedBarChart`, `ScatterChart`, plus the `Series`, `Slice`, `ScatterSeries` and `Point` data containers.
- Forms: `Form`, `FormControl`, `Label`, `Input`, `TextArea`, `Select`, `DatePicker`, `Slider`, `CheckBoxGroup`, `RadioGroup`, `SwitchGroup`, `Chips`, `OptionCards` and their item components.
- Buttons: `Button`, `Buttons`, `IconButton`.
- Cards: `Text`, `BoldText`, `IconText`, `ImageText`, `ImageTextLarge`, `MetricIndicatorInline`, `MetricIndicatorWithStrikethrough`, and the Snippet, Overview, Context, Composite and Visual card blocks.

See `PORTING.md` for the renderer contract and source layout. Each group owns one
`src/renderers/<group>.js` and one `src/styles/<group>.css`; the build concatenates them and
scans registrations to update the manifest.

Notes:

- Text is escaped; `MarkDownRenderer` renders escaped paragraphs until the Janus Markdown
  bridge exists.
- Icons render a glyph for common names and a neutral dot placeholder otherwise.
- `LineChart` and `AreaChart` treat `natural` as `linear` until a spline is worth the code.
- Negative bar values are clamped to zero.
- Interactive components implement local UI only. Buttons and controls emit
  `janus-openui-action`, `janus-openui-change` and `janus-openui-submit` DOM events; the
  Janus plugin runtime will consume them when it lands. The pack does not own state, actions,
  queries, streaming or validation.

## Updating upstream

1. Bump `@openuidev/react-ui` in `package.json` to the new pinned version.
2. Run `npm install` and `npm run build`.
3. Review the manifest diff for renamed components or changed props.
4. Add a renderer in the matching `src/renderers/` group for any new component; the build
   marks every registered component automatically.
5. Run `npm test` and update the renderers if the vocabulary changed.
6. Commit the generated files and lockfile together.

CI runs the same build and test steps and fails when `pack.json` is stale.

## Release

Bump `version` in `package.json`, run `npm run build`, commit the manifest, then push a
matching `v*` tag. The release workflow verifies the pack, runs the tests, and attaches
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
