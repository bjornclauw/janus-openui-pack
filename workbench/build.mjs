import { build } from "esbuild";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as icons from "lucide-react";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

const ICON_NAMES = {
  star: "Star",
  clock: "Clock",
  users: "Users",
  "circle-check": "CircleCheck",
  "circle-alert": "CircleAlert",
  "circle-x": "CircleX",
  "triangle-alert": "TriangleAlert",
  calendar: "Calendar",
  tag: "Tag",
  "arrow-up": "ArrowUp",
  "arrow-down": "ArrowDown",
  "trending-up": "TrendingUp",
  "trending-down": "TrendingDown"
};

function iconSymbol(name) {
  if (ICON_NAMES[name]) return ICON_NAMES[name];
  return String(name)
    .split(/[-_]/)
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

function usedIconNames() {
  const names = new Set(Object.keys(ICON_NAMES));
  const sources = [];
  try {
    for (const file of readdirSync(join(here, "dashboards"))) {
      if (file.endsWith(".mjs")) sources.push(readFileSync(join(here, "dashboards", file), "utf8"));
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  try {
    sources.push(readFileSync(join(here, "fixtures.json"), "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  try {
    sources.push(readFileSync(join(root, "examples", "component-showcase.md"), "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  for (const source of sources) {
    for (const match of source.matchAll(/Icon\(\s*"([^"]+)"/g)) names.add(match[1]);
  }
  return names;
}

function writeIconMap() {
  mkdirSync(join(here, "dist"), { recursive: true });
  const map = {};
  const missing = [];
  for (const name of usedIconNames()) {
    const Icon = icons[iconSymbol(name)];
    if (!Icon) {
      missing.push(name);
      continue;
    }
    map[name] = renderToStaticMarkup(createElement(Icon, {
      size: "1em",
      strokeWidth: 2,
      "aria-hidden": true
    }));
  }
  if (missing.length) console.warn(`Unresolved icons: ${missing.join(", ")}`);
  writeFileSync(join(here, "dist", "icons.json"), JSON.stringify(map));
}

export async function buildReactPane() {
  writeIconMap();
  await build({
    absWorkingDir: root,
    entryPoints: [join(here, "react-pane.jsx")],
    bundle: true,
    format: "iife",
    platform: "browser",
    target: ["es2020"],
    outfile: join(here, "dist", "react-pane.js"),
    loader: { ".js": "jsx", ".jsx": "jsx" },
    // Production keeps the OpenUI devtools overlay out of the pane.
    define: { "process.env.NODE_ENV": '"production"' },
    sourcemap: true,
    logLevel: "silent"
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  buildReactPane()
    .then(() => console.log("Built workbench/dist/react-pane.js"))
    .catch(error => {
      console.error(error);
      process.exit(1);
    });
}
