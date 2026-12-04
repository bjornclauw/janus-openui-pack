import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import { createHarness, escapeHtml, formatNumber } from "./harness.mjs";
import { createOpenUiMock } from "../contract/mock.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(join(root, "pack.json"), "utf8"));
const renderSource = readFileSync(join(root, "render.js"), "utf8");
const harness = createHarness(manifest, renderSource);

function mountProgram(source, options = {}) {
  const { openui, prepare } = options;
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://example.test/" });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.HTMLElement = dom.window.HTMLElement;

  const mounts = [];
  let nextId = 1;

  const context = () => ({
    escape: escapeHtml,
    formatNumber,
    renderChildren: render,
    config: {},
    ...(openui ? { openui } : {})
  });

  const render = value => {
    if (value === null || value === undefined || typeof value === "boolean") return "";
    if (Array.isArray(value)) return value.map(render).join("");
    if (typeof value !== "object") return escapeHtml(value);

    const typeName = value.typeName ?? (value.type !== "element" ? value.type : undefined);
    const props = value.props ?? {};
    const registration = harness.registrations.get(typeName);
    const renderer = typeof registration === "function" ? { render: registration } : registration;
    if (!renderer) {
      return `<div class="janus-openui-missing" data-component="${escapeHtml(typeName)}"></div>`;
    }
    if (renderer.mount) {
      const id = `mount-${nextId++}`;
      const inner = renderer.render ? renderer.render(props, context()) : "";
      mounts.push({ id, typeName, props, renderer });
      return `<div class="janus-openui-mount" data-test-mount="${id}">${inner}</div>`;
    }
    return renderer.render ? renderer.render(props, context()) : "";
  };

  const markup = render(harness.parse(source));
  document.body.innerHTML = `<div id="root">${markup}</div>`;
  if (prepare) prepare(document, dom);
  const cleanups = [];
  for (const task of mounts) {
    const container = document.querySelector(`[data-test-mount="${task.id}"]`);
    assert.ok(container, `missing mount container for ${task.typeName}`);
    const cleanup = task.renderer.mount(container, task.props, {
      ...context(),
      janus: {}
    });
    if (typeof cleanup === "function") cleanups.push(cleanup);
  }
  return { dom, document, root: document.getElementById("root"), cleanups };
}

function listen(document, name) {
  const events = [];
  document.addEventListener(name, event => events.push(event.detail));
  return events;
}

function calls(openui, method) {
  return openui.calls.filter(call => call.method === method);
}

test("Button without a runtime is inert and marked", () => {
  const { document } = mountProgram('root = Stack([Button("Save")])');
  const button = document.querySelector(".janus-openui-button");
  assert.equal(button.getAttribute("data-openui-runtime"), "missing");
  const events = listen(document, "janus-openui-action");
  assert.doesNotThrow(() => button.click());
  assert.equal(events.length, 0);
});

test("Button runs its action through ctx.openui and cleanup removes the listener", () => {
  const openui = createOpenUiMock();
  const { document, cleanups } = mountProgram('root = Stack([Button("Save")])', { openui });
  const button = document.querySelector(".janus-openui-button");
  assert.equal(button.hasAttribute("data-openui-runtime"), false);

  button.click();
  assert.deepEqual(calls(openui, "run").map(call => call.args), [
    [undefined, { userMessage: "Save", formName: undefined }]
  ]);
  assert.equal(openui.actions.length, 1);

  cleanups.forEach(cleanup => cleanup());
  button.click();
  assert.equal(openui.actions.length, 1);
});

test("a primary form button validates before running", () => {
  const openui = createOpenUiMock();
  openui.formValidation.registerField("name", [{ type: "required" }], () => "");

  const { document } = mountProgram(`root = Stack([
    Form("check", Buttons([Button("Save")]), [
      FormControl("Name", Input("name", "Your name", "text"))
    ])
  ])`, { openui });

  document.querySelector(".janus-openui-button").click();
  assert.deepEqual(calls(openui, "validateForm").map(call => call.args), [[false]]);
  assert.equal(openui.actions.length, 0);
});

