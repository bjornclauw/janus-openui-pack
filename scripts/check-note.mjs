import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHarness } from "../test/harness.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const notePath = process.argv[2];
if (!notePath) {
  console.error("Usage: node scripts/check-note.mjs <note.md>");
  process.exit(1);
}

const manifest = JSON.parse(await readFile(join(root, "pack.json"), "utf8"));
const renderSource = await readFile(join(root, "render.js"), "utf8");
const harness = createHarness(manifest, renderSource);

const markdown = await readFile(notePath, "utf8");
const blocks = [...markdown.matchAll(/```janus\r?\n([\s\S]*?)```/g)]
  .map(match => match[1])
  .filter(source => /^\s*@openui\b/.test(source));

if (!blocks.length) {
  console.error("No @openui blocks found.");
  process.exit(1);
}

function componentNames(value, names = new Set()) {
  if (value === null || value === undefined) return names;
  if (Array.isArray(value)) {
    for (const item of value) componentNames(item, names);
    return names;
  }
  if (typeof value !== "object") return names;
  const typeName = value.typeName ?? (value.type !== "element" ? value.type : undefined);
  if (typeName) names.add(typeName);
  for (const child of Object.values(value)) componentNames(child, names);
  return names;
}

const seen = new Set();
let failed = false;
for (const [index, source] of blocks.entries()) {
  const program = source.replace(/^\s*@openui[^\n]*\r?\n/, "");
  try {
    const tree = harness.parse(program);
    for (const name of componentNames(tree)) seen.add(name);
    const markup = harness.renderTree(tree);
    if (markup.includes("janus-openui-missing")) {
      console.error(`Block ${index + 1}: rendered a missing-component placeholder.`);
      failed = true;
    } else {
      console.log(`Block ${index + 1}: ok (${componentNames(tree).size} component types)`);
    }
  } catch (error) {
    console.error(`Block ${index + 1}: ${error.message}`);
    failed = true;
  }
}

const missing = Object.keys(manifest.components).filter(name => !seen.has(name));
if (missing.length) {
  console.error(`Missing from the note: ${missing.join(", ")}`);
  failed = true;
} else {
  console.log(`All ${Object.keys(manifest.components).length} components appear in the note.`);
}

if (failed) process.exit(1);
