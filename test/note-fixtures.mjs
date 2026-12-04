// Shared helpers for the showcase note. Used by the coverage test and the note check script.
// The showcase is the only hand-written fixture set: every component appears in a real program
// there, so the tests derive per-component props from it instead of duplicating 82 programs.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

export const showcasePath = join(root, "examples/component-showcase.md");

/** Split a note into the OpenUI programs of its `janus` blocks, without the `@openui` line. */
export function extractBlocks(markdown) {
  return [...markdown.matchAll(/```janus\r?\n([\s\S]*?)```/g)]
    .map(match => match[1])
    .filter(source => /^\s*@openui\b/.test(source))
    .map(source => source.replace(/^\s*@openui[^\n]*\r?\n/, ""));
}

export function readShowcaseBlocks(path = showcasePath) {
  return extractBlocks(readFileSync(path, "utf8"));
}

/**
 * Visit every element node in a parsed tree. Parsed nodes carry `typeName`; prop values that
 * merely have a `type` field (an editable-table column, for example) are not nodes.
 */
export function walkNodes(value, visit) {
  if (value === null || value === undefined) return;
  if (Array.isArray(value)) {
    for (const item of value) walkNodes(item, visit);
    return;
  }
  if (typeof value !== "object") return;

  if (typeof value.typeName === "string") visit(value.typeName, value.props ?? {}, value);
  for (const child of Object.values(value)) walkNodes(child, visit);
}

/** Every component name used in a parsed tree. */
export function componentNames(tree) {
  const names = new Set();
  walkNodes(tree, name => names.add(name));
  return names;
}

/** The first props object seen for each component in a parsed tree. */
export function firstPropsByComponent(tree) {
  const props = new Map();
  walkNodes(tree, (name, nodeProps) => {
    if (!props.has(name)) props.set(name, nodeProps);
  });
  return props;
}