test("Form without a runtime prevents submit and stays inert", () => {
  const { dom, document } = mountProgram(`root = Stack([
    Form("check", Buttons([Button("Save")]), [
      FormControl("Check", Input("check", "Lubrication", "text"))
    ])
  ])`);

  const form = document.querySelector("form.janus-openui-form");
  assert.equal(form.getAttribute("data-openui-runtime"), "missing");
  const events = listen(document, "janus-openui-submit");
  const canceled = !form.dispatchEvent(new dom.window.Event("submit", { bubbles: true, cancelable: true }));

  assert.equal(canceled, true, "submit must always be cancelled");
  assert.equal(events.length, 0);
});

test("Form submits named values through ctx.openui", () => {
  const openui = createOpenUiMock();
  const { dom, document } = mountProgram(`root = Stack([
    Form("check", Buttons([Button("Save")]), [
      FormControl("Check", Input("check", "Lubrication", "text", { required: true })),
      FormControl("Notes", TextArea("notes", "Optional notes", 2))
    ])
  ])`, { openui });

  document.querySelector('input[name="check"]').value = "Alignment";
  document.querySelector('textarea[name="notes"]').value = "Check the bearing";
  document.querySelector("form.janus-openui-form").dispatchEvent(
    new dom.window.Event("submit", { bubbles: true, cancelable: true })
  );

  assert.deepEqual(calls(openui, "setFieldValue").map(call => call.args), [
    ["check", "Input", "check", "Alignment", true],
    ["check", "TextArea", "notes", "Check the bearing", true]
  ]);
  assert.deepEqual(calls(openui, "validateForm").map(call => call.args), [[true]]);
});

test("Chips without a runtime toggles locally and is marked", () => {
  const { document } = mountProgram(`root = Stack([
    Chips("tools", "multiple", [ChipItem("a", "A"), ChipItem("b", "B")])
  ])`);

  const chips = document.querySelector(".janus-openui-chips");
  assert.equal(chips.getAttribute("data-openui-runtime"), "missing");
  const events = listen(document, "janus-openui-change");
  const chip = chips.querySelectorAll(".janus-openui-chip")[0];

  chip.click();
  assert.equal(chip.getAttribute("aria-pressed"), "true");
  assert.equal(events.length, 0);
});

test("Chips reports its selection through ctx.openui", () => {
  const openui = createOpenUiMock();
  const { document } = mountProgram(`root = Stack([
    Form("check", Buttons([Button("Save")]), [
      FormControl("Tools", Chips("tools", "multiple", [ChipItem("a", "A"), ChipItem("b", "B")]))
    ])
  ])`, { openui });

  const chipElements = document.querySelectorAll(".janus-openui-chip");
  chipElements[0].click();
  chipElements[1].click();

  assert.deepEqual(calls(openui, "setFieldValue").map(call => call.args), [
    ["check", "Chips", "tools", ["a"], true],
    ["check", "Chips", "tools", ["a", "b"], true]
  ]);
});

test("Slider mount updates its output and is marked without a runtime", () => {
  const { document } = mountProgram(`root = Stack([
    Slider("level", "continuous", 0, 10, 1, [5], "Level")
  ])`);

  assert.equal(document.querySelector(".janus-openui-slider").getAttribute("data-openui-runtime"), "missing");
  const input = document.querySelector('input[type="range"]');
  const output = document.querySelector("output");
  input.value = "7";
  input.dispatchEvent(new window.Event("input", { bubbles: true }));
  assert.equal(output.textContent, "7");
});

test("Slider hydrates its default and reports changes through ctx.openui", () => {
  const openui = createOpenUiMock();
  const { document } = mountProgram(`root = Stack([
    Slider("level", "continuous", 0, 10, 1, [5], "Level")
  ])`, { openui });

  assert.deepEqual(calls(openui, "setDefaultValue").map(call => call.args[0]), [{
    formName: undefined,
    componentType: "Slider",
    name: "level",
    existingValue: undefined,
    defaultValue: [5]
  }]);

  const input = document.querySelector('input[type="range"]');
  input.value = "7";
  input.dispatchEvent(new window.Event("input", { bubbles: true }));

  assert.deepEqual(calls(openui, "setFieldValue").at(-1).args, [undefined, "Slider", "level", [7], true]);
});

