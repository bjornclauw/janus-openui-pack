# janus-openui-pack

The official OpenUI component pack for the
[Janus](https://github.com/bjornclauw/obsidian-janus) Obsidian plugin.

Janus renders OpenUI Lang natively. This repository owns the official vocabulary and its
native renderers. The Janus plugin repository owns the pack format and loader; see its
[OpenUI integration guide](https://github.com/bjornclauw/obsidian-janus/blob/main/docs/openui-integration-guide.md).

- No React at runtime.
- Exact official component names and props.
- The manifest is generated from a pinned `@openuidev/react-ui` version.
- All 82 official components have native renderers.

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
npm run check
```

`npm run build` regenerates `pack.json`, `render.js` and `style.css` from the source modules
in `src/renderers/` and `src/styles/`. `npm run check` fails if any generated file is stale.
`npm test` parses the generated prompt examples, renders every component with empty props,
and exercises the mounted interactions through jsdom. `npm run test:note` parses and renders
`examples/component-showcase.md` and fails when a component is missing from it.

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
  `janus-openui-action`, `janus-openui-change` and `janus-openui-submit` DOM events; Janus
  does not run OpenUI actions, state, queries or mutations yet.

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
