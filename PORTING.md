# Porting the official OpenUI components

Goal: every component in `pack.json` has a native Janus renderer. No React ships.

## Repository map

- `src/renderers/shared.js` — shared helpers only. Do not edit.
- `src/renderers/<group>.js` — one IIFE per group; register components here.
- `src/styles/<group>.css` — styles for that group.
- `scripts/build-pack.mjs` — concatenates the sources into `render.js` and `style.css`,
  scans registrations and regenerates `pack.json`. Do not edit.
- `render.js`, `style.css`, `pack.json` — generated. Do not edit.
- `test/` — integration tests. Do not edit.
- `scripts/preview.mjs` — render a program against the source modules.

## Renderer contract

```js
janus.openui.register("TextContent", (props, ctx) => {
  return `<p class="janus-openui-text">${ctx.escape(props.text)}</p>`;
});

janus.openui.register("Tabs", {
  render(props, ctx) { /* return markup */ },
  mount(container, props, ctx) { /* attach listeners; return cleanup */ }
});
```

`props` are the validated OpenUI props. `ctx` provides:

- `ctx.escape(value)` — HTML-escape text and attribute values.
- `ctx.formatNumber(value)` — compact number formatting.
- `ctx.renderChildren(value)` — render one child, an array of children, or a primitive.
- `ctx.config` — the block config object.
- `ctx.janus` — the Janus widget API, available in `mount` only. Do not use it for ordinary
  component behaviour; host access belongs to the runtime.
- `ctx.openui` — frozen v1 runtime contract in
  [`contract/openui-runtime-v1.md`](contract/openui-runtime-v1.md): `run(action)`, state
  fields, form fields, validation, streaming/loading flags and optional host bridges. The
  plugin runtime is not implemented yet; feature-detect and keep the DOM-event fallback.

`mount` runs after the markup is inserted. Query descendants from `container`, attach
listeners, and return a cleanup function. Never query the whole document.

## Rules

- No React, imports, npm packages, network calls or filesystem access at render time.
- Escape every text and attribute value with `ctx.escape`. Never inject raw props.
- Use classes prefixed `janus-openui-` and `data-*` attributes for state.
- Use Obsidian CSS variables (`var(--text-normal)`, `var(--background-secondary)`, …).
  No hardcoded hex, `rgb()` or `hsl()` colours.
- Keep markup compact and readable at note width. Prefer semantic elements.
- Do not edit another group's files. Do not run `npm run build` while other groups are
  being ported; it regenerates shared generated files.
- Text components escape their input. Markdown rendering is a later Janus bridge, so
  `MarkDownRenderer` may render escaped paragraphs for now.
- Interactive components get local UI behaviour only. There is no OpenUI action, state or
  Query/Mutation runtime yet.

## Runtime boundary

The OpenUI runtime — state and bindings, actions, queries/mutations, streaming and form
validation — lives in the **Janus plugin**, not in this repository. This pack only renders and
handles local UI.

The pack-facing contract v1 is frozen in `contract/openui-runtime-v1.md`. Use
`contract/mock.mjs` in tests; it implements the same interface without the plugin.

Do not add React hooks, a state store, query transport or assistant integration here. The
React pack consumes those capabilities through `@openuidev/react-lang` hooks; we mirror the
capabilities in the native `ctx.openui` contract, not the hook code.

The current DOM events are the temporary bridge. When the runtime lands, renderers call
`ctx.openui.run(action)`, `ctx.openui.getFieldValue(...)` and similar methods instead of
inventing their own state.

### Extending the contract

Do not invent a `ctx.openui` method in this repository. A new capability is a coordinated
two-repo change:

1. Define it in `obsidian-janus` (guide or decision): name, arguments, return value,
   synchronous/asynchronous behaviour, lifecycle, error handling and trust policy.
2. Implement it in the plugin runtime and expose it on `ctx.openui`.
3. Update this file and the renderers that consume it; add a jsdom test.
4. Add a plugin integration test or a showcase block that exercises the new path.

Local interaction that does not need shared state stays in `mount` and needs no contract
change: opening tabs, toggling accordions, closing modals, scrolling a carousel and similar.
If a component needs shared state, actions, field values, validation, loading or streaming
state, it needs the contract and the plugin runtime.

## Interactive boundary

- Buttons and form controls may update local DOM state and dispatch DOM events:
  - `janus-openui-action` with `{ component, props }` for buttons.
  - `janus-openui-change` with `{ component, value, props }` for inputs.
  - `janus-openui-submit` with `{ form, values }` for forms.
- Tabs, accordion, modal, carousel and editable tables may use local listeners and cleanup.
- Do not invent persistence, network calls or Janus API calls beyond `ctx.janus` existence.
- A button click must not reload the note or navigate away.

## Checking work

```sh
node --check src/renderers/<group>.js
node scripts/preview.mjs --group <group>.js --file sample.txt
npm run test:coverage
```

The coverage tests derive one fixture per component from `examples/component-showcase.md`.
Every component must appear there with realistic props; a new component without a showcase
block fails `npm run test:coverage`.

Add `--group` for every group the sample needs, for example
`--group forms.js --group buttons.js`. The preview loads `shared.js` plus the named groups.
It parses the program against the full manifest and prints the rendered markup. On Windows,
put the program in a file and pass `--file` to avoid shell quote stripping.

## Reference

- Exact props and signatures: `pack.json` under `components.<Name>`.
- Upstream component behaviour: `node_modules/@openuidev/react-ui/dist/genui-lib/<Name>/index.js`
  and the matching schema file.
- Existing groups: `layout.js`, `content.js`, `data.js`, `charts.js`, `cards.js`.

## Group ownership

| File | Components |
| --- | --- |
| `layout.js` | Stack, Card, CardHeader, Separator, Tabs, TabItem, Accordion, AccordionItem, Steps, StepsItem, Carousel, Modal |
| `content.js` | TextContent, MarkDownRenderer, Callout, TextCallout, Image, ImageBlock, ImageGallery, CodeBlock, InlineHeader |
| `data.js` | Table, Col, Tag, Icon, TagBlock, EntityList, ListBlock, ListItem, EditableTable |
| `charts.js` | BarChart, LineChart, AreaChart, RadarChart, HorizontalBarChart, Series, PieChart, RadialChart, SingleStackedBarChart, Slice, ScatterChart, ScatterSeries, Point |
| `forms.js` | Form, FormControl, Label, Input, TextArea, Select, SelectItem, DatePicker, Slider, CheckBoxGroup, CheckBoxItem, RadioGroup, RadioItem, SwitchGroup, SwitchItem, Chips, ChipItem, OptionCards, OptionCard |
| `buttons.js` | Button, Buttons, IconButton |
| `cards.js` | Text, BoldText, IconText, ImageText, ImageTextLarge, MetricIndicatorInline, MetricIndicatorWithStrikethrough, SnippetCardItem, SnippetCardBlock, OverviewCardItem, OverviewCardBlock, ContextCardItem, ContextCardBlock, CompositeCardItem, CompositeCardBlock, VisualCardItem, VisualCardBlock |

## Done checklist

- Every component in the group is registered exactly once.
- Renderers escape all text and attributes.
- `node --check` passes.
- A preview sample renders for each new component.
- Every component appears in `examples/component-showcase.md` with realistic props.
- `npm run test:coverage` passes.
- Styles use only Obsidian variables.
