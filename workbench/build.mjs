import { build } from "esbuild";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

export async function buildReactPane() {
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
