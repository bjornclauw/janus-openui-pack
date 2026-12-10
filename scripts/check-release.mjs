// Fails when release metadata disagrees with itself, so a bad tag never becomes a release.
//   node scripts/check-release.mjs            checks the files
//   node scripts/check-release.mjs v1.0.1     also checks that the tag matches the version
import { readFileSync } from "node:fs";

const read = file => JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"));
const pkg = read("package.json");
const pack = read("pack.json");
// A branch name is not a tag: only trust the environment on tag builds.
const tag = process.argv[2] ?? (process.env.GITHUB_REF_TYPE === "tag" ? process.env.GITHUB_REF_NAME : "") ?? "";
const problems = [];

const semver = /^\d+\.\d+\.\d+$/;
if (!semver.test(pkg.version)) problems.push(`package.json version "${pkg.version}" is not x.y.z`);
if (pack.version !== pkg.version) problems.push(`pack.json version ${pack.version} differs from package.json ${pkg.version}; run npm run build`);
if (pack.id !== "openui-official") problems.push(`pack.json id is "${pack.id}", expected "openui-official"`);
if (pack.root !== "Stack") problems.push(`pack.json root is "${pack.root}", expected "Stack"`);
let changelog = "";
try {
  changelog = readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8");
} catch {
  problems.push("CHANGELOG.md is missing");
}
if (changelog && !new RegExp(`^## ${pkg.version.replace(/\./g, "\\.")}\\b`, "m").test(changelog)) {
  problems.push(`CHANGELOG.md has no "## ${pkg.version}" section`);
}
if (tag && tag !== `v${pkg.version}`) problems.push(`tag "${tag}" does not match package.json version (expected v${pkg.version})`);

if (problems.length) {
  console.error(`Release check failed:\n- ${problems.join("\n- ")}`);
  process.exit(1);
}
console.log(`Release metadata is consistent for ${pkg.version}${tag ? ` (tag ${tag})` : ""}.`);
