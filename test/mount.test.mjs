import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test, { mock } from "node:test";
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
    const cleanup = task.renderer.mount(container, task.props, context());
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

  // Event handlers must use the form context captured during mount, not the live getter.
  openui.formValidation = null;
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

  const input = document.querySelector('input[name="check"]');
  const notes = document.querySelector('textarea[name="notes"]');
  input.value = "Alignment";
  input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  notes.value = "Check the bearing";
  notes.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  document.querySelector("form.janus-openui-form").dispatchEvent(
    new dom.window.Event("submit", { bubbles: true, cancelable: true })
  );

  assert.deepEqual(calls(openui, "setFieldValue").map(call => call.args), [
    ["check", "Input", "check", "Alignment", true],
    ["check", "TextArea", "notes", "Check the bearing", true]
  ]);
  assert.deepEqual(calls(openui, "validateForm").map(call => call.args), [[true]]);
});

test("Input writes its value and validates through ctx.openui", () => {
  const openui = createOpenUiMock();
  const { dom, document } = mountProgram(`root = Stack([
    Form("check", Buttons([Button("Save")]), [
      FormControl("Name", Input("name", "Alex", "text", { required: true }))
    ])
  ])`, { openui });

  const input = document.querySelector('input[name="name"]');
  assert.equal(input.placeholder, "Alex");
  input.value = "Jamie";
  input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  openui.formValidation = null;
  input.dispatchEvent(new dom.window.Event("blur", { bubbles: true }));

  assert.deepEqual(calls(openui, "setFieldValue").map(call => call.args), [
    ["check", "Input", "name", "Jamie", true]
  ]);
  assert.deepEqual(calls(openui, "registerField").map(call => call.args[0]), ["name"]);
  assert.ok(calls(openui, "validateField").length > 0);
});

test("Input renders a stored value and the form error", () => {
  const openui = createOpenUiMock();
  openui.setFieldValue("check", "Input", "name", "Stored");
  openui.formValidation.errors.name = "This field is required";

  const { document } = mountProgram(`root = Stack([
    Form("check", Buttons([Button("Save")]), [
      FormControl("Name", Input("name", "Alex", "text", { required: true }))
    ])
  ])`, { openui });

  assert.equal(document.querySelector('input[name="name"]').value, "Stored");
  assert.equal(document.querySelector(".janus-openui-hint-error").textContent, "This field is required");
});

test("TextArea, Select and DatePicker write their values through ctx.openui", () => {
  const openui = createOpenUiMock();
  const { dom, document } = mountProgram(`root = Stack([
    Form("check", Buttons([Button("Save")]), [
      FormControl("Notes", TextArea("notes", "Notes", 2)),
      FormControl("Choice", Select("choice", [SelectItem("a", "A"), SelectItem("b", "B")], "Pick")),
      FormControl("Date", DatePicker("date", "single"))
    ])
  ])`, { openui });

  const notes = document.querySelector('textarea[name="notes"]');
  notes.value = "Hello";
  notes.dispatchEvent(new dom.window.Event("input", { bubbles: true }));

  const select = document.querySelector('select[name="choice"]');
  select.value = "b";
  select.dispatchEvent(new dom.window.Event("change", { bubbles: true }));

  const date = document.querySelector('input[name="date"]');
  date.value = "2026-12-04";
  date.dispatchEvent(new dom.window.Event("change", { bubbles: true }));

  assert.deepEqual(calls(openui, "setFieldValue").map(call => call.args), [
    ["check", "TextArea", "notes", "Hello", true],
    ["check", "Select", "choice", "b", true],
    ["check", "DatePicker", "date", "2026-12-04", true]
  ]);
});

