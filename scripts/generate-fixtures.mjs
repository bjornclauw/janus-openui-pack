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

const CHART_COMPONENTS = new Set([
  "BarChart",
  "LineChart",
  "AreaChart",
  "RadarChart",
  "HorizontalBarChart",
  "PieChart",
  "RadialChart",
  "SingleStackedBarChart"
]);

// Representative child components, in the order we prefer them inside a container.
const CHILD_ORDER = [
  "CardHeader",
  "TextContent",
  "Text",
  "MetricIndicatorInline",
  "TagBlock",
  "ImageBlock",
  "Callout",
  "Table",
  "Buttons",
  "IconText",
  "BoldText",
  "ImageText",
  "Image"
];

let repeat = 1;

const CHART_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Holiday"];
const SERIES_VALUES = [
  [12, 10, 14, 8, 11, 13, 9, 12],
  [8, 14, 10, 12, 9, 11, 13, 10],
  [10, 8, 12, 14, 13, 9, 11, 7]
];

function title(key) {
  return key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, character => character.toUpperCase());
}

function suffix(variant) {
  return variant > 1 ? ` ${variant}` : "";
}

function refName(spec) {
  return spec && spec.$ref ? spec.$ref.split("/").pop() : null;
}

// Optional complex props are filled too, so components get realistic content instead of null.
function fillable(spec) {
  if (!spec || typeof spec !== "object") return false;
  if (spec.$ref) return refName(spec) !== "ActionExpression";
  if (spec.anyOf || spec.oneOf) {
    const branches = spec.anyOf || spec.oneOf;
    return !branches.every(branch => refName(branch) === "ActionExpression");
  }
  if (spec.type === "object") return Boolean(spec.properties && Object.keys(spec.properties).length);
  return true;
}

function omitted(component, key, spec) {
  if (key === "rules") return true;
  // DatePicker.value is an untyped runtime value; the React component expects a Date object.
  if (component === "DatePicker" && key === "value") return true;
  return key === "action" && refName(spec) === "ActionExpression";
}

// Optional flex-layout props keep the component's own defaults. Filling them with the
// first enum value or `true` makes a Card a single row with wrapping.
const LAYOUT_KEYS = new Set(["direction", "gap", "align", "justify", "wrap"]);

function usesDefault(key) {
  return LAYOUT_KEYS.has(key);
}

// How many entries an array prop gets. Node arrays repeat; primitives match their meaning.
function countFor(component, key) {
  if (component === "EditableTable") {
    if (key === "columns") return 6;
    if (key === "data") return 5;
    if (key === "values") return 6;
  }
  if (component === "ImageGallery" && key === "images") return 8;
  if ((component === "VisualCardBlock" || component === "ContextCardBlock") && key === "items") return 8;
  if (component === "Carousel" && key === "children") return 5;
  if ((component === "Accordion" || component === "Tabs" || component === "Steps" ||
    component === "Chips" || component === "OptionCards" || component === "CheckBoxGroup" ||
    component === "RadioGroup" || component === "Select" || component === "SwitchGroup" ||
    component === "ListBlock" || component === "EntityList" || component === "CompositeCardBlock" ||
    component === "OverviewCardBlock" || component === "SnippetCardBlock" ||
    component === "VisualCardBlock" || component === "ContextCardBlock") && key === "items") return 8;
  if (key === "labels") return CHART_LABELS.length;
  if (key === "series" || key === "datasets") return 2;
  if (key === "points") return 3;
  if (key === "values" && (component === "Series" || CHART_COMPONENTS.has(component))) return CHART_LABELS.length;
  if (key === "columns") return component === "Table" ? 6 : 3;
  if (key === "buttons") return 6;
  if (key === "fields") return 4;
  if (key === "content" || key === "body") return 2;
  if (key === "items" || key === "children" || key === "rows" || key === "images") return 3;
  if (key === "tags") return 3;
  return 2;
}

