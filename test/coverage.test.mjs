import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import { createHarness } from "./harness.mjs";
import { firstPropsByComponent, readShowcaseBlocks } from "./note-fixtures.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(join(root, "pack.json"), "utf8"));
const renderSource = readFileSync(join(root, "render.js"), "utf8");
const harness = createHarness(manifest, renderSource);
const blocks = readShowcaseBlocks();

// Data containers only make sense inside their parent component; they render nothing on their
// own. The list mirrors the building blocks named in examples/component-showcase.md.
const DATA_ONLY = new Set([
  "Col",
  "Series",
  "ScatterSeries",
  "Point",
  "Slice",
  "SelectItem",
  "CheckBoxItem",
  "RadioItem",
  "ChipItem",
  "OptionCard",
  "SwitchItem",
  "TabItem",
  "AccordionItem",
  "StepsItem"
]);

let corpus;
function showcase() {
  if (!corpus) {
    const trees = blocks.map(block => harness.parse(block));
    const fixtures = new Map();
    for (const tree of trees) {
      for (const [name, props] of firstPropsByComponent(tree)) {
        if (manifest.components[name] && !fixtures.has(name)) fixtures.set(name, props);
      }
    }
    corpus = { trees, fixtures };
  }
  return corpus;
}

function renderIsolated(name, props) {
  return harness.renderTree({ typeName: name, props });
}

/** Free-text string props: no $ref and no enum, so arbitrary user text is valid. */
function freeTextKeys(schema) {
  return Object.entries(schema.properties ?? {})
    .filter(([, spec]) => spec && typeof spec === "object" && !spec.$ref && !spec.enum)
    .filter(([, spec]) =>
      spec.type === "string"
      || (spec.type === "array" && spec.items && spec.items.type === "string" && !spec.items.enum))
    .map(([key]) => key);
}

function accessibleName(element) {
  return (element.textContent ?? "").replace(/\s+/g, " ").trim()
    || element.getAttribute("aria-label")
    || element.getAttribute("title")
    || "";
}

