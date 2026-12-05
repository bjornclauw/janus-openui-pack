import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createHarness } from "./harness.mjs";
import { DATA_ONLY, buildFixtures, fixturesJson } from "../scripts/generate-fixtures.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(join(root, "pack.json"), "utf8"));
const harness = createHarness(manifest, readFileSync(join(root, "render.js"), "utf8"));
const fixtures = buildFixtures(manifest);
const fixturesPath = join(root, "workbench", "fixtures.json");

function findNode(tree, name) {
  let found = null;
  const walk = value => {
    if (found || value === null || value === undefined) return;
    if (Array.isArray(value)) {
      value.forEach(walk);
      return;
    }
    if (typeof value !== "object") return;
    if (value.typeName === name) found = value;
    Object.values(value).forEach(walk);
  };
  walk(tree);
  return found;
}

function contains(tree, name) {
  return Boolean(findNode(tree, name));
}

function countNodes(tree, name) {
  let count = 0;
  const walk = value => {
    if (value === null || value === undefined) return;
    if (Array.isArray(value)) {
      value.forEach(walk);
      return;
    }
    if (typeof value !== "object") return;
    if (value.typeName === name) count += 1;
    Object.values(value).forEach(walk);
  };
  walk(tree);
  return count;
}

test("the generator covers every component", () => {
  assert.equal(Object.keys(fixtures.programs).length, 82);
  for (const name of Object.keys(manifest.components)) {
    assert.ok(fixtures.programs[name], `${name} has no generated program`);
  }
});

test("every generated program parses and renders", () => {
  for (const [name, program] of Object.entries(fixtures.programs)) {
    const tree = harness.parse(program);
    const markup = harness.renderTree(tree);
    assert.ok(!markup.includes("janus-openui-missing"), `${name} rendered a missing component`);
  }
});

test("data-only components are shown inside a parent", () => {
  for (const name of DATA_ONLY) {
    assert.ok(fixtures.programs[name], `${name} has no program`);

    if (name === "Slice") {
      assert.equal(fixtures.contexts[name], undefined, "Slice has no parent component");
      continue;
    }

    const parent = fixtures.contexts[name];
    assert.ok(parent, `${name} has no parent context`);
    assert.ok(contains(harness.parse(fixtures.programs[name]), name), `${name} is missing from its context`);
  }
});

test("data-only fixtures show exactly one item inside their block", () => {
  for (const name of DATA_ONLY) {
    if (!fixtures.contexts[name]) continue; // Slice has no parent block.
    const tree = harness.parse(fixtures.programs[name]);
    assert.equal(countNodes(tree, name), 1, `${name} appears more than once in its fixture`);
  }
});

test("array props generate several entries", () => {
  const cases = [
    ["Accordion", "items"],
    ["Tabs", "items"],
    ["Steps", "items"],
    ["ListBlock", "items"],
    ["Buttons", "buttons"],
    ["Table", "columns"],
    ["EntityList", "rows"],
    ["ImageGallery", "images"],
    ["Chips", "items"],
    ["OptionCards", "items"],
    ["CheckBoxGroup", "items"],
    ["RadioGroup", "items"],
    ["Select", "items"],
    ["SwitchGroup", "items"],
    ["VisualCardBlock", "items"],
    ["CompositeCardBlock", "items"]
  ];

  for (const [component, key] of cases) {
    const node = findNode(harness.parse(fixtures.programs[component]), component);
    assert.ok(node, `${component} is missing`);
    assert.ok(Array.isArray(node.props[key]), `${component}.${key} is not an array`);
    assert.ok(node.props[key].length >= 2, `${component}.${key} has only ${node.props[key].length} entry`);
  }
});

test("gallery fixtures carry enough images for show-all", () => {
  const gallery = findNode(harness.parse(fixtures.programs.ImageGallery), "ImageGallery");
  assert.ok(gallery.props.images.length >= 8, "ImageGallery has fewer than eight images");

  for (const name of ["ContextCardBlock", "VisualCardBlock"]) {
    const block = findNode(harness.parse(fixtures.programs[name]), name);
    assert.ok(block.props.items.length >= 8, `${name} has fewer than eight items`);
  }
});

test("nested entries get several elements", () => {
  const carousel = findNode(harness.parse(fixtures.programs.Carousel), "Carousel");
  assert.ok(carousel.props.children.length >= 2, "Carousel has fewer than two slides");
  for (const slide of carousel.props.children) {
    assert.ok(Array.isArray(slide) && slide.length >= 2, "a Carousel slide has fewer than two blocks");
  }

  const card = findNode(harness.parse(fixtures.programs.Card), "Card");
  const types = card.props.children.map(child => child.typeName);
  assert.ok(types.includes("CardHeader"), "Card has no CardHeader");
  assert.ok(types.length >= 2, "Card only has one child");

  for (const name of ["BarChart", "LineChart", "AreaChart", "RadarChart", "HorizontalBarChart"]) {
    const node = findNode(harness.parse(fixtures.programs[name]), name);
    assert.ok(node.props.labels.length >= 3, `${name} has fewer than three labels`);
    assert.ok(node.props.series.length >= 2, `${name} has fewer than two series`);
    for (const series of node.props.series) {
      assert.equal(series.props.values.length, node.props.labels.length, `${name} series length differs from labels`);
    }
  }

  for (const name of ["PieChart", "RadialChart", "SingleStackedBarChart"]) {
    const node = findNode(harness.parse(fixtures.programs[name]), name);
    assert.ok(node.props.labels.length >= 3, `${name} has fewer than three labels`);
    assert.equal(node.props.values.length, node.props.labels.length, `${name} values differ from labels`);
  }

  const scatter = findNode(harness.parse(fixtures.programs.ScatterChart), "ScatterChart");
  assert.ok(scatter.props.datasets.length >= 2, "ScatterChart has fewer than two datasets");
  for (const set of scatter.props.datasets) {
    assert.ok(set.props.points.length >= 2, "a ScatterSeries has fewer than two points");
  }
});

test("repeating child arrays multiplies container items only", () => {
  const repeated = buildFixtures(manifest, { repeat: 2 });

  const gallery = findNode(harness.parse(repeated.programs.ImageGallery), "ImageGallery");
  assert.equal(gallery.props.images.length, 16);

  const table = findNode(harness.parse(repeated.programs.Table), "Table");
  assert.equal(table.props.columns.length, 12);

  const bar = findNode(harness.parse(repeated.programs.BarChart), "BarChart");
  assert.equal(bar.props.labels.length, 8, "simple chart labels are not repeated");
});

test("the committed fixtures file is current", () => {
  assert.equal(readFileSync(fixturesPath, "utf8"), fixturesJson(fixtures));
});

test("fixture generation is deterministic", () => {
  assert.deepEqual(buildFixtures(manifest), fixtures);
});
