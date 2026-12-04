// Generates one valid OpenUI program per component from pack.json.
// Run `npm run fixtures`; `npm run fixtures:check` fails when the committed file is stale.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createParser } from "@openuidev/lang-core";
import { librarySchema, nodeTypeName } from "../test/harness.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

// Data containers only make sense inside a parent component.
export const DATA_ONLY = new Set([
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
  "StepsItem",
  "ListItem",
  "SnippetCardItem",
  "OverviewCardItem",
  "ContextCardItem",
  "CompositeCardItem",
  "VisualCardItem"
]);

function title(key) {
  return key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, character => character.toUpperCase());
}

function stringValue(component, key, spec) {
  if (Array.isArray(spec.enum) && spec.enum.length) return JSON.stringify(spec.enum[0]);
  const lower = key.toLowerCase();
  if (lower.endsWith("src") || lower.endsWith("url")) return JSON.stringify("https://picsum.photos/seed/janus/480/240");
  if (lower === "language") return JSON.stringify("js");
  if (lower === "codestring") return JSON.stringify("const answer = 42;");
  if (lower === "textmarkdown") return JSON.stringify("Sample **markdown** text.");
  if (lower.endsWith("alt")) return JSON.stringify("Sample image");
  if (component === "Icon" && lower === "name") return JSON.stringify("star");
  if (lower === "name") return JSON.stringify("sample");
  if (lower === "key") return JSON.stringify("name");
  if (lower === "id") return JSON.stringify("1");
  if (lower === "header") return JSON.stringify("Name");
  if (lower === "label") return JSON.stringify("Label");
  if (lower === "title") return JSON.stringify("Title");
  if (lower === "pattern") return JSON.stringify(".*");
  if (lower === "placeholder") return JSON.stringify("Sample text");
  if (lower === "value" && /Metric/.test(component)) return JSON.stringify("42");
  if (lower === "value") return JSON.stringify("Sample value");
  return JSON.stringify(title(key) + " sample");
}

function numberValue(key, spec) {
  if (key === "min") return spec.minimum ?? 0;
  if (key === "max") return spec.maximum ?? 100;
  if (key === "step") return 1;
  if (key === "rows") return 3;
  if (key === "width") return 120;
  if (key === "height") return 240;
  if (key === "x") return 1;
  if (key === "y") return 2;
  return 12;
}

function refName(spec) {
  return spec.$ref ? spec.$ref.split("/").pop() : null;
}

function isSimple(spec) {
  if (!spec || typeof spec !== "object" || spec.$ref || spec.anyOf || spec.oneOf) return false;
  if (spec.type === "string" || spec.type === "number" || spec.type === "boolean") return true;
  if (spec.type === "array" && isSimple(spec.items)) return true;
  return false;
}

function valueFor(manifest, component, key, spec, depth) {
  if (!spec || typeof spec !== "object" || Object.keys(spec).length === 0) {
    if (key === "data") return '["Alpha", "Beta"]';
    if (key === "value") return JSON.stringify("2026-12-04");
    return JSON.stringify("Sample");
  }

  if (spec.$ref) {
    const name = refName(spec);
    if (name === "ActionExpression") return "null";
    return nodeFor(manifest, name, depth + 1);
  }

  if (spec.anyOf || spec.oneOf) {
    const branches = spec.anyOf || spec.oneOf;
    const preferred = branches.find(branch => branch.type === "string" && /title|text|label/.test(key))
      || branches.find(branch => branch.$ref)
      || branches.find(branch => branch.type === "string")
      || branches[0];
    return valueFor(manifest, component, key, preferred, depth);
  }

  if (spec.type === "string") return stringValue(component, key, spec);
  if (spec.type === "number") return String(numberValue(key, spec));
  if (spec.type === "boolean") return "true";
  if (spec.type === "array") return arrayFor(manifest, component, key, spec.items, depth);
  if (spec.type === "object") return objectFor(manifest, component, spec, depth);
  return JSON.stringify("Sample");
}

function arrayFor(manifest, component, key, items, depth) {
  if (!items || typeof items !== "object" || Object.keys(items).length === 0) {
    return key === "children" ? `[${nodeFor(manifest, "TextContent", depth + 1)}]` : '["Alpha", "Beta"]';
  }

  if (items.$ref) {
    const name = refName(items);
    if (name === "ActionExpression") return "[]";
    return `[${nodeFor(manifest, name, depth + 1, { component, key })}]`;
  }

  if (items.anyOf || items.oneOf) {
    const branches = items.anyOf || items.oneOf;
    const preferred = branches.find(branch => branch.$ref) || branches[0];
    return `[${valueFor(manifest, component, key, preferred, depth)}]`;
  }

  if (items.type === "array") {
    return `[[${nodeFor(manifest, "TextContent", depth + 1)}]]`;
  }

  const types = Array.isArray(items.type) ? items.type : [items.type];
  if (types.includes("string") || types.includes("number")) {
    if (key === "labels" && component === "RadarChart") return '["Speed", "Quality", "Cost", "Risk"]';
    if (key === "labels") return '["Mon", "Tue"]';
    if (key === "tags") return '["Open", "Planned"]';
    if (component === "Slider" && (key === "value" || key === "defaultValue")) return "[12]";
    if (component === "EditableTable" && key === "values") return '["Alpha", "Beta"]';
    if (types.includes("number")) return "[12, 10]";
    return '["Alpha", "Beta"]';
  }

  if (items.properties || items.required) return `[${objectFor(manifest, component, items, depth)}]`;
  return '["Alpha", "Beta"]';
}

