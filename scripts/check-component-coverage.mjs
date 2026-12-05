import { readdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createParser } from "@openuidev/lang-core";
import { librarySchema } from "../test/harness.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const dashboardDir = join(root, "workbench", "dashboards");

function collectTypes(value, names) {
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) {
    value.forEach(item => collectTypes(item, names));
    return;
  }
  if (typeof value.typeName === "string") names.add(value.typeName);
  for (const child of Object.values(value)) collectTypes(child, names);
}

export async function componentCoverage() {
  const manifest = JSON.parse(await readFile(join(root, "pack.json"), "utf8"));
  const parser = createParser(librarySchema(manifest), manifest.root);
  const files = (await readdir(dashboardDir)).filter(file => file.endsWith(".mjs")).sort();
  const used = new Set();
  const perFile = {};

  for (const file of files) {
    const module = await import(pathToFileURL(join(dashboardDir, file)).href);
    const parsed = parser.parse(module.default.program);
    const names = new Set();
    collectTypes(parsed.root, names);
    perFile[file] = [...names].sort();
    for (const name of names) used.add(name);
  }

  const all = Object.keys(manifest.components).sort();
  return { all, used: [...used].sort(), missing: all.filter(name => !used.has(name)), perFile };
}

if (process.argv[1] && process.argv[1].endsWith("check-component-coverage.mjs")) {
  const { all, used, missing, perFile } = await componentCoverage();
  if (missing.length) {
    console.error(`✖ missing ${missing.length}/${all.length} components: ${missing.join(", ")}`);
    process.exit(1);
  }
  console.log(`ok: all ${all.length} components appear across ${Object.keys(perFile).length} scenes`);
}
