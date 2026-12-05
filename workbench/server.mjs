import { createServer } from "node:http";
import { readFile, readdir } from "node:fs/promises";
import { dirname, extname, join, normalize, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createParser } from "@openuidev/lang-core";
import { librarySchema } from "../test/harness.mjs";
import { buildFixtures } from "../scripts/generate-fixtures.mjs";
import { buildReactPane } from "./build.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const port = Number(process.env.PORT) || 4173;

const manifest = JSON.parse(await readFile(join(root, "pack.json"), "utf8"));
const fixtures = JSON.parse(await readFile(join(here, "fixtures.json"), "utf8"));
const parser = createParser(librarySchema(manifest), manifest.root);

function fixturesPayloadFor(repeat) {
  const source = repeat === 1 ? fixtures : buildFixtures(manifest, { repeat });
  const trees = {};
  for (const [name, program] of Object.entries(source.programs)) {
    trees[name] = parser.parse(program).root;
  }
  return JSON.stringify({ ...source, trees, repeat });
}

const fixturePayloads = new Map([[1, fixturesPayloadFor(1)]]);

const dashboardDir = join(here, "dashboards");

async function loadDashboards() {
  let files = [];
  try {
    files = (await readdir(dashboardDir)).filter(file => file.endsWith(".mjs")).sort();
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  const dashboards = [];
  const trees = {};
  for (const file of files) {
    try {
      const module = await import(pathToFileURL(join(dashboardDir, file)).href);
      const dashboard = module.default;
      if (!dashboard || typeof dashboard !== "object" || !dashboard.id || typeof dashboard.program !== "string") {
        console.warn(`Skipping dashboard ${file}: missing id or program`);
        continue;
      }
      const parsed = parser.parse(dashboard.program);
      const errors = (parsed.meta && parsed.meta.errors ? parsed.meta.errors : [])
        .filter(error => error.severity !== "warning");
      if (errors.length) {
        console.warn(`Skipping dashboard ${file}: ${errors.map(error => error.message).join("; ")}`);
        continue;
      }
      dashboards.push({
        id: dashboard.id,
        name: dashboard.name || dashboard.id,
        description: dashboard.description || "",
        program: dashboard.program
      });
      trees[dashboard.id] = parsed.root;
    } catch (error) {
      console.warn(`Skipping dashboard ${file}: ${error.message}`);
    }
  }
  return { dashboards, trees };
}

const dashboardPayload = JSON.stringify(await loadDashboards());

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8"
};

function inside(base, requestPath) {
  const decoded = decodeURIComponent(requestPath);
  const full = normalize(join(base, decoded));
  const prefix = base.endsWith(sep) ? base : base + sep;
  return full === base || full.startsWith(prefix) ? full : null;
}

async function sendFile(response, path) {
  try {
    const body = await readFile(path);
    response.writeHead(200, {
      "content-type": types[extname(path)] || "application/octet-stream",
      "cache-control": "no-store"
    });
    response.end(body);
  } catch (error) {
    response.writeHead(error.code === "ENOENT" ? 404 : 500, { "content-type": "text/plain; charset=utf-8" });
    response.end(error.code === "ENOENT" ? "Not found" : "Read error");
  }
}

await buildReactPane();

const server = createServer((request, response) => {
  const url = new URL(request.url || "/", "http://localhost");
  const pathname = url.pathname;

  if (pathname === "/") return sendFile(response, join(here, "index.html"));
  if (pathname === "/api/fixtures") {
    const repeat = Math.max(1, Math.min(3, Math.round(Number(url.searchParams.get("repeat")) || 1)));
    if (!fixturePayloads.has(repeat)) fixturePayloads.set(repeat, fixturesPayloadFor(repeat));
    response.writeHead(200, { "content-type": types[".json"], "cache-control": "no-store" });
    return response.end(fixturePayloads.get(repeat));
  }
  if (pathname === "/api/dashboards") {
    response.writeHead(200, { "content-type": types[".json"], "cache-control": "no-store" });
    return response.end(dashboardPayload);
  }
  if (pathname === "/favicon.ico") {
    response.writeHead(204);
    return response.end();
  }
  if (pathname.startsWith("/workbench/")) {
    const path = inside(here, pathname.slice("/workbench/".length));
    return path ? sendFile(response, path) : sendFile(response, join(here, "missing"));
  }
  if (pathname === "/render.js") return sendFile(response, join(root, "render.js"));
  if (pathname === "/style.css") return sendFile(response, join(root, "style.css"));
  if (pathname === "/contract/mock.mjs") return sendFile(response, join(root, "contract", "mock.mjs"));
  if (pathname === "/vendor/marked.mjs") return sendFile(response, join(root, "node_modules", "marked", "lib", "marked.esm.js"));

  response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
  response.end("Not found");
});

server.listen(port, () => {
  console.log(`OpenUI testbench: http://localhost:${port}/`);
});
