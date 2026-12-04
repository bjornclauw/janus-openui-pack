import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createHarness } from "./harness.mjs";
import { createOpenUiMock } from "../contract/mock.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(join(root, "pack.json"), "utf8"));
const renderSource = readFileSync(join(root, "render.js"), "utf8");

test("contract mock stores state and records state-field changes", () => {
  const openui = createOpenUiMock({ state: { visible: true } });
  const field = openui.getStateField("visible", false);
  assert.equal(field.value, true);
  assert.equal(field.isReactive, true);
  field.setValue(false);
  assert.equal(openui.getState("visible"), false);
  assert.deepEqual(openui.calls.at(-1), { method: "setState", args: ["visible", false] });
});

test("contract mock records actions", () => {
  const openui = createOpenUiMock();
  const action = { type: "custom", params: { id: 1 } };
  openui.run(action, { userMessage: "Go", formName: "form" });
  assert.equal(openui.actions.length, 1);
  assert.equal(openui.actions[0].action, action);
  assert.equal(openui.actions[0].options.userMessage, "Go");
  assert.deepEqual(openui.calls.at(-1), { method: "run", args: [action, { userMessage: "Go", formName: "form" }] });
});

test("contract mock scopes forms and stores field values", () => {
  const saved = [];
  const openui = createOpenUiMock({ onFieldSave: change => saved.push(change) });
  openui.beginForm("check");
  assert.equal(openui.getFormName(), "check");
  openui.setFieldValue("check", "Input", "name", "Ada", true);
  assert.equal(openui.getFieldValue("check", "name"), "Ada");
  assert.deepEqual(saved, [{ formName: "check", componentType: "Input", name: "name", value: "Ada" }]);
  openui.endForm();
  assert.equal(openui.getFormName(), undefined);
});

test("contract mock validates registered fields", () => {
  const openui = createOpenUiMock();
  openui.beginForm("check");
  let value = "";
  openui.formValidation.registerField("name", [{ type: "required" }], () => value);
  assert.equal(openui.formValidation.validateForm(), false);
  assert.equal(openui.formValidation.getFieldError("name"), "This field is required.");
  value = "Ada";
  assert.equal(openui.formValidation.validateForm(), true);
  assert.equal(openui.formValidation.getFieldError("name"), undefined);
});

test("contract mock hydrates defaults only when the field is empty", () => {
  const openui = createOpenUiMock();
  openui.setDefaultValue({
    formName: "check",
    componentType: "Input",
    name: "name",
    existingValue: undefined,
    defaultValue: "Ada"
  });
  assert.equal(openui.getFieldValue("check", "name"), "Ada");
  openui.setDefaultValue({
    formName: "check",
    componentType: "Input",
    name: "name",
    existingValue: "Ada",
    defaultValue: "Grace"
  });
  assert.equal(openui.getFieldValue("check", "name"), "Ada");
});

test("host markdown renders block and inline wikilinks", () => {
  const openui = createOpenUiMock({
    markdown: {
      render: text => `<p class="md-block">${text}</p>`,
      renderInline: text => `<a class="md-inline">${text}</a>`
    }
  });
  const harness = createHarness(manifest, renderSource, { openui });

  const block = harness.render('root = Stack([TextContent("[[Block]]")])');
  assert.match(block, /<div class="janus-openui-text"[^>]*><p class="md-block">\[\[Block\]\]<\/p><\/div>/);

  const inline = harness.render('root = Stack([BoldText("text", "[[Inline]]", null, "text", "md")])');
  assert.match(inline, /<a class="md-inline">\[\[Inline\]\]<\/a>/);

  const callout = harness.render('root = Stack([Callout("info", "Title", "[[Callout]]")])');
  assert.match(callout, /janus-openui-callout-description"><p class="md-block">\[\[Callout\]\]/);

  const steps = harness.render('root = Stack([Steps([StepsItem("Step", "[[Step]]")])])');
  assert.match(steps, /janus-openui-step-details"><p class="md-block">\[\[Step\]\]/);
});

test("host icon and asset bridges are used", () => {
  const openui = createOpenUiMock({
    icon: name => `<svg data-bridge-icon="${name}"></svg>`,
    resolveAsset: src => `app://${src}`
  });
  const harness = createHarness(manifest, renderSource, { openui });
  const markup = harness.render('root = Stack([Icon("star"), Image("Alt", "image.png")])');

  assert.match(markup, /<svg data-bridge-icon="star"><\/svg>/);
  assert.match(markup, /src="app:\/\/image\.png"/);
});

test("the harness passes ctx.openui to renderers", () => {
  const source = `
    janus.openui.register("Stack", (props, ctx) =>
      '<div>' + ctx.renderChildren(props.children) + '</div>');
    janus.openui.register("TextContent", (props, ctx) =>
      '<span data-contract="' + ctx.openui.version + '">' + ctx.escape(props.text) + '</span>');
  `;
  const openui = createOpenUiMock();
  const harness = createHarness(manifest, source, { openui });
  const markup = harness.render('root = Stack([TextContent("hello")])');
  assert.match(markup, /data-contract="1"/);
  assert.match(markup, /hello/);
});
