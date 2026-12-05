import { marked } from "/vendor/marked.mjs";
import { createOpenUiMock } from "/contract/mock.mjs";

const root = document.getElementById("root");
const registrations = new Map();

let cleanups = [];
let mounts = [];
let nextId = 0;
let openui = null;
let runtime = true;
let iconMap = {};

const HIGHLIGHT_LANGUAGES = new Set(["js", "javascript", "ts", "typescript", "json"]);

// Preview-only stand-in for the host Prism bridge. Janus owns the real
// highlighter and token CSS; the pack must not ship either.
function highlightPreview(code, language) {
  const text = String(code ?? "");
  if (!HIGHLIGHT_LANGUAGES.has(String(language ?? "").toLowerCase())) return null;
  const pattern = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|\b(const|let|var|function|return|if|else|for|while|import|from|export|type|interface|number|string|boolean)\b|\b(\d+(?:\.\d+)?)\b/g;
  let html = "";
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    html += escapeHtml(text.slice(last, match.index));
    const [token, comment, string, keyword, number] = match;
    const kind = comment ? "comment" : string ? "string" : keyword ? "keyword" : "number";
    html += `<span class="token ${kind}">${escapeHtml(token)}</span>`;
    last = match.index + token.length;
  }
  return html + escapeHtml(text.slice(last));
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[character] ?? character);
}

function formatNumber(value) {
  if (!Number.isFinite(value)) return "0";
  return Number.isInteger(value) ? String(value) : String(Math.round(value * 10) / 10);
}

function hydrateLinks(text) {
  return String(text ?? "").replace(/\[\[([^\]]+)\]\]/g, (_, target) =>
    `<a class="internal-link" href="#" data-href="${target}">${target}</a>`);
}

function createTestRuntime() {
  return createOpenUiMock({
    markdown: {
      render: text => marked.parse(hydrateLinks(text)),
      renderInline: text => marked.parseInline(hydrateLinks(text))
    },
    icon: name => iconMap[name] || "",
    highlight: highlightPreview
  });
}

function makeContext() {
  const ctx = {
    escape: escapeHtml,
    formatNumber,
    renderChildren: value => renderTree(value, ctx),
    config: {},
    ...(runtime ? { openui } : {})
  };
  return ctx;
}

function renderTree(value, ctx) {
  if (value === null || value === undefined || typeof value === "boolean") return "";
  if (Array.isArray(value)) return value.map(item => renderTree(item, ctx)).join("");
  if (typeof value !== "object") return escapeHtml(value);

  const typeName = value.typeName ?? (value.type !== "element" ? value.type : undefined);
  const props = value.props ?? {};
  const registration = registrations.get(typeName);
  const renderer = typeof registration === "function" ? { render: registration } : registration;

  if (!renderer) {
    return `<div class="janus-openui-missing" data-component="${escapeHtml(typeName)}"></div>`;
  }

  if (renderer.mount) {
    const id = `mount-${nextId += 1}`;
    const inner = renderer.render ? renderer.render(props, ctx) : "";
    mounts.push({ id, renderer, props });
    return `<div data-tb-mount="${id}" style="display:contents">${inner}</div>`;
  }

  return renderer.render ? renderer.render(props, ctx) : "";
}

function postLog() {
  window.parent.postMessage({
    type: "log",
    pane: "pack",
    data: {
      runtime,
      calls: openui ? openui.calls.slice(-20) : [],
      actions: openui ? openui.actions.slice(-10) : [],
      markers: root.querySelectorAll('[data-openui-runtime="missing"]').length
    }
  }, "*");
}

function render(tree, withRuntime) {
  runtime = withRuntime !== false;
  cleanups.forEach(cleanup => {
    try { cleanup(); } catch (error) { console.warn(error); }
  });
  cleanups = [];
  mounts = [];
  nextId = 0;
  openui = runtime ? createTestRuntime() : null;

  const ctx = makeContext();
  try {
    root.innerHTML = renderTree(tree, ctx);
  } catch (error) {
    root.innerHTML = `<pre class="pane-error">${escapeHtml(String(error && error.stack || error))}</pre>`;
    postLog();
    return;
  }

  for (const mount of mounts) {
    const container = root.querySelector(`[data-tb-mount="${mount.id}"]`);
    if (!container) continue;
    try {
      const cleanup = mount.renderer.mount(container, mount.props, { ...ctx, janus: {} });
      if (typeof cleanup === "function") cleanups.push(cleanup);
    } catch (error) {
      console.error(error);
    }
  }

  postLog();
}

for (const name of ["click", "change", "input", "submit"]) {
  document.addEventListener(name, () => setTimeout(postLog, 0), true);
}

window.addEventListener("message", event => {
  const message = event.data || {};
  if (message.type === "render") render(message.tree, message.runtime);
  if (message.type === "theme") document.documentElement.dataset.theme = message.theme;
  if (message.type === "guide") document.documentElement.dataset.guide = message.enabled ? "true" : "false";
});

Promise.all([
  fetch("/render.js").then(response => response.text()),
  fetch("/workbench/dist/icons.json")
    .then(response => response.ok ? response.json() : {})
    .catch(() => ({}))
])
  .then(([source, icons]) => {
    iconMap = icons || {};
    new Function("janus", source)({
      openui: {
        register(name, renderer) {
          registrations.set(name, renderer);
        }
      }
    });
    window.parent.postMessage({ type: "ready", pane: "pack" }, "*");
  })
  .catch(error => {
    root.innerHTML = `<pre class="pane-error">${escapeHtml(String(error))}</pre>`;
  });
