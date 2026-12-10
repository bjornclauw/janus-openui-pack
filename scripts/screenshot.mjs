// Render a program to a PNG with the real Janus runtime and this pack (variables, queries and config work).
//   JANUS_REPO=../obsidian-janus npm run screenshot -- examples/preview.openui out.png [--config "key: value"]
// `npm run preview` prints the markup from a mock runtime and leaves variables unresolved;
// use this when you want to see what a note shows.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [program, out, ...rest] = process.argv.slice(2);
const janus = process.env.JANUS_REPO;
if (!program || !out || !janus) {
  console.error("Usage: JANUS_REPO=<obsidian-janus checkout with npm ci> npm run screenshot -- <program.openui> <out.png> [--config \"key: value\"]");
  process.exit(2);
}
const run = spawnSync(process.execPath, [
  path.join(path.resolve(janus), "scripts", "openui-preview.mjs"),
  "--program", path.resolve(program), "--pack", root, "--out", path.resolve(out), ...rest
], { cwd: path.resolve(janus), stdio: "inherit" });
process.exit(run.status ?? 1);