function objectFor(manifest, component, spec, depth) {
  const props = spec.properties || {};
  const required = spec.required || [];
  const parts = [];
  for (const [key, child] of Object.entries(props)) {
    if (required.includes(key) || isSimple(child)) {
      parts.push(`${key}: ${valueFor(manifest, component, key, child, depth)}`);
    }
  }
  return parts.length ? `{ ${parts.join(", ")} }` : "{}";
}

function nodeFor(manifest, name, depth, hint = null) {
  const component = manifest.components[name];
  if (!component || depth > 4) return `TextContent(${JSON.stringify("Sample text")})`;

  const props = component.props.properties || {};
  const required = component.props.required || [];
  const args = [];

  for (const [key, spec] of Object.entries(props)) {
    if (required.includes(key) || isSimple(spec)) {
      args.push(valueFor(manifest, name, key, spec, depth));
    } else {
      args.push("null");
    }
  }

  // A radar needs one value per axis; the generic series generator makes two.
  if (name === "Series" && hint && hint.component === "RadarChart") {
    const index = Object.keys(props).indexOf("values");
    if (index >= 0) args[index] = "[12, 10, 8, 6]";
  }

  while (args.length && args[args.length - 1] === "null") args.pop();
  return `${name}(${args.join(", ")})`;
}

function collectTypes(value, names = new Set()) {
  if (value === null || value === undefined) return names;
  if (Array.isArray(value)) {
    for (const item of value) collectTypes(item, names);
    return names;
  }
  if (typeof value !== "object") return names;
  const typeName = nodeTypeName(value);
  if (typeName) names.add(typeName);
  for (const child of Object.values(value)) collectTypes(child, names);
  return names;
}

function refsIn(spec, names) {
  if (!spec || typeof spec !== "object") return;
  if (spec.$ref) names.add(refName(spec));
  for (const key of ["items", "anyOf", "oneOf"]) {
    const value = spec[key];
    if (Array.isArray(value)) value.forEach(item => refsIn(item, names));
    else if (value) refsIn(value, names);
  }
}

function parentCandidates(manifest) {
  const candidates = new Map();
  for (const [parentName, component] of Object.entries(manifest.components)) {
    const required = component.props.required || [];
    for (const [key, spec] of Object.entries(component.props.properties || {})) {
      const refs = new Set();
      refsIn(spec, refs);
      for (const ref of refs) {
        if (!DATA_ONLY.has(ref) || ref === parentName) continue;
        if (!candidates.has(ref)) candidates.set(ref, []);
        candidates.get(ref).push({ parent: parentName, required: required.includes(key) });
      }
    }
  }
  for (const list of candidates.values()) {
    list.sort((a, b) => Number(b.required) - Number(a.required) || a.parent.localeCompare(b.parent));
  }
  return candidates;
}

function renderableParent(name, candidates) {
  let current = candidates.get(name)?.[0]?.parent;
  const seen = new Set();
  while (current && DATA_ONLY.has(current) && !seen.has(current)) {
    seen.add(current);
    current = candidates.get(current)?.[0]?.parent;
  }
  return current && !DATA_ONLY.has(current) ? current : null;
}

export function buildFixtures(manifest) {
  const parser = createParser(librarySchema(manifest), manifest.root);
  const candidates = parentCandidates(manifest);
  const programs = {};
  const contexts = {};

  for (const name of Object.keys(manifest.components)) {
    let program = `root = Stack([${nodeFor(manifest, name, 0)}])`;

    if (DATA_ONLY.has(name)) {
      const parent = renderableParent(name, candidates);
      if (parent) {
        const wrapped = `root = Stack([${nodeFor(manifest, parent, 0)}])`;
        const types = collectTypes(parser.parse(wrapped).root);
        if (types.has(name)) {
          program = wrapped;
          contexts[name] = parent;
        }
      }
    }

    programs[name] = program;
  }

  return {
    source: manifest.source,
    programs,
    contexts
  };
}

export function fixturesJson(fixtures) {
  return JSON.stringify(fixtures, null, 2) + "\n";
}

const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;

if (isMain) {
  const manifest = JSON.parse(readFileSync(join(root, "pack.json"), "utf8"));
  const fixtures = buildFixtures(manifest);
  const text = fixturesJson(fixtures);
  const path = join(root, "workbench", "fixtures.json");

  if (process.argv.includes("--check")) {
    let current = "";
    try {
      current = readFileSync(path, "utf8");
    } catch {
      // Missing file falls through to the stale message.
    }
    if (current !== text) {
      console.error("workbench/fixtures.json is stale. Run `npm run fixtures`.");
      process.exit(1);
    }
    console.log("Workbench fixtures are up to date.");
  } else {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
    console.log(`Wrote workbench/fixtures.json (${Object.keys(fixtures.programs).length} programs).`);
  }
}