function withoutGeneratedIds(markup) {
  // Generated ids are sequential per render (unique by design), so compare everything else.
  return markup
    .replace(/="janus-openui-[a-z-]+-\d+[^"]*"/g, '="janus-openui-uid"')
    .replace(/url\(#janus-openui-[a-z-]+-\d+[^)]*\)/g, "url(#janus-openui-uid)");
}

test("the showcase provides a valid fixture for every component", () => {
  assert.ok(blocks.length >= 8, `expected the showcase to keep its blocks, found ${blocks.length}`);
  const { trees, fixtures } = showcase();

  const missing = Object.keys(manifest.components).filter(name => !fixtures.has(name));
  assert.deepEqual(missing, [], "components without a showcase program");
  assert.equal(fixtures.size, 82, "the showcase covers exactly the official vocabulary");

  for (const [index, tree] of trees.entries()) {
    const markup = harness.renderTree(tree);
    assert.ok(
      !markup.includes("janus-openui-missing"),
      `showcase block ${index + 1} rendered a missing-component placeholder`
    );
  }
});

test("every component renders from its showcase props", () => {
  for (const [name, props] of showcase().fixtures) {
    let markup = "";
    assert.doesNotThrow(() => {
      markup = renderIsolated(name, props);
    }, `${name} threw with its showcase props`);

    assert.ok(
      !markup.includes("janus-openui-missing"),
      `${name} rendered the missing-component placeholder`
    );

    if (DATA_ONLY.has(name)) continue;

    assert.ok(markup.trim().length > 0, `${name} rendered nothing`);
    assert.match(markup, /<[a-z][^>]*>/i, `${name} rendered no element`);
    assert.match(markup, /janus-openui-/, `${name} rendered no janus-openui- class`);
  }
});

test("every full block renders with pack classes and no hardcoded colours", () => {
  for (const [index, tree] of showcase().trees.entries()) {
    const markup = harness.renderTree(tree);
    assert.match(markup, /janus-openui-/, `showcase block ${index + 1} rendered no pack class`);
    assert.doesNotMatch(markup, /\bstyle="[^"]*#[0-9a-fA-F]{3,8}/, `showcase block ${index + 1} uses a hardcoded colour`);
  }
});

test("hostile text in every free-text prop stays escaped", () => {
  const tokens = ["<img src=x onerror=alert(1)>", '"><script>alert(1)</script>'];

  for (const [name, props] of showcase().fixtures) {
    const schema = manifest.components[name].props ?? {};
    for (const key of freeTextKeys(schema)) {
      if (!(key in props)) continue;

      for (const token of tokens) {
        const hostile = Array.isArray(props[key])
          ? props[key].map(() => token)
          : token;
        const markup = renderIsolated(name, { ...props, [key]: hostile });

        assert.ok(!markup.includes("<img src=x onerror"), `${name}.${key} injected an element`);
        assert.ok(!markup.includes("<script>"), `${name}.${key} injected a script element`);
        assert.ok(!markup.includes('onerror="alert'), `${name}.${key} injected an event handler`);
      }
    }
  }
});

test("every free-text prop reaches the rendered output", () => {
  for (const [name, props] of showcase().fixtures) {
    if (DATA_ONLY.has(name)) continue;
    const schema = manifest.components[name].props ?? {};

    for (const key of freeTextKeys(schema)) {
      // A group's defaultValue only marks a matching item, so a sentinel cannot be rendered.
      // ListItem.actionLabel only renders when the item also has an action, matching React.
      if (!(key in props) || key === "defaultValue" || key === "actionLabel") continue;

      const sentinel = "Zq7x";
      const markup = renderIsolated(name, {
        ...props,
        [key]: Array.isArray(props[key]) ? props[key].map(() => sentinel) : sentinel
      });

      assert.ok(markup.includes(sentinel), `${name}.${key} is ignored by its renderer`);
    }
  }
});

test("the showcase blocks render accessible controls", () => {
  for (const [index, tree] of showcase().trees.entries()) {
    const markup = harness.renderTree(tree);
    const document = new JSDOM(`<!doctype html><html><body>${markup}</body></html>`).window.document;
    const block = `showcase block ${index + 1}`;
    const labels = new Set([...document.querySelectorAll("label[for]")].map(label => label.getAttribute("for")));

    for (const element of document.querySelectorAll("button")) {
      assert.ok(accessibleName(element), `${block}: <button> without an accessible name`);
    }

    for (const element of document.querySelectorAll("img")) {
      assert.ok(element.hasAttribute("alt"), `${block}: <img> without alt text`);
    }

    for (const element of document.querySelectorAll("dialog")) {
      assert.ok(
        element.getAttribute("aria-label") || element.getAttribute("aria-labelledby"),
        `${block}: <dialog> without an accessible name`
      );
    }

    for (const element of document.querySelectorAll('svg[role="img"]')) {
      assert.ok(
        element.getAttribute("aria-label") || element.getAttribute("aria-labelledby"),
        `${block}: chart <svg role="img"> without a label`
      );
    }

    for (const element of document.querySelectorAll("input, select, textarea")) {
      if (element.getAttribute("type") === "hidden") continue;
      const id = element.getAttribute("id");
      const labelled = Boolean(
        element.getAttribute("aria-label")
        || element.getAttribute("aria-labelledby")
        || (id && labels.has(id))
        || element.closest("label")
      );
      assert.ok(labelled, `${block}: <${element.tagName.toLowerCase()}> without a label: ${element.outerHTML}`);
    }

    for (const element of document.querySelectorAll('[role="tab"]')) {
      assert.ok(element.hasAttribute("aria-selected"), `${block}: tab without aria-selected`);
      assert.ok(element.closest('[role="tablist"]'), `${block}: tab outside a tablist`);
    }
  }
});

test("re-rendering a tree keeps form labels linked to their controls", () => {
  const tree = harness.parse(`root = Stack([FormControl("Name", Input("name", "Your name", "text"))])`);

  for (const pass of [1, 2]) {
    const document = new JSDOM(harness.renderTree(tree)).window.document;
    const label = document.querySelector("label[for]");
    const input = document.querySelector("input");
    assert.equal(label.getAttribute("for"), input.getAttribute("id"), `pass ${pass}`);
  }
});

test("rendering is deterministic apart from generated ids", () => {
  for (const [name, props] of showcase().fixtures) {
    const first = withoutGeneratedIds(renderIsolated(name, props));
    const second = withoutGeneratedIds(renderIsolated(name, props));
    assert.equal(second, first, `${name} rendered differently on a second pass`);
  }
});