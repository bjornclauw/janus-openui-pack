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
- `ctx.janus` — the Janus widget API, available in `mount` only.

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
```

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
- Styles use only Obsidian variables.
