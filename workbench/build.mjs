import { build } from "esbuild";
import { mkdirSync, writeFileSync } from "node:fs";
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

function writeIconMap() {
  mkdirSync(join(here, "dist"), { recursive: true });
  const map = {};
  for (const [name, symbol] of Object.entries(ICON_NAMES)) {
    const Icon = icons[symbol];
    if (!Icon) continue;
    map[name] = renderToStaticMarkup(createElement(Icon, {
      size: "1em",
      strokeWidth: 2,
      "aria-hidden": true
    }));
  }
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
