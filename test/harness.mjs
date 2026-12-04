import assert from "node:assert/strict";
import { createParser } from "@openuidev/lang-core";

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character] ?? character);
}

export function formatNumber(value) {
  if (!Number.isFinite(value)) return "0";
  return Number.isInteger(value) ? String(value) : String(Math.round(value * 10) / 10);
}

export function nodeTypeName(node) {
  if (typeof node.typeName === "string") return node.typeName;
  return typeof node.type === "string" && node.type !== "element" ? node.type : undefined;
}

export function librarySchema(pack) {
  const defs = { ...(pack.defs ?? {}) };
  const properties = {};
  const required = [];
  for (const [name, component] of Object.entries(pack.components)) {
    defs[name] = {
      ...component.props,
      ...(component.description ? { description: component.description } : {})
    };
    properties[name] = { $ref: `#/$defs/${name}` };
    required.push(name);
  }
  return { type: "object", properties, required, additionalProperties: false, $defs: defs };
}

export function loadRenderers(source) {
  const registrations = new Map();
  new Function("janus", source)({
    openui: {
      register(name, renderer) {
        registrations.set(name, renderer);
      }
    }
  });
  return registrations;
}

export function createHarness(manifest, renderSource, options = {}) {
  const registrations = loadRenderers(renderSource);
  const parser = createParser(librarySchema(manifest), manifest.root);

  const context = () => ({
    escape: escapeHtml,
    formatNumber,
    renderChildren: render,
    config: {},
    ...(options.openui ? { openui: options.openui } : {})
  });

  const render = value => {
    if (value === null || value === undefined || typeof value === "boolean") return "";
    if (Array.isArray(value)) return value.map(render).join("");
    if (typeof value !== "object") return escapeHtml(value);

    const typeName = nodeTypeName(value);
    const props = value.props ?? {};
    const registration = registrations.get(typeName);
    const renderer = typeof registration === "function" ? registration : registration?.render;
    if (!renderer) {
      return `<div class="janus-openui-missing" data-component="${escapeHtml(typeName)}"></div>`;
    }
    return renderer(props, context());
  };

  function parse(source) {
    const result = parser.parse(source);
    const errors = result.meta.errors.filter(error => error.severity !== "warning");
    assert.deepEqual(errors.map(error => error.message), [], source);
    assert.equal(nodeTypeName(result.root), manifest.root);
    return result.root;
  }

  function renderTree(tree) {
    return render(tree);
  }

  function renderSourceText(source) {
    return renderTree(parse(source));
  }

  return { manifest, registrations, parser, parse, renderTree, render: renderSourceText, openui: options.openui };
}