function isChildArray(items) {
  if (!items || typeof items !== "object") return false;
  if (items.$ref) return refName(items) !== "ActionExpression";
  if (items.anyOf || items.oneOf) {
    const branches = items.anyOf || items.oneOf;
    return branches.every(branch => branch.$ref && refName(branch) !== "ActionExpression");
  }
  if (items.type === "array") return true;
  if (items.properties || items.required) return true;
  return false;
}

function stringValue(component, key, spec, variant) {
  if (Array.isArray(spec.enum) && spec.enum.length) return JSON.stringify(spec.enum[0]);
  const lower = key.toLowerCase();
  if (lower.endsWith("src") || lower.endsWith("url")) {
    return JSON.stringify(`https://picsum.photos/seed/janus-${variant}/480/240`);
  }
  if (lower === "language") return JSON.stringify("js");
  if (lower === "codestring") return JSON.stringify("const answer = 42;");
  if (lower === "textmarkdown") return JSON.stringify("Sample **markdown** text.");
  if (lower.endsWith("alt")) return JSON.stringify(`Sample image${suffix(variant)}`);
  if (component === "Icon" && lower === "name") return JSON.stringify("star");
  if (component === "Series" && lower === "category") return JSON.stringify(`Series${suffix(variant)}`);
  if (component === "ScatterSeries" && lower === "name") return JSON.stringify(`Series${suffix(variant)}`);
  // Field names must be unique per component so the bench's shared state store
  // does not leak a value from one component into the next during a scan.
  if (lower === "name") return JSON.stringify(`sample${component}${variant > 1 ? `-${variant}` : ""}`);
  if (lower === "key") return JSON.stringify(variant > 1 ? `name${variant}` : "name");
  if (lower === "id") return JSON.stringify(String(variant));
  if (lower === "header") return JSON.stringify(`Header${suffix(variant)}`);
  if (lower === "label") return JSON.stringify(`Label${suffix(variant)}`);
  if (lower === "title") return JSON.stringify(`Title${suffix(variant)}`);
  if (lower === "trigger") return JSON.stringify(`Section${suffix(variant)}`);
  if (lower === "pattern") return JSON.stringify(".*");
  if (lower === "placeholder") return JSON.stringify("Sample text");
  if (lower === "defaultvalue") return JSON.stringify("Value");
  if (lower === "value" && /Metric/.test(component)) return JSON.stringify(String(40 + variant * 2));
  if (lower === "value") return JSON.stringify(`Value${suffix(variant)}`);
  if (lower === "text") return JSON.stringify(`Text sample${suffix(variant)}`);
  if (lower === "subtitle") return JSON.stringify(`Subtitle sample${suffix(variant)}`);
  if (lower === "description") return JSON.stringify(`Description sample${suffix(variant)}`);
  return JSON.stringify(`${title(key)} sample${suffix(variant)}`);
}

function numberValue(key, spec, variant) {
  if (key === "min") return spec.minimum ?? 0;
  if (key === "max") return spec.maximum ?? 100;
  if (key === "step") return 1;
  if (key === "rows") return 3;
  if (key === "width") return 120;
  if (key === "height") return 240;
  if (key === "x") return variant;
  if (key === "imageSize") return 48;
  if (key === "y") return variant * 2;
  if (key === "z") return 10 + variant * 5;
  return 12;
}

