import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHarness } from "../test/harness.mjs";
import { createOpenUiMock } from "../contract/mock.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const allFiles = ["layout.js", "content.js", "data.js", "cards.js", "charts.js", "forms.js", "buttons.js"];

const args = process.argv.slice(2);
const groups = [];
const programArgs = [];
let programFile = null;
for (let index = 0; index < args.length; index += 1) {
  if (args[index] === "--group" && args[index + 1]) {
    groups.push(args[index + 1]);
    index += 1;
  } else if (args[index] === "--file" && args[index + 1]) {
    programFile = args[index + 1];
    index += 1;
  } else {
    programArgs.push(args[index]);
  }
}

const files = ["shared.js", ...(groups.length ? groups : allFiles)];
const manifest = JSON.parse(await readFile(join(root, "pack.json"), "utf8"));
const sources = [];
for (const file of files) {
  sources.push(await readFile(join(root, "src", "renderers", file), "utf8"));
}

// Preview renders through the contract mock: contract controls are inert without a runtime.
const harness = createHarness(manifest, sources.join("\n\n"), { openui: createOpenUiMock() });
const program = programFile
  ? await readFile(programFile, "utf8")
  : programArgs.join(" ") || `root = Stack([
    Card([
      CardHeader("Preview"),
      TextContent("Render a program against the current source modules."),
      MetricIndicatorInline("42", "items")
    ])
  ])`;

console.log(harness.render(program));
