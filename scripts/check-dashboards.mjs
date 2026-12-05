import { readdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { fileURLToPath } from "node:url";
import { createHarness } from "../test/harness.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const dashboardDir = join(root, "workbench", "dashboards");
const rendererFiles = ["shared.js", "layout.js", "content.js", "data.js", "cards.js", "charts.js", "forms.js", "buttons.js"];

async function rendererSource() {
  const parts = [];
  for (const file of rendererFiles) {
    parts.push(await readFile(join(root, "src", "renderers", file), "utf8"));
  }
  return parts.join("\n\n");
}

export async function checkDashboards() {
  const errors = [];
  const dashboards = [];
  const seen = new Set();

  let files = [];
  try {
    files = (await readdir(dashboardDir)).filter(file => file.endsWith(".mjs")).sort();
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  let harness = null;
  if (files.length) {
    const manifest = JSON.parse(await readFile(join(root, "pack.json"), "utf8"));
    harness = createHarness(manifest, await rendererSource());
  }

  for (const file of files) {
    const where = `workbench/dashboards/${file}`;
    let dashboard;
    try {
      const module = await import(pathToFileURL(join(dashboardDir, file)).href);
      dashboard = module.default;
    } catch (error) {
      errors.push(`${where}: failed to load: ${error.message}`);
      continue;
    }

    if (!dashboard || typeof dashboard !== "object") {
      errors.push(`${where}: default export must be an object`);
      continue;
    }
    if (!dashboard.id || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(dashboard.id)) {
      errors.push(`${where}: id must be lowercase kebab-case`);
      continue;
    }
    if (seen.has(dashboard.id)) {
      errors.push(`${where}: duplicate id "${dashboard.id}"`);
      continue;
    }
    seen.add(dashboard.id);
    if (!dashboard.name || typeof dashboard.name !== "string") {
      errors.push(`${where}: name is required`);
      continue;
    }
    if (!dashboard.description || typeof dashboard.description !== "string") {
      errors.push(`${where}: description is required`);
      continue;
    }
    if (typeof dashboard.program !== "string" || !dashboard.program.trim().startsWith("root =")) {
      errors.push(`${where}: program must start with "root ="`);
      continue;
    }

    try {
      if (harness) {
        harness.parse(dashboard.program);
        const markup = harness.render(dashboard.program);
        if (markup.includes("janus-openui-missing")) {
          errors.push(`${where}: program uses a component with no renderer`);
        }
      }
    } catch (error) {
      errors.push(`${where}: ${error.message}`);
      continue;
    }

    dashboards.push({
      id: dashboard.id,
      name: dashboard.name,
      description: dashboard.description,
      program: dashboard.program,
      file
    });
  }

  return { dashboards, errors };
}

if (process.argv[1] && process.argv[1].endsWith("check-dashboards.mjs")) {
  const { dashboards, errors } = await checkDashboards();
  if (errors.length) {
    for (const error of errors) console.error(`✖ ${error}`);
    process.exit(1);
  }
  console.log(`ok: ${dashboards.length} dashboard${dashboards.length === 1 ? "" : "s"}`);
}