test("OptionCards selection validates its rules through the form validation bridge", () => {
  const openui = createOpenUiMock();
  const { dom, document } = mountProgram(`root = Stack([
    Form("check", Buttons([Button("Save")]), [
      FormControl("Layout", OptionCards("layout", "single", [
        OptionCard("a", "Compact", "Dense layout", null),
        OptionCard("b", "Comfortable", "More spacing", null)
      ], { required: true }))
    ])
  ])`, { openui });

  const input = document.querySelector('input[name="layout"][value="a"]');
  input.checked = true;
  input.dispatchEvent(new dom.window.Event("change", { bubbles: true }));

  const validated = calls(openui, "validateField");
  assert.ok(validated.length > 0, "the option card rules reach form validation");
  assert.equal(validated[0].args[0], "layout");
});

test("DatePicker range label targets the From input", () => {
  const { document } = mountProgram('root = Stack([FormControl("Window", DatePicker("window", "range"))])');
  const label = document.querySelector("label.janus-openui-label");
  assert.ok(label);
  const target = document.getElementById(label.getAttribute("for"));
  assert.ok(target, "the range label resolves to an input");
  assert.equal(target.getAttribute("name"), "window-from");
});

test("Callout hides without a runtime and auto-dismisses a reactive binding", () => {
  const plain = mountProgram('root = Stack([Callout("info", "Title", "Body")])');
  assert.equal(plain.document.querySelector(".janus-openui-callout").getAttribute("data-openui-runtime"), "missing");

  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const dismissed = [];
    const field = { isReactive: true, value: true, setValue: value => dismissed.push(value) };
    const { document, cleanups } = mountProgram('root = Stack([Callout("info", "Title", "Body")])', {
      openui: { getStateField: () => field }
    });
    assert.ok(document.querySelector(".janus-openui-callout"));
    mock.timers.tick(3000);
    assert.deepEqual(dismissed, [false]);
    cleanups.forEach(cleanup => cleanup());
  } finally {
    mock.timers.reset();
  }
});

test("Modal close clears a reactive open binding", () => {
  const openui = createOpenUiMock({ state: { open: true }, reactive: ["open"] });
  const { document } = mountProgram('root = Stack([Modal("Demo", true, [TextContent("Inside")])])', { openui });
  const dialog = document.querySelector("dialog.janus-openui-modal");
  dialog.close = () => dialog.removeAttribute("open");
  dialog.querySelector("[data-modal-close]").click();
  assert.deepEqual(calls(openui, "setState").map(call => call.args), [["open", false]]);
});

test("Modal closes on a backdrop click but not an inner click", () => {
  const { document } = mountProgram('root = Stack([Modal("Demo", true, [TextContent("Inside")])])');
  const dialog = document.querySelector("dialog.janus-openui-modal");
  dialog.close = () => dialog.removeAttribute("open");

  dialog.querySelector(".janus-openui-modal-title").click();
  assert.equal(dialog.hasAttribute("open"), true, "inner clicks keep the modal open");

  dialog.click();
  assert.equal(dialog.hasAttribute("open"), false);
});

test("Card and list actions run through ctx.openui", () => {
  const openui = createOpenUiMock();
  const { document } = mountProgram(`root = Stack([
    SnippetCardBlock([
      SnippetCardItem("a", IconText(Icon("star"), null, null, "One"), Text("text", "1"))
    ], "grid", true, @Set($count, 1)),
    ListBlock([
      ListItem("Task", null, null, "Open", @Set($count, 2))
    ])
  ])`, { openui });

  const card = document.querySelector(".janus-openui-snippet-block");
  assert.equal(card.getAttribute("data-openui-runtime"), null);
  card.querySelector(".janus-openui-icon-text, .janus-openui-snippet-card")?.click();
  card.click();
  assert.ok(calls(openui, "run").length > 0);

  const listItem = document.querySelector(".janus-openui-list-item[data-has-action]");
  listItem.click();
  assert.ok(calls(openui, "run").length > 1);
});

