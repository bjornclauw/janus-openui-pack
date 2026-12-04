import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { compare, snapshot } from "../workbench/compare.js";

function documentFor(markup) {
  return new JSDOM(`<!doctype html><html><body>${markup}</body></html>`).window.document;
}

test("snapshot ignores hidden icons and hidden content", () => {
  const result = snapshot(documentFor(`
    <button>Save <span aria-hidden="true">▸</span></button>
    <div hidden>Hidden panel</div>
    <span>Visible</span>
  `));

  assert.equal(result.text, "Save Visible");
  assert.equal(result.controls.length, 1);
  assert.equal(result.controls[0].name, "Save");
});

test("compare matches equivalent structure with different markup", () => {
  const react = snapshot(documentFor(`<div class="a"><button>Save</button><span>Hello</span></div>`));
  const pack = snapshot(documentFor(`<section><button class="b">Save</button><p>Hello</p></section>`));
  assert.equal(compare(react, pack).status, "match");
});

test("compare reports a control that only one side renders", () => {
  const result = compare(
    snapshot(documentFor(`<button>Save</button>`)),
    snapshot(documentFor(`<span>Save</span>`))
  );

  assert.equal(result.status, "diff");
  assert.ok(result.differences.some(difference => difference.label.includes("only in React")));
});

test("compare reports a text difference", () => {
  const result = compare(
    snapshot(documentFor(`<p>One</p>`)),
    snapshot(documentFor(`<p>Two</p>`))
  );

  assert.equal(result.status, "diff");
  assert.ok(result.differences.some(difference => difference.label === "Visible text"));
});

test("choice controls compare their displayed value, not their markup", () => {
  const react = snapshot(documentFor(`<button role="combobox">Label</button>`));
  const pack = snapshot(documentFor(`<select><option selected>Label</option></select>`));
  assert.equal(compare(react, pack).status, "match");
});
