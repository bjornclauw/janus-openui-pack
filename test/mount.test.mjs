import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import { createHarness, escapeHtml, formatNumber } from "./harness.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(join(root, "pack.json"), "utf8"));
const renderSource = readFileSync(join(root, "render.js"), "utf8");
const harness = createHarness(manifest, renderSource);

function mountProgram(source, prepare) {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://example.test/" });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.CustomEvent = dom.window.CustomEvent;
  globalThis.HTMLElement = dom.window.HTMLElement;

  const mounts = [];
  let nextId = 1;

  const context = () => ({
    escape: escapeHtml,
    formatNumber,
    renderChildren: render,
    config: {},
    ...(harness.openui ? { openui: harness.openui } : {})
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

test("Button mount dispatches an action event and cleanup removes the listener", () => {
  const { document, cleanups } = mountProgram('root = Stack([Button("Save")])');
  const events = listen(document, "janus-openui-action");
  const button = document.querySelector(".janus-openui-button");
  button.click();
  assert.equal(events.length, 1);
  assert.equal(events[0].component, "Button");
  assert.equal(events[0].props.label, "Save");
  cleanups.forEach(cleanup => cleanup());
  button.click();
  assert.equal(events.length, 1);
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

test("Form mount collects named values on submit", () => {
  const { dom, document } = mountProgram(`root = Stack([
    Form("check", Buttons([Button("Save")]), [
      FormControl("Check", Input("check", "Lubrication", "text", { required: true })),
      FormControl("Notes", TextArea("notes", "Optional notes", 2))
    ])
  ])`);
  const events = listen(document, "janus-openui-submit");
  const input = document.querySelector('input[name="check"]');
  const notes = document.querySelector('textarea[name="notes"]');
  input.value = "Alignment";
  notes.value = "Check the bearing";
  document.querySelector("form").dispatchEvent(new dom.window.Event("submit", {
    bubbles: true,
    cancelable: true
  }));
  assert.equal(events.length, 1);
  assert.equal(events[0].form, "check");
  assert.equal(events[0].values.check, "Alignment");
  assert.equal(events[0].values.notes, "Check the bearing");
});

test("Chips mount toggles selection and updates hidden inputs", () => {
  const { document } = mountProgram(`root = Stack([
    Chips("tools", "multiple", [ChipItem("a", "A"), ChipItem("b", "B")])
  ])`);
  const events = listen(document, "janus-openui-change");
  const chips = document.querySelectorAll(".janus-openui-chip");
  chips[0].click();
  chips[1].click();
  assert.equal(chips[0].getAttribute("aria-pressed"), "true");
  assert.equal(chips[1].getAttribute("aria-pressed"), "true");
  assert.equal(events.length, 2);
  assert.deepEqual(events[1].value, ["a", "b"]);
  const hidden = [...document.querySelectorAll('input[type="hidden"]')].map(input => input.value);
  assert.deepEqual(hidden, ["a", "b"]);
});

test("Slider mount updates its output", () => {
  const { document } = mountProgram(`root = Stack([
    Slider("level", "continuous", 0, 10, 1, [5], "Level")
  ])`);
  const input = document.querySelector('input[type="range"]');
  const output = document.querySelector("output");
  input.value = "7";
  input.dispatchEvent(new window.Event("input", { bubbles: true }));
  assert.equal(output.textContent, "7");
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
  const { document } = mountProgram('root = Stack([Modal("Demo", true, [TextContent("Inside")])])', doc => {
    const dialog = doc.querySelector("dialog");
    const matches = dialog.matches.bind(dialog);
    // jsdom treats an inline-open dialog as :modal; a real browser does not.
    dialog.matches = selector => selector === ":modal" ? false : matches(selector);
    dialog.showModal = () => {
      opened += 1;
      dialog.setAttribute("open", "");
    };
  });
  assert.equal(opened, 1);
  assert.equal(document.querySelector("dialog").hasAttribute("open"), true);
});

test("EditableTable mount emits row, key and value on change", () => {
  const { document } = mountProgram(`root = Stack([
    EditableTable("roster", [{ type: "text", key: "name", header: "Name" }], [{ id: "1", values: ["Alex"] }])
  ])`);
  const events = listen(document, "janus-openui-change");
  const input = document.querySelector(".janus-openui-editable-input");
  input.value = "Jamie";
  input.dispatchEvent(new window.Event("change", { bubbles: true }));
  assert.equal(events.length, 1);
  assert.equal(events[0].component, "EditableTable");
  assert.equal(events[0].row, "1");
  assert.equal(events[0].key, "name");
  assert.equal(events[0].value, "Jamie");
});