test("EditableTable without a runtime is marked and stays inert", () => {
  const { document } = mountProgram(`root = Stack([
    EditableTable("roster", [{ type: "text", key: "name", header: "Name" }], [{ id: "1", values: ["Alex"] }])
  ])`);

  const table = document.querySelector(".janus-openui-editable");
  assert.equal(table.getAttribute("data-openui-runtime"), "missing");
  const events = listen(document, "janus-openui-change");
  const input = document.querySelector(".janus-openui-editable-input");
  input.value = "Jamie";
  assert.doesNotThrow(() => input.dispatchEvent(new window.Event("change", { bubbles: true })));
  assert.equal(events.length, 0);
});

test("EditableTable writes rows through ctx.openui", () => {
  const openui = createOpenUiMock();
  const { document } = mountProgram(`root = Stack([
    EditableTable("roster", [{ type: "text", key: "name", header: "Name" }], [{ id: "1", values: ["Alex"] }])
  ])`, { openui });

  const input = document.querySelector(".janus-openui-editable-input");
  input.value = "Jamie";
  input.dispatchEvent(new window.Event("change", { bubbles: true }));

  assert.deepEqual(calls(openui, "setFieldValue").map(call => call.args), [
    [undefined, "EditableTable", "roster", [{ id: "1", values: ["Jamie"] }], true]
  ]);
});

test("Tabs mount switches the selected tab and panel", () => {
  const { document } = mountProgram(`root = Stack([
    Tabs([
      TabItem("a", "Alpha", [TextContent("A")]),
      TabItem("b", "Beta", [TextContent("B")])
    ])
  ])`);
  const tabs = document.querySelectorAll('[role="tab"]');
  const panels = document.querySelectorAll('[role="tabpanel"]');
  assert.equal(tabs.length, 2);
  assert.equal(tabs[0].getAttribute("aria-selected"), "true");
  assert.equal(panels[0].hasAttribute("hidden"), false);
  tabs[1].click();
  assert.equal(tabs[1].getAttribute("aria-selected"), "true");
  assert.equal(tabs[0].getAttribute("aria-selected"), "false");
  assert.equal(panels[1].hasAttribute("hidden"), false);
  assert.equal(panels[0].hasAttribute("hidden"), true);
});

test("Accordion mount keeps a single section open", () => {
  const { document } = mountProgram(`root = Stack([
    Accordion([
      AccordionItem("a", "One", [TextContent("A")]),
      AccordionItem("b", "Two", [TextContent("B")])
    ])
  ])`);
  const triggers = document.querySelectorAll(".janus-openui-accordion-trigger");
  assert.equal(triggers[0].getAttribute("aria-expanded"), "true");
  triggers[1].click();
  assert.equal(triggers[1].getAttribute("aria-expanded"), "true");
  assert.equal(triggers[0].getAttribute("aria-expanded"), "false");
});

test("Modal mount opens the dialog and its close button closes it", () => {
  const { document } = mountProgram('root = Stack([Modal("Demo", true, [TextContent("Inside")], "md")])');
  const dialog = document.querySelector("dialog.janus-openui-modal");
  assert.ok(dialog);
  assert.equal(dialog.hasAttribute("open"), true);
  // jsdom does not implement dialog.showModal/close; the renderer's open attribute
  // keeps the markup visible and the close control calls close() when available.
  dialog.close = () => dialog.removeAttribute("open");
  dialog.querySelector("[data-modal-close]").click();
  assert.equal(dialog.hasAttribute("open"), false);
});

test("Modal mount promotes an inline-open dialog to a real modal", () => {
  let opened = 0;
  const { document } = mountProgram('root = Stack([Modal("Demo", true, [TextContent("Inside")])])', {
    prepare: doc => {
      const dialog = doc.querySelector("dialog");
      const matches = dialog.matches.bind(dialog);
      // jsdom treats an inline-open dialog as :modal; a real browser does not.
      dialog.matches = selector => selector === ":modal" ? false : matches(selector);
      dialog.showModal = () => {
        opened += 1;
        dialog.setAttribute("open", "");
      };
    }
  });
  assert.equal(opened, 1);
  assert.equal(document.querySelector("dialog").hasAttribute("open"), true);
});
