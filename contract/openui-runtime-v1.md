# OpenUI runtime contract v1

Status: **frozen for pack consumption**, 2026-12-04. The plugin runtime implements the local
mode below; this document and `contract/mock.mjs` remain the pack's local reference.

The full host checklist lives in the Janus repository at `docs/openui-runtime-contract.md`.
This file is the pack-facing subset: what a renderer may call.

## Rules

- `ctx.openui` is optional. Without it, contract interactions are inert and the component
  root carries `data-openui-runtime="missing"`. There is no DOM-event fallback.
- Do not implement state, actions, queries, streaming or validation in the pack.
- Do not import the Janus plugin or Obsidian from this repository.
- Use `contract/mock.mjs` in tests.
- `ctx.openui.version` is `1`. Bump it with a contract change; packs feature-detect.

## Current Janus mode: local interaction

Until the plugin's host integrations land, the contract runs in local mode:

- `isStreaming` and `isQueryLoading` are `false`.
- `run` supports local steps: `@Set`, `@Reset`, `@OpenUrl` and `Action([...])` of those.
- `@ToAssistant`, `@Run`, Query and Mutation are unsupported and must be reported clearly;
  do not advertise them in the prompt.
- State and form values are in-memory for the block; there is no persistence across reloads.
- Form fields, defaults and validation are local to the block.

This is a capability subset of the official OpenUI standard, not a Janus-specific dialect.
The full component names and props remain official.

### Host behavior in the current local runtime

- `run` executes `@Set`, `@Reset`, `@OpenUrl` and local `Action([...])`; `@ToAssistant`,
  `@Run`, queries, mutations and custom actions report unsupported.
- `run` validates the named form before actions that leave the block. Pack-side primary-button
  validation still applies and is the reliable check for local actions.
- A field write (`setFieldValue`) updates the store without forcing a re-render. Validation
  error changes re-render the block; controls should keep their own DOM value current and let
  errors drive the re-render.
- `beginForm`/`endForm` is captured for each child mount; the form component's own mount runs
  outside that scope.
- `getStateField` resolves both `$name` and `name` against declared state.
- Janus provides the optional `highlight` bridge through Obsidian's Prism. Keep the
  escaped-code fallback for hosts that do not. The other optional bridges (`markdown`, `icon`
  and `resolveAsset`) are still not provided by the plugin; keep their local fallbacks.
- A state or validation re-render replaces the block body and resets pack-local DOM state
  (open tab, modal, local selection). Focus, text selection and scroll position are restored.
  Put any state that must survive a re-render in `ctx.openui`.

Not in this milestone, and not pack work:

- model/agent connection and `@ToAssistant`;
- streaming/partial rendering;
- Query/Mutation and a tool provider;
- persistent state across reloads;
- a full external action policy beyond the `@OpenUrl` guard.

Those are Janus host integrations. Do not implement them in this repository.

## Interface

```ts
interface OpenUiRuntimeContext {
  version: 1;

  isStreaming: boolean;
  isQueryLoading: boolean;

  getState(name: string): unknown;
  setState(name: string, value: unknown): void;
  resetState(...names: string[]): void;
  getStateField<T>(name: string, value?: T): StateField<T>;

  run(
    action?: ActionExpression,
    options?: { userMessage?: string; formName?: string }
  ): void | Promise<void>;

  getFormName(): string | undefined;
  beginForm(name: string): void;
  endForm(): void;
  getFieldValue(formName: string | undefined, name: string): unknown;
  setFieldValue(
    formName: string | undefined,
    componentType: string | undefined,
    name: string,
    value: unknown,
    shouldTriggerSaveCallback?: boolean
  ): void;
  setDefaultValue(args: {
    formName?: string;
    componentType?: string;
    name: string;
    existingValue: unknown;
    defaultValue: unknown;
    shouldTriggerSaveCallback?: boolean;
  }): void;
  formValidation: FormValidationContextValue | null;

  markdown?: { render(text: string): string; renderInline?(text: string): string };
  icon?: (name: string, category?: string) => string;
  highlight?: (code: string, language: string) => string;
  resolveAsset?: (src: string) => string;
}

interface StateField<T = unknown> {
  name: string;
  value: T;
  setValue: (newValue: T) => void;
  isReactive: boolean;
}

interface FormValidationContextValue {
  errors: Record<string, string | undefined>;
  getFieldError(name: string): string | undefined;
  validateField(name: string, value: unknown, rules: ParsedRule[]): boolean;
  registerField(name: string, rules: ParsedRule[], getValue: () => unknown): void;
  unregisterField(name: string): void;
  validateForm(): boolean;
  clearFieldError(name: string): void;
}
```

## Semantics

