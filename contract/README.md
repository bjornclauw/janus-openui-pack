# OpenUI runtime contract v1

- `openui-runtime-v1.md` — the frozen pack-facing contract.
- `mock.mjs` — a test double that implements the contract for renderer tests.

Use the mock in jsdom/contract tests:

```js
import { createOpenUiMock } from "../contract/mock.mjs";

const openui = createOpenUiMock({ state: { visible: true } });
const field = openui.getStateField("visible", true);
field.setValue(false);
```

The mock records calls:

```js
assert.deepEqual(openui.calls.at(-1), {
  method: "setState",
  args: ["visible", false]
});
```

It also implements a small field store and form validation context, so a renderer can be
tested without the Janus plugin. It is a test double, not the runtime.

## Suggested adoption order

1. `Button`, `IconButton` and card-block actions — `run`, `isStreaming`, form validation.
2. `Callout` and `Modal` — `getStateField`.
3. `Form`, `FormControl` and the input controls — form scope, field values, defaults and
   validation.
4. `EditableTable` — field values and save action.
5. Optional host bridges — Markdown, icons, code highlighting and vault assets.
6. Pack-side fidelity — chart tooltips/axes/animations, table sorting/row actions and
   control keyboard/focus behaviour.

Each step should add a contract test using `mock.mjs` and keep the DOM-event fallback.

## Rules

- `ctx.openui` is optional. Feature-detect it and keep the DOM-event fallback.
- Do not add new methods to the contract inside the pack. Contract changes are a two-repo
  change with `obsidian-janus`; bump `version` when they happen.
- The real-pair integration test lives in `obsidian-janus` against a pinned pack artifact.
  This repository tests against the mock and does not import the plugin.
