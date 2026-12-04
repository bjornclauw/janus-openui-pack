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

function contains(tree, name) {
  let found = false;
  const walk = value => {
    if (found || value === null || value === undefined) return;
    if (Array.isArray(value)) {
      value.forEach(walk);
      return;
    }
    if (typeof value !== "object") return;
    if (value.typeName === name) found = true;
    Object.values(value).forEach(walk);
  };
  walk(tree);
  return found;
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

test("the committed fixtures file is current", () => {
  assert.equal(readFileSync(fixturesPath, "utf8"), fixturesJson(fixtures));
});

test("fixture generation is deterministic", () => {
  assert.deepEqual(buildFixtures(manifest), fixtures);
});