function simpleArray(component, key, itemSpec, count, variant) {
  if (key === "labels") return JSON.stringify(CHART_LABELS.slice(0, count));
  if (key === "tags") return JSON.stringify(["Open", "Planned", "Done"].slice(0, count));
  if (key === "values" && (component === "Series" || CHART_COMPONENTS.has(component))) {
    return JSON.stringify(SERIES_VALUES[(variant - 1) % SERIES_VALUES.length].slice(0, count));
  }
  if (component === "Slider" && (key === "value" || key === "defaultValue")) return "[12]";
  if (component === "EditableTable" && key === "values") {
    return JSON.stringify(Array.from({ length: count }, (_, index) => `Value ${index + 1}`));
  }
  const types = Array.isArray(itemSpec.type) ? itemSpec.type : [itemSpec.type];
  if (types.includes("number")) {
    return JSON.stringify(Array.from({ length: count }, (_, index) => numberValue(key, itemSpec, index + 1)));
  }
  return JSON.stringify(Array.from({ length: count }, (_, index) => `Item ${index + 1}`));
}

function valueFor(manifest, component, key, spec, depth, variant = 1, hint = {}) {
  if (!spec || typeof spec !== "object" || Object.keys(spec).length === 0) {
    if (key === "data") {
      return variant > 1 ? JSON.stringify([`Alpha ${variant}`, `Beta ${variant}`]) : '["Alpha", "Beta"]';
    }
    if (key === "value") return JSON.stringify("2026-12-04");
    return JSON.stringify("Sample");
  }

  if (spec.$ref) {
    const name = refName(spec);
    if (name === "ActionExpression") return "null";
    return nodeFor(manifest, name, depth + 1, { ...hint, variant, parent: component, key });
  }

  if (spec.anyOf || spec.oneOf) {
    const branches = spec.anyOf || spec.oneOf;
    const preferred = branches.find(branch => branch.type === "string" && /title|text|label/.test(key))
      || branches.find(branch => branch.$ref && refName(branch) !== "ActionExpression")
      || branches.find(branch => branch.type === "string")
      || branches[0];
    return valueFor(manifest, component, key, preferred, depth, variant, hint);
  }

  if (Array.isArray(spec.type)) {
    if (spec.type.includes("number")) return String(numberValue(key, spec, variant));
    if (spec.type.includes("string")) return JSON.stringify(`Value${suffix(variant)}`);
    return "null";
  }

  if (spec.type === "string") return stringValue(component, key, spec, variant);
  if (spec.type === "number") return String(numberValue(key, spec, variant));
  if (spec.type === "boolean") return "true";
  if (spec.type === "array") return arrayFor(manifest, component, key, spec.items, depth, variant, hint);
  if (spec.type === "object") return objectFor(manifest, component, spec, depth, variant);
  return JSON.stringify("Sample");
}

function arrayFor(manifest, component, key, items, depth, variant = 1, hint = {}) {
  // An item fixture shows one instance inside its block; the block fixture repeats them.
  const focus = items && items.$ref && hint.single && hint.single.has(refName(items));
  const count = focus ? 1 : countFor(component, key) * (isChildArray(items) ? repeat : 1);

  if (!items || typeof items !== "object" || Object.keys(items).length === 0) {
    if (key === "children") {
      return `[${Array.from({ length: count }, (_, index) => nodeFor(manifest, "TextContent", depth + 1, { ...hint, variant: variant + index })).join(", ")}]`;
    }
    return '["Alpha", "Beta"]';
  }

  if (items.$ref) {
    const name = refName(items);
    if (name === "ActionExpression") return "[]";
    return `[${Array.from({ length: count }, (_, index) => nodeFor(manifest, name, depth + 1, { ...hint, variant: variant + index, parent: component, key })).join(", ")}]`;
  }

  if (items.anyOf || items.oneOf) {
    const branches = items.anyOf || items.oneOf;
    if (branches.every(branch => branch.$ref)) {
      return `[${childNodes(manifest, component, key, branches, depth, count, variant, hint)}]`;
    }
    const preferred = branches.find(branch => branch.type === "string") || branches[0];
    return simpleArray(component, key, preferred, count, variant);
  }

  // Nested arrays are carousel slides: several slides, each with a couple of blocks.
  if (items.type === "array") {
    const slides = Math.max(2, count);
    const perSlide = countFor(component, "content");
    const inner = items.items || {};
    const out = [];
    for (let index = 0; index < slides; index += 1) {
      const slideVariant = variant + index;
      if (inner.anyOf || inner.oneOf) {
        out.push(`[${childNodes(manifest, component, "content", inner.anyOf || inner.oneOf, depth + 1, perSlide, slideVariant, hint)}]`);
      } else if (inner.$ref) {
        out.push(`[${nodeFor(manifest, refName(inner), depth + 1, { ...hint, variant: slideVariant })}]`);
      } else {
        out.push(`[${nodeFor(manifest, "TextContent", depth + 1, { ...hint, variant: slideVariant })}]`);
      }
    }
    return `[${out.join(", ")}]`;
  }

  if (items.properties || items.required) {
    const objects = Array.from({ length: count }, (_, index) =>
      objectFor(manifest, component, items, depth, variant + index));
    return `[${objects.join(", ")}]`;
  }

  return simpleArray(component, key, items, count, variant);
}