test("Host bridges feed Markdown, icons, highlighting and asset paths", () => {
  const openui = createOpenUiMock({
    markdown: { render: text => `<em>${text}</em>` },
    icon: name => `<svg data-icon="${name}"></svg>`,
    highlight: code => `<span class="hl">${code}</span>`,
    resolveAsset: src => `app://${src}`
  });
  const { document } = mountProgram(`root = Stack([
    MarkDownRenderer("Hello"),
    Icon("star"),
    CodeBlock("js", "const x = 1"),
    Image("Alt", "vault/a.png")
  ])`, { openui });

  assert.match(document.querySelector(".janus-openui-markdown").innerHTML, /<em>Hello<\/em>/);
  assert.match(document.querySelector(".janus-openui-icon").innerHTML, /data-icon="star"/);
  assert.match(document.querySelector(".janus-openui-codeblock code").innerHTML, /class="hl"/);
  assert.equal(document.querySelector("img.janus-openui-image").getAttribute("src"), "app://vault/a.png");
});

test("CodeBlock inserts host token HTML unchanged and copies the original code", async () => {
  const tokenHtml = '<span class="token keyword">const</span> answer <span class="token operator">=</span> <span class="token number">42</span>;';
  const calls = [];
  const openui = createOpenUiMock({
    highlight: (code, language) => {
      calls.push({ code, language });
      return tokenHtml;
    }
  });
  const writes = [];
  const navigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { clipboard: { writeText: async text => writes.push(text) } }
  });
  try {
    const code = "const answer: number = 42;";
    const { document } = mountProgram(`root = Stack([CodeBlock("typescript", ${JSON.stringify(code)})])`, { openui });

    assert.equal(document.querySelector(".janus-openui-codeblock code").innerHTML, tokenHtml);
    assert.deepEqual(calls, [{ code, language: "typescript" }]);

    document.querySelector(".janus-openui-codeblock [data-copy]").click();
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.deepEqual(writes, [code]);
  } finally {
    if (navigatorDescriptor) {
      Object.defineProperty(globalThis, "navigator", navigatorDescriptor);
    } else {
      delete globalThis.navigator;
    }
  }
});

test("CodeBlock escapes source when the host has no highlighter", () => {
  const { document } = mountProgram(`root = Stack([CodeBlock("typescript", "const answer = a < b && c > d;")])`);
  const code = document.querySelector(".janus-openui-codeblock code");

  assert.equal(code.textContent, "const answer = a < b && c > d;");
  assert.equal(code.children.length, 0);
  assert.match(code.innerHTML, /&lt; b &amp;&amp; c &gt; d/);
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

  const table = document.querySelector(".janus-openui-table-wrap-editable");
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
    ["roster", "EditableTable", "roster", [{ id: "1", values: ["Jamie"] }], true]
  ]);
});

test("ImageGallery opens a modal with all images after five", () => {
  const images = Array.from({ length: 8 }, (_, index) =>
    `{ src: "https://picsum.photos/seed/janus-${index + 1}/480/240", alt: "Image ${index + 1}", details: "Details ${index + 1}" }`
  ).join(", ");
  const { document } = mountProgram(`root = Stack([ImageGallery([${images}])])`);

  const gallery = document.querySelector(".janus-openui-gallery");
  const showAll = gallery.querySelector("[data-gallery-show-all]");
  assert.ok(showAll, "the gallery has a Show All control");

  showAll.click();
  const modal = document.querySelector(".janus-openui-gallery-modal");
  assert.ok(modal, "the gallery opens a modal");
  assert.equal(modal.querySelectorAll("[data-gallery-thumb]").length, 8);

  modal.querySelectorAll("[data-gallery-thumb]")[1].click();
  assert.match(modal.querySelector(".janus-openui-gallery-modal-image").getAttribute("src"), /janus-2/);

  modal.querySelector("[data-gallery-close]").click();
  assert.equal(document.querySelector(".janus-openui-gallery-modal"), null);
});