- **`isStreaming`** — disable buttons and form controls; defer default hydration.
- **`isQueryLoading`** — show loading state; keep the previous result visible.
- **`getStateField`** — resolve a `$variable` binding and return a setter. `props` already
  contain the evaluated value; use this for components that can change it.
- **`run`** — execute an action plan. The host validates forms for primary buttons before
  actions that can send to the assistant, run a mutation or run a custom action. Pack buttons
  may also call `formValidation.validateForm()` themselves, matching the React pack.
- **`beginForm` / `endForm`** — synchronous scope around rendering a form's children. While
  inside, `getFormName()` and `formValidation` refer to that form. Always pair them with
  `try/finally`. Janus records the active form with each child mount and re-enters the scope
  while that child mounts; the form component's own mount runs outside its render scope, so use
  its `name` prop (or call `beginForm` there). Capture the form name in event handlers that run
  later.
- **`getFieldValue` / `setFieldValue`** — form field store. The `componentType` is the
  component name (for example `"Chips"`). `shouldTriggerSaveCallback` defaults to `false`;
  set it when a user edit should be persisted.
- **`setDefaultValue`** — hydrate a default after streaming stops, only when no value exists.
- **`formValidation`** — request validation and display errors. It is `null` outside a form.
- **Host bridges** — optional; feature-detect and keep a local fallback.
  - `markdown.render` for block Markdown; `markdown.renderInline` for inline Markdown
    (optional, feature-detect it).
  - `icon` for Lucide/Obsidian icons.
  - `highlight` for code highlighting.
  - `resolveAsset` for vault image paths.

## Compatibility

Packs call v1 only. The DOM-event bridge was removed on 2026-12-04 by the Janus decision
`docs/decisions/2026-12-04-openui-no-dom-fallback.md`. An older plugin gets inert controls,
not events. This was an in-place v1 amendment and did not bump `version`, because no host had
shipped the fallback.

```js
const openui = ctx.openui;
if (!openui) {
  // Rendering already marked the component root with data-openui-runtime="missing".
  return;
}
openui.run(action, { userMessage: props.label });
```

A component without `ctx.openui` must still render normally and keep local interaction
(tabs, accordion, carousel, modal, slider display, chips selection, editable cell typing).
Only contract interactions go quiet. Do not reintroduce `janus-openui-action`,
`janus-openui-change` or `janus-openui-submit`.

## Component mapping

| Components | Contract |
| --- | --- |
| `Button`, `IconButton`, card-block actions | `run`, `isStreaming`, `formValidation` |
| `Callout` | `getStateField("visible", props.visible)`; auto-dismiss with `setValue(false)` |
| `Modal` | `getStateField("open", props.open)`; close with `setValue(false)` |
| `Form`, `FormControl` | `beginForm`/`endForm`, `getFormName`, `formValidation` |
| `Input`, `TextArea`, `Select`, `DatePicker`, `Slider` | `getStateField`, `formValidation`, `isStreaming` |
| `CheckBoxGroup`, `RadioGroup`, `SwitchGroup`, `Chips`, `OptionCards` | field values, `setDefaultValue`, `formValidation`, `isStreaming` |
| `EditableTable` | field values, `run("Save Changes", tableName)`, `isStreaming` |
| Charts, tables, data cards | `isQueryLoading` |
| `MarkDownRenderer`, `TextContent`, callouts | `markdown.render` |
| `Icon`, `IconButton`, `IconText` | `icon` |
| `CodeBlock` | `highlight` |
| `Image`, `ImageBlock`, `ImageGallery`, card images | `resolveAsset` |

Local-only behaviour (tabs, accordion, carousel, chips selection, modal close, slider display,
editable-table cell changes) stays in `mount` and needs no contract method.

## Adoption order

1. `Button`, `IconButton` and card-block actions — `run`, `isStreaming`, form validation.
2. `Callout` and `Modal` — `getStateField`.
3. `Form`, `FormControl` and the input controls — form scope, field values, defaults and
   validation.
4. `EditableTable` — field values and save action.
5. Optional host bridges — Markdown, icons, code highlighting and vault assets.
6. Pack-side fidelity — chart tooltips/axes/animations, table sorting/row actions and
   control keyboard/focus behaviour.

Buttons, forms, field values and defaults are wired. Callout/Modal state fields, per-keystroke
input state, the editable-table save action and the host bridges are still open.

## Testing

Use `contract/mock.mjs`:

```js
import { createOpenUiMock } from "../contract/mock.mjs";

const openui = createOpenUiMock({ state: { visible: true } });
const field = openui.getStateField("visible", true);
field.setValue(false);
assert.equal(openui.getState("visible"), false);
assert.deepEqual(openui.calls.at(-1), { method: "setState", args: ["visible", false] });
```

The mock records calls, implements a simple state/field store and validation context, and
can simulate streaming and query loading. It is a test double, not the Janus runtime.
