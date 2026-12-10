# janus-openui-pack

The official OpenUI component pack for [Janus](https://github.com/bjornclauw/obsidian-janus), the Obsidian plugin that renders widgets from `janus` code blocks.

It holds the renderers for all 82 components of `openuiLibrary` from `@openuidev/react-ui`: plain JavaScript and CSS, no React, no runtime dependencies. Janus owns everything else (parser, validation, state, actions, queries, forms). The renderers only draw and handle local UI.

## Use it

1. In Obsidian open **Settings → Janus → OpenUI components** and choose **Open folder**.
2. Copy `pack.json`, `render.js` and `style.css` from this repository (or from a [release](https://github.com/bjornclauw/janus-openui-pack/releases)) into `<vault>/Janus/openui/packs/openui-official/`.
3. Choose **Reload** in the same settings section.

Component names are unique across packs, so the `janus-test` pack and this one cannot be installed together.

Then write a program in a `janus` block:

````markdown
```janus
$count = 3
root = Stack([
  CardHeader("Clicks"),
  MetricIndicatorInline("" + $count, "so far"),
  Button("Add one", @Set($count, $count + 1))
])
```
````

The [OpenUI integration guide](https://github.com/bjornclauw/obsidian-janus/blob/main/docs/openui-integration-guide.md) in the Janus repository covers variables, config, queries and saving a program as a widget.

## Develop

```sh
npm ci
npm run build
npm test
```

| Command | What it does |
| --- | --- |
| `npm run build` | Writes `pack.json`, `render.js` and `style.css` from `src/`. Never edit those three by hand. |
| `npm run check` | Fails when the generated files are stale. |
| `npm test` | Parses and renders every component, exercises interactions in jsdom, runs the contract tests. |
| `npm run test:note` | Parses and renders `examples/component-showcase.md`; fails when a component is missing from it. |
| `npm run fixtures` | Regenerates `workbench/fixtures.json` after a vocabulary change. |
| `npm run check:release` | Checks that versions, changelog and tag agree. |
| `npm run preview` | Prints the markup of a program from a mock runtime. Variables and queries stay unresolved. |
| `npm run screenshot` | Renders a program to a PNG with the real Janus runtime. Needs `JANUS_REPO`, an `obsidian-janus` checkout with `npm ci`. |
| `npm run testbench` | Local page that shows the React component and the pack side by side. Dev tooling, not part of the pack. |

Use `preview` for quick markup checks and `screenshot` to see what a note shows:

```sh
JANUS_REPO=../obsidian-janus npm run screenshot -- examples/preview.openui out.png
```

Start with [`PORTING.md`](PORTING.md) (source layout, renderer contract, done checklist) and [`AGENTS.md`](AGENTS.md). The runtime API a renderer may call is frozen in [`contract/openui-runtime-v1.md`](contract/openui-runtime-v1.md); `contract/mock.mjs` is the test double.

Before reporting a change run `npm test`, `npm run test:note` and `npm run check`.

## Renderer notes

- Text and attributes are escaped. `MarkDownRenderer` and `CodeBlock` use `ctx.openui.markdown` and `ctx.openui.highlight` when Janus provides them, and fall back to escaped text.
- Icons use `ctx.openui.icon` when available, else a glyph or a neutral dot.
- Tabs, accordion, modal, carousel, slider display, chips and editable cells work locally. Actions, field values, defaults, validation and submit go through `ctx.openui`; without it they are inert and marked `data-openui-runtime="missing"`.
- `LineChart` and `AreaChart` draw `natural` as `linear`. Negative bar values are clamped to zero.

## Update upstream

1. Raise `@openuidev/react-ui` in `package.json`.
2. `npm install`, then `npm run build`.
3. Read the manifest diff for renamed components or changed props.
4. Add a renderer for each new component in the matching `src/renderers/` group.
5. `npm run fixtures`, `npm test`, then commit the generated files with the lockfile.

## Release

1. Raise `version` in `package.json` and add a `## x.y.z` section to `CHANGELOG.md`.
2. `npm run build` and commit.
3. Push the tag `vx.y.z`.

The release workflow runs the checks, packages `openui-official.zip` and attaches it with the three pack files.

## Trust and license

Packs run with the same trust as Janus widgets. There is no sandbox, so install only packs you wrote or reviewed.

MIT. The generated manifest includes component names, signatures and descriptions from `@openuidev/react-ui` (MIT).