test("charts keep one tooltip, drop native titles and clean up", () => {
  const { document, cleanups } = mountProgram(`root = Stack([
    PieChart(["Open", "Closed"], [12, 30], "donut")
  ])`);

  const chart = document.querySelector(".janus-openui-chart");
  const tip = chart.querySelector(".janus-openui-chart-tooltip");
  const slice = chart.querySelector(".janus-openui-pie-slice");
  const group = chart.querySelector(".janus-openui-pie-group");

  assert.ok(tip, "the chart has a tooltip element");
  assert.equal(chart.querySelectorAll(".janus-openui-chart-tooltip").length, 1);
  assert.equal(chart.querySelectorAll("title").length, 0, "native tooltips are removed");
  assert.match(group.getAttribute("data-tip-label"), /Closed/);

  slice.dispatchEvent(new window.MouseEvent("pointermove", { bubbles: true, clientX: 40, clientY: 40 }));
  assert.equal(tip.hidden, false);
  assert.match(tip.textContent, /Closed/);

  chart.dispatchEvent(new window.Event("pointerleave"));
  assert.equal(tip.hidden, true);

  cleanups.forEach(cleanup => cleanup());
  assert.equal(chart.querySelector(".janus-openui-chart-tooltip"), null);
});

test("chart legends toggle series and keep one visible", () => {
  const { document } = mountProgram(`root = Stack([
    BarChart(["Mon", "Tue"], [Series("Open", [12, 10]), Series("Closed", [3, 2])])
  ])`);

  const chart = document.querySelector(".janus-openui-chart");
  const items = chart.querySelectorAll(".janus-openui-legend-item");
  const click = item => item.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));

  click(items[0]);
  assert.equal(chart.getAttribute("data-hidden-series"), "0");
  assert.equal(items[0].getAttribute("data-hidden"), "true");
  assert.equal(items[1].getAttribute("data-hidden"), "false");

  click(items[1]);
  assert.equal(chart.getAttribute("data-hidden-series"), "0", "the last visible series stays visible");

  click(items[0]);
  assert.equal(chart.hasAttribute("data-hidden-series"), false);
  assert.equal(items[0].getAttribute("data-hidden"), "false");
});

test("pie and stacked legends highlight a series instead of hiding it", () => {
  const { document } = mountProgram(`root = Stack([
    PieChart(["Open", "Closed"], [12, 30]),
    BarChart(["Mon", "Tue"], [Series("Open", [12, 10]), Series("Closed", [3, 2])], "stacked")
  ])`);
  const [pie, bar] = document.querySelectorAll(".janus-openui-chart");
  const click = item => item.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));

  const pieItems = pie.querySelectorAll(".janus-openui-legend-item");
  click(pieItems[0]);
  assert.equal(pie.getAttribute("data-legend-active"), "0");
  assert.equal(pie.hasAttribute("data-hidden-series"), false);
  assert.ok(pie.querySelector(".janus-openui-pie-group.is-legend-hover"));
  assert.ok(pie.querySelector(".janus-openui-pie-group.is-legend-dim"));
  assert.equal(pieItems[0].getAttribute("data-active"), "true");

  click(pieItems[0]);
  assert.equal(pie.hasAttribute("data-legend-active"), false);
  assert.equal(pie.querySelector(".is-legend-hover"), null);

  const barItems = bar.querySelectorAll(".janus-openui-legend-item");
  click(barItems[0]);
  assert.equal(bar.getAttribute("data-legend-active"), "0");
  assert.equal(bar.hasAttribute("data-hidden-series"), false);
  assert.ok(bar.querySelector(".janus-openui-series-0.is-legend-hover"));
  assert.ok(bar.querySelector(".janus-openui-series-1.is-legend-dim"));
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

function loadSharedEngine() {
  const source = readFileSync(join(root, "src/renderers/shared.js"), "utf8");
  return new Function(`${source}\nreturn JanusOpenUI;`)();
}