// Pick representative children from a union instead of only the first option.
function childNodes(manifest, component, key, branches, depth, count, variant, hint = {}) {
  const names = branches.map(branch => refName(branch)).filter(Boolean);
  const ordered = [];
  for (const preferred of CHILD_ORDER) {
    if (ordered.length >= count) break;
    if (names.includes(preferred)) ordered.push(preferred);
  }
  const fallback = names.includes("TextContent") ? "TextContent" : names.includes("Text") ? "Text" : names[0];
  while (ordered.length < count) ordered.push(fallback);
  return ordered
    .map((name, index) => nodeFor(manifest, name, depth + 1, { ...hint, variant: variant + index, parent: component, key }))
    .join(", ");
}

function objectFor(manifest, component, spec, depth, variant) {
  const props = spec.properties || {};
  const required = spec.required || [];
  const parts = [];
  for (const [key, child] of Object.entries(props)) {
    if (!required.includes(key) && (omitted(component, key, child) || !fillable(child) || usesDefault(key))) continue;
    parts.push(`${key}: ${valueFor(manifest, component, key, child, depth, variant)}`);
  }
  return parts.length ? `{ ${parts.join(", ")} }` : "{}";
}

function nodeFor(manifest, name, depth, hint = {}) {
  const component = manifest.components[name];
  if (!component || depth > 4) return `TextContent(${JSON.stringify("Sample text")})`;

  const props = component.props.properties || {};
  const required = component.props.required || [];
  const variant = hint.variant ?? 1;
  const args = [];

  for (const [key, spec] of Object.entries(props)) {
    if (!required.includes(key) && (omitted(name, key, spec) || !fillable(spec) || usesDefault(key))) {
      args.push("null");
      continue;
    }
    args.push(valueFor(manifest, name, key, spec, depth, variant, hint));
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

// Data-only ancestors between a component and the block that renders it.
// Their array props get one entry so an item fixture shows that item, not the whole block.
function dataOnlyPath(name, candidates) {
  const path = new Set([name]);
  let current = candidates.get(name)?.[0]?.parent;
  while (current && DATA_ONLY.has(current) && !path.has(current)) {
    path.add(current);
    current = candidates.get(current)?.[0]?.parent;
  }
  return path;
}

export function buildFixtures(manifest, options = {}) {
  repeat = Math.max(1, Math.min(3, Math.round(Number(options.repeat) || 1)));
  const parser = createParser(librarySchema(manifest), manifest.root);
  const candidates = parentCandidates(manifest);
  const programs = {};
  const contexts = {};

  for (const name of Object.keys(manifest.components)) {
    let program = `root = Stack([${nodeFor(manifest, name, 0)}])`;

    if (DATA_ONLY.has(name)) {
      const parent = renderableParent(name, candidates);
      if (parent) {
        const wrapped = `root = Stack([${nodeFor(manifest, parent, 0, { single: dataOnlyPath(name, candidates) })}])`;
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
