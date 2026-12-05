import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createHarness } from "./harness.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(join(root, "pack.json"), "utf8"));
const renderSource = readFileSync(join(root, "render.js"), "utf8");
const style = readFileSync(join(root, "style.css"), "utf8");
const harness = createHarness(manifest, renderSource);

test("the manifest describes the full official vocabulary", () => {
  assert.equal(manifest.apiVersion, 1);
  assert.equal(manifest.id, "openui-official");
  assert.equal(manifest.root, "Stack");
  assert.match(manifest.source, /^@openuidev\/react-ui@\d+\.\d+\.\d+$/);
  assert.ok(manifest.components.Tag, "Tag is part of the vocabulary");
  assert.ok(manifest.components.Table, "Table is part of the vocabulary");
  assert.ok(manifest.components.BarChart, "BarChart is part of the vocabulary");
  assert.ok(manifest.defs.ActionExpression, "shared schema definitions are kept");
  assert.equal(Object.keys(manifest.components).length, 82, "the full official vocabulary is declared");
  assert.deepEqual(Object.keys(manifest.components), [...Object.keys(manifest.components)].sort());
  for (const [name, component] of Object.entries(manifest.components)) {
    assert.equal(component.render, name, `${name} needs a native renderer`);
  }
});

test("every declared renderer is registered and every registration is declared", () => {
  const declared = Object.entries(manifest.components)
    .filter(([, component]) => component.render)
    .map(([name, component]) => {
      assert.equal(component.render, name);
      return name;
    })
    .sort();
  assert.deepEqual([...harness.registrations.keys()].sort(), declared);
  assert.equal(harness.registrations.size, 82);
});

test("the prompt examples parse and render to the pack root", () => {
  assert.ok(manifest.prompt.examples.length >= 6);
  for (const example of manifest.prompt.examples) {
    const tree = harness.parse(example);
    assert.match(harness.renderTree(tree), /janus-openui-/);
  }
});

test("every registered renderer handles empty props without throwing", () => {
  for (const name of harness.registrations.keys()) {
    assert.doesNotThrow(
      () => harness.renderTree({ type: "element", typeName: name, props: {} }),
      `${name} threw on empty props`
    );
  }
});

test("KPI cards mark metrics and render trend and subtext", () => {
  const tree = harness.parse(`root = Stack([
    Card([
      CardHeader("Overview", "This month"),
      Stack([
        Card([MetricIndicatorInline("128", "Open items", { direction: "up", value: 12 })]),
        Card([MetricIndicatorInline("4", "Blocked", { direction: "down", value: 8 })])
      ], "row", "s")
    ])
  ])`);
  const markup = harness.renderTree(tree);
  assert.match(markup, /data-kpi="true"/);
  assert.match(markup, /data-direction="row"/);
  assert.match(markup, /\+<span class="janus-openui-trend-value">12<\/span>%/);
  assert.match(markup, /-<span class="janus-openui-trend-value">8<\/span>%/);
  assert.match(markup, /Open items/);
});

test("tables render tags, numeric alignment and escaped text", () => {
  const tree = harness.parse(`root = Stack([
    Table([
      Col("Check", ["Lubrication", "Alignment"]),
      Col("Count", [3, 2], "number"),
      Col("Status", [Tag("Open", null, "sm", "warning"), Tag("Planned", null, "sm", "info")])
    ])
  ])`);
  const markup = harness.renderTree(tree);
  assert.match(markup, /<th scope="col" data-type="number">Count<\/th>/);
  assert.match(markup, /<td data-type="number">3<\/td>/);
  assert.match(markup, /data-variant="warning"/);
  assert.match(markup, /data-variant="info"/);
  assert.match(markup, /janus-openui-tag/);
});

test("bar charts render axes, tick labels, xLabel, yLabel and height", () => {
  const tree = harness.parse(`root = Stack([
    BarChart(["Mon", "Tue"], [Series("Open", [12, 10]), Series("Critical", [3, 2])], "grouped", "Day", "Items", 220)
  ])`);
  const markup = harness.renderTree(tree);
  assert.match(markup, /viewBox="0 0 320 220"/);
  assert.match(markup, /janus-openui-y-tick/);
  assert.match(markup, /janus-openui-x-tick/);
  assert.match(markup, /janus-openui-x-axis-label[^>]*>Day</);
  assert.match(markup, /janus-openui-y-axis-label[^>]*>Items</);
  assert.match(markup, /janus-openui-legend-item/);
});

test("line charts support step paths", () => {
  const tree = harness.parse(`root = Stack([
    LineChart(["Mon", "Tue"], [Series("Open", [12, 10])], "step")
  ])`);
  const markup = harness.renderTree(tree);
  assert.match(markup, / H[\d.]+ V[\d.]+/);
});

test("donut charts show the centre total and side legend percentages", () => {
  const tree = harness.parse(`root = Stack([
    PieChart(["Open", "Closed"], [12, 30], "donut")
  ])`);
  const markup = harness.renderTree(tree);
  assert.match(markup, /janus-openui-pie-donut/);
  assert.match(markup, /janus-openui-donut-total/);
  assert.match(markup, />42<\/text>/);
  assert.match(markup, /28\.6%/);
  assert.match(markup, /71\.4%/);
});

test("text content is escaped, not interpreted as markup", () => {
  const tree = harness.parse(`root = Stack([TextContent("<b>Hi</b>")])`);
  const markup = harness.renderTree(tree);
  assert.match(markup, /&lt;b&gt;Hi&lt;\/b&gt;/);
  assert.doesNotMatch(markup, /<b>Hi<\/b>/);
});

test("pack CSS uses Obsidian theme variables and no hardcoded colours", () => {
  assert.match(style, /\.janus-openui-tag/);
  assert.match(style, /var\(--/);
  assert.doesNotMatch(style, /#[0-9a-fA-F]{3,8}\b/);
  assert.doesNotMatch(style, /\brgba?\(/);
});