function mountSyntheticChart(html) {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://example.test/" });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.HTMLElement = dom.window.HTMLElement;
  document.body.innerHTML = html;
  const engine = loadSharedEngine();
  const chart = document.querySelector(".janus-openui-chart");
  const cleanup = engine.attachChartTooltip(chart);
  const tip = () => chart.querySelector(".janus-openui-chart-tooltip");
  const hover = (selector, clientX = 40, clientY = 40) => {
    const target = chart.querySelector(selector);
    assert.ok(target, `missing synthetic mark ${selector}`);
    target.dispatchEvent(new dom.window.MouseEvent("pointermove", { bubbles: true, clientX, clientY }));
    return target;
  };
  return { dom, document, chart, engine, cleanup, tip, hover };
}

test("chart tooltip groups one category into a labelled multi-row payload", () => {
  const { chart, cleanup, tip, hover } = mountSyntheticChart(`<div class="janus-openui-chart" data-tip-highlight="dim"><svg>
    <rect data-testid="a-open" data-tip-index="0" data-tip-label="Mon" data-tip-series="Open" data-tip-value="12" data-tip-series-class="janus-openui-series-0" x="0" y="0" width="10" height="10"></rect>
    <rect data-testid="a-critical" data-tip-index="0" data-tip-label="Mon" data-tip-series="Critical" data-tip-value="3" data-tip-series-class="janus-openui-series-1" x="12" y="0" width="10" height="10"></rect>
    <rect data-testid="overlay-a" data-tip-index="0" x="0" y="0" width="24" height="20" fill="transparent"></rect>
    <rect data-testid="b-open" data-tip-index="1" data-tip-label="Tue" data-tip-series="Open" data-tip-value="10" data-tip-series-class="janus-openui-series-0" x="30" y="0" width="10" height="10"></rect>
  </svg></div>`);

  assert.equal(chart.querySelectorAll(".janus-openui-chart-tooltip").length, 1, "exactly one tooltip element");

  hover('[data-testid="a-open"]');
  assert.equal(tip().hidden, false);
  assert.equal(tip().querySelector(".janus-openui-chart-tooltip-label")?.textContent, "Mon");
  const rows = tip().querySelectorAll(".janus-openui-chart-tooltip-row");
  assert.equal(rows.length, 2, "one row per series in the group");
  assert.match(rows[0].textContent, /Open/);
  assert.match(rows[0].textContent, /12/);
  assert.match(rows[1].textContent, /Critical/);
  assert.match(rows[1].textContent, /3/);

  // Moving between marks of the same group keeps the tooltip visible.
  hover('[data-testid="a-critical"]');
  assert.equal(tip().hidden, false);
  assert.equal(tip().querySelector(".janus-openui-chart-tooltip-label")?.textContent, "Mon");

  // Transparent overlays resolve to the same group.
  hover('[data-testid="overlay-a"]');
  assert.equal(tip().hidden, false);
  assert.equal(tip().querySelectorAll(".janus-openui-chart-tooltip-row").length, 2);

  // Moving to another group switches the payload.
  hover('[data-testid="b-open"]', 80, 40);
  assert.equal(tip().querySelector(".janus-openui-chart-tooltip-label")?.textContent, "Tue");
  assert.equal(tip().querySelectorAll(".janus-openui-chart-tooltip-row").length, 1);

  cleanup();
  assert.equal(chart.querySelector(".janus-openui-chart-tooltip"), null);
});

test("chart tooltip renders percentages and swatch colours for pie-style rows", () => {
  const { tip, hover, cleanup } = mountSyntheticChart(`<div class="janus-openui-chart"><svg>
    <path data-testid="slice" data-tip-index="0" data-tip-label="Open" data-tip-series="Open" data-tip-value="12" data-tip-pct="28.6%" data-tip-color="red" d="M0 0L10 10"></path>
  </svg></div>`);

  hover('[data-testid="slice"]');
  assert.equal(tip().hidden, false);
  const row = tip().querySelector(".janus-openui-chart-tooltip-row");
  assert.ok(row, "single pie-style group renders one row");
  assert.match(row.textContent, /Open/);
  assert.match(row.textContent, /12/);
  assert.match(row.textContent, /28\.6%/);

  cleanup();
});

test("chart tooltip keeps the single data-tooltip fallback, hides and cleans up", () => {
  const { dom, chart, engine, cleanup, tip, hover } = mountSyntheticChart(
    `<div class="janus-openui-chart"><svg>
      <circle data-testid="legacy" data-tooltip="Open: 12" cx="10" cy="10" r="3"></circle>
    </svg></div>`
  );

  // Attaching twice reuses the single tooltip element.
  const second = engine.attachChartTooltip(chart);
  assert.equal(chart.querySelectorAll(".janus-openui-chart-tooltip").length, 1);

  hover('[data-testid="legacy"]');
  assert.equal(tip().hidden, false);
  assert.match(tip().textContent, /Open: 12/);

  chart.dispatchEvent(new dom.window.Event("pointerleave"));
  assert.equal(tip().hidden, true);

  // Dead-zone moves schedule a hide after 80ms instead of hiding synchronously.
  hover('[data-testid="legacy"]');
  assert.equal(tip().hidden, false);
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    chart.dispatchEvent(new dom.window.MouseEvent("pointermove", { bubbles: true, clientX: 5, clientY: 5 }));
    assert.equal(tip().hidden, false, "dead-zone move waits for the 80ms timer");
    mock.timers.tick(80);
    assert.equal(tip().hidden, true);
  } finally {
    mock.timers.reset();
  }

  second();
  cleanup();
  assert.equal(chart.querySelector(".janus-openui-chart-tooltip"), null);
});

test("chart tooltip dims inactive groups only when data-tip-highlight is dim", () => {
  const plain = mountSyntheticChart(`<div class="janus-openui-chart"><svg>
    <rect data-testid="a" data-tip-index="0" data-tip-label="Mon" data-tip-series="Open" data-tip-value="12" x="0" y="0" width="10" height="10"></rect>
    <rect data-testid="b" data-tip-index="1" data-tip-label="Tue" data-tip-series="Open" data-tip-value="10" x="30" y="0" width="10" height="10"></rect>
  </svg></div>`);
  plain.hover('[data-testid="a"]');
  assert.equal(plain.chart.querySelector('[data-testid="a"]').classList.contains("is-hover"), true);
  assert.equal(plain.chart.querySelector('[data-testid="b"]').classList.contains("is-dim"), false);
  plain.cleanup();

  const dimmed = mountSyntheticChart(`<div class="janus-openui-chart" data-tip-highlight="dim"><svg>
    <rect data-testid="a" data-tip-index="0" data-tip-label="Mon" data-tip-series="Open" data-tip-value="12" x="0" y="0" width="10" height="10"></rect>
    <rect data-testid="b" data-tip-index="1" data-tip-label="Tue" data-tip-series="Open" data-tip-value="10" x="30" y="0" width="10" height="10"></rect>
  </svg></div>`);
  dimmed.hover('[data-testid="a"]');
  assert.equal(dimmed.chart.querySelector('[data-testid="a"]').classList.contains("is-hover"), true);
  assert.equal(dimmed.chart.querySelector('[data-testid="b"]').classList.contains("is-dim"), true);
  dimmed.chart.dispatchEvent(new dimmed.dom.window.Event("pointerleave"));
  assert.equal(dimmed.chart.querySelector('[data-testid="a"]').classList.contains("is-hover"), false);
  assert.equal(dimmed.chart.querySelector('[data-testid="b"]').classList.contains("is-dim"), false);
  dimmed.cleanup();
});
