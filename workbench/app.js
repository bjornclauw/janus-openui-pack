import { compare, snapshot } from "./compare.js";

const refs = {
  source: document.getElementById("source"),
  scan: document.getElementById("scan"),
  scanSummary: document.getElementById("scan-summary"),
  runtime: document.getElementById("runtime"),
  moreItems: document.getElementById("more-items"),
  imageOrientation: document.getElementById("image-orientation"),
  tabComponents: document.getElementById("tab-components"),
  tabDashboards: document.getElementById("tab-dashboards"),
  theme: document.getElementById("theme"),
  width: document.getElementById("width"),
  widthValue: document.getElementById("width-value"),
  fit: document.getElementById("fit"),
  guides: document.getElementById("guides"),
  view: document.querySelector(".tb-view"),
  reactSize: document.getElementById("react-size"),
  packSize: document.getElementById("pack-size"),
  reactComponent: document.getElementById("react-component"),
  packComponent: document.getElementById("pack-component"),
  filter: document.getElementById("filter"),
  problems: document.getElementById("problems"),
  components: document.getElementById("components"),
  dashboards: document.getElementById("dashboards"),
  component: document.getElementById("component"),
  status: document.getElementById("status"),
  layout: document.getElementById("layout"),
  typography: document.getElementById("typography"),
  context: document.getElementById("context"),
  program: document.getElementById("program"),
  diffDetails: document.getElementById("diff-details"),
  diffSummary: document.getElementById("diff-summary"),
  differences: document.getElementById("differences"),
  react: document.getElementById("react"),
  pack: document.getElementById("pack"),
  reactLog: document.getElementById("react-log"),
  packLog: document.getElementById("pack-log")
};

// Components that React keeps content-sized. Everything else should fill the pane width.
const INLINE = new Set(["Button", "IconButton", "Tag", "Icon", "ChipItem", "OptionCard", "TabItem", "AccordionItem", "StepsItem"]);

const state = {
  fixtures: null,
  dashboards: null,
  mode: "components",
  selected: null,
  theme: "dark",
  runtime: true,
  imageOrientation: "landscape",
  repeat: 1,
  width: 455,
  fit: true,
  guides: true,
  ready: new Set(),
  statuses: new Map(),
  results: new Map(),
  scanning: false,
  stopScan: false
};

function delay(milliseconds) {
  return new Promise(resolve => setTimeout(resolve, milliseconds));
}

function safeStringify(value) {
  const ancestors = [];
  return JSON.stringify(value, function (key, item) {
    if (typeof item === "function") return "[function]";
    if (item && typeof item === "object") {
      while (ancestors.length && ancestors[ancestors.length - 1] !== this) ancestors.pop();
      if (ancestors.includes(item)) return "[circular]";
      ancestors.push(item);
    }
    return item;
  }, 2);
}

function frameFor(pane) {
  return pane === "react" ? refs.react : refs.pack;
}

function post(pane, message) {
  if (!state.ready.has(pane)) return;
  const frame = frameFor(pane);
  if (frame.contentWindow) frame.contentWindow.postMessage(message, "*");
}

function imageDimensions(match) {
  if (state.imageOrientation === "portrait") return "240/480";
  if (state.imageOrientation === "landscape") return "480/240";
  const seed = /\/seed\/janus-(\d+)\//.exec(match);
  return seed && Number(seed[1]) % 2 === 0 ? "240/480" : "480/240";
}

function rewriteImages(text) {
  return String(text).replace(
    /(picsum\.photos\/seed\/[^/"]+\/)\d+\/\d+/g,
    (match, prefix) => `${prefix}${imageDimensions(match)}`
  );
}

function dashboardFor(name) {
  const list = state.dashboards && Array.isArray(state.dashboards.dashboards)
    ? state.dashboards.dashboards
    : [];
  return list.find(dashboard => dashboard.id === name) || null;
}

function activeKey(name = state.selected) {
  return state.mode === "dashboards" ? `dash:${name}` : name;
}

function programFor(name) {
  const program = state.mode === "dashboards"
    ? (dashboardFor(name) || {}).program
    : state.fixtures && state.fixtures.programs[name];
  return typeof program === "string" ? rewriteImages(program) : "";
}

function hasScalableImage(name) {
  return programFor(name).includes("picsum.photos");
}

function rewriteTree(value) {
  if (typeof value === "string") return rewriteImages(value);
  if (Array.isArray(value)) return value.map(rewriteTree);
  if (value && typeof value === "object") {
    for (const key of Object.keys(value)) value[key] = rewriteTree(value[key]);
  }
  return value;
}

function treeFor(name) {
  const tree = state.mode === "dashboards"
    ? state.dashboards && state.dashboards.trees[name]
    : state.fixtures && state.fixtures.trees[name];
  if (!tree || state.imageOrientation === "landscape") return tree;
  return rewriteTree(JSON.parse(JSON.stringify(tree)));
}

function updateImageOrientationButton() {
  const next = { landscape: "portrait", portrait: "mixed", mixed: "landscape" }[state.imageOrientation];
  const label = `Switch to ${next} images`;
  refs.imageOrientation.dataset.orientation = state.imageOrientation;
  refs.imageOrientation.setAttribute("aria-label", label);
  refs.imageOrientation.title = label;
}

function hasChildArrays(value) {
  if (!value || typeof value !== "object") return false;
  if (Array.isArray(value)) return value.some(hasChildArrays);
  const props = value.props || {};
  for (const prop of Object.values(props)) {
    if (Array.isArray(prop) && prop.some(item => item && typeof item === "object")) {
      return true;
    }
    if (hasChildArrays(prop)) return true;
  }
  return false;
}

function canAddItems(name) {
  if (state.mode === "dashboards") return false;
  return Boolean(state.fixtures && state.fixtures.trees && hasChildArrays(state.fixtures.trees[name]));
}

function updateMoreItemsButton() {
  const eligible = Boolean(state.selected && canAddItems(state.selected));
  refs.moreItems.hidden = !eligible;
  refs.moreItems.textContent = state.repeat > 1 ? `${state.repeat}× items` : "More items";
  refs.moreItems.title = state.repeat >= 3
    ? "Reset to the base item count"
    : "Add more child items";
}

async function loadFixtures(repeat) {
  const response = await fetch(`/api/fixtures?repeat=${repeat}`, { cache: "no-store" });
  if (!response.ok) throw new Error(`Fixture request failed: ${response.status}`);
  state.fixtures = await response.json();
  state.repeat = repeat;
  state.statuses.clear();
  state.results.clear();
  refs.source.textContent = state.fixtures.source || "";
  buildList();
  applyFilter();
  updateSummary();
  const names = Object.keys(state.fixtures.programs).sort((a, b) => a.localeCompare(b));
  const name = state.selected && state.fixtures.programs[state.selected]
    ? state.selected
    : names[0];
  if (name) select(name, { push: false });
}

function sendRender(pane) {
  const name = state.selected;
  if (!name || !state.fixtures) return;
  const program = programFor(name);
  if (pane === "react") {
    post("react", { type: "render", program });
  } else {
    post("pack", {
      type: "render",
      program,
      tree: treeFor(name),
      runtime: state.runtime
    });
  }
}

function sendTheme(pane) {
  post(pane, { type: "theme", theme: state.theme });
}

function sendGuide(pane) {
  post(pane, {
    type: "guide",
    enabled: state.guides,
    stretch: state.selected ? !INLINE.has(state.selected) : true
  });
}

function updateSizes() {
  const size = frame => `${Math.max(0, Math.round(frame.clientWidth - 32))} × ${Math.max(0, Math.round(frame.clientHeight - 32))} px`;
  refs.reactSize.textContent = size(refs.react);
  refs.packSize.textContent = size(refs.pack);
}

// Bounding box of the visible component elements, ignoring the fixture's Stack wrapper.
function componentSize(frame, name) {
  try {
    const document = frame.contentDocument;
    const root = document && document.getElementById("root");
    if (!root) return "—";

    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;

    for (const element of root.querySelectorAll("*")) {
      const classes = typeof element.className === "string"
        ? element.className
        : element.className && element.className.baseVal || "";
      if (!classes) continue;
      if (name !== "Stack" && classes.split(/\s+/).includes("janus-openui-stack")) continue;

      const style = document.defaultView.getComputedStyle(element);
      if (style.display === "none" || style.visibility === "hidden") continue;

      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      left = Math.min(left, rect.left);
      top = Math.min(top, rect.top);
      right = Math.max(right, rect.right);
      bottom = Math.max(bottom, rect.bottom);
    }

    if (!Number.isFinite(left)) return "—";
    return `component ${Math.round(right - left)} × ${Math.round(bottom - top)} px`;
  } catch (error) {
    return "—";
  }
}

function updateComponentSizes() {
  refs.reactComponent.textContent = componentSize(refs.react, state.selected);
  refs.packComponent.textContent = componentSize(refs.pack, state.selected);
}

function applyDashboardHeight() {
  if (state.mode !== "dashboards") {
    for (const frame of [refs.react, refs.pack]) frame.style.height = "";
    return;
  }

  let height = 0;
  for (const frame of [refs.react, refs.pack]) {
    try {
      const document = frame.contentDocument;
      if (!document) continue;
      height = Math.max(height, document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0);
    } catch (error) {
      // Cross-frame reads can fail during navigation.
    }
  }
  if (!height) return;
  const next = `${Math.max(640, Math.min(4200, height + 24))}px`;
  for (const frame of [refs.react, refs.pack]) {
    if (frame.style.height !== next) frame.style.height = next;
  }
}

let measureTimer = null;
function scheduleMeasure(delay = 350) {
  clearTimeout(measureTimer);
  measureTimer = setTimeout(() => {
    updateComponentSizes();
    applyDashboardHeight();
  }, delay);
}

function applyWidth() {
  for (const frame of [refs.react, refs.pack]) {
    if (state.fit) {
      frame.style.width = "";
      frame.style.alignSelf = "";
    } else {
      frame.style.width = `${state.width}px`;
      frame.style.alignSelf = "center";
    }
  }
  refs.widthValue.textContent = state.fit ? "fit" : `${state.width}px`;
  updateSizes();
  scheduleMeasure(400);
  scheduleCompare(400);
}

function paneElement(pane) {
  const frame = frameFor(pane);
  return frame && frame.closest ? frame.closest(".tb-pane") : null;
}

function syncFullscreenButtons() {
  for (const button of document.querySelectorAll("[data-focus]")) {
    const pane = button.dataset.focus;
    const target = paneElement(pane);
    const active = Boolean(target && (
      document.fullscreenElement === target
      || target.classList.contains("is-fullscreen")
    ));
    const label = `${active ? "Exit" : "Show"} ${pane === "react" ? "React" : "Pack"} fullscreen`;
    button.dataset.active = String(active);
    button.setAttribute("aria-label", label);
    button.title = label;
  }
}

function setFallbackFullscreen(pane) {
  const target = paneElement(pane);
  if (!target) return;
  const wasActive = target.classList.contains("is-fullscreen");
  for (const element of document.querySelectorAll(".tb-pane.is-fullscreen")) {
    element.classList.remove("is-fullscreen");
  }
  document.documentElement.classList.toggle("tb-fullscreen-fallback", !wasActive);
  if (!wasActive) target.classList.add("is-fullscreen");
  syncFullscreenButtons();
}

function togglePaneFullscreen(pane) {
  const target = paneElement(pane);
  if (!target) return;

  if (document.fullscreenElement) {
    if (document.fullscreenElement === target && document.exitFullscreen) {
      try {
        const result = document.exitFullscreen();
        if (result && typeof result.catch === "function") {
          result.catch(() => setFallbackFullscreen(pane));
        }
      } catch (error) {
        setFallbackFullscreen(pane);
      }
    }
    return;
  }
  if (target.classList.contains("is-fullscreen")) {
    setFallbackFullscreen(pane);
    return;
  }
  if (typeof target.requestFullscreen === "function") {
    try {
      const result = target.requestFullscreen();
      if (result && typeof result.catch === "function") {
        result.catch(() => setFallbackFullscreen(pane));
      }
    } catch (error) {
      setFallbackFullscreen(pane);
    }
  } else {
    setFallbackFullscreen(pane);
  }
}

function summaryText() {
  const counts = { match: 0, diff: 0, missing: 0, error: 0 };
  let size = 0;
  let fonts = 0;
  const dashboardMode = state.mode === "dashboards";
  const include = key => dashboardMode ? key.startsWith("dash:") : !key.startsWith("dash:");

  for (const [key, status] of state.statuses.entries()) {
    if (include(key)) counts[status] += 1;
  }
  for (const [key, result] of state.results.entries()) {
    if (!include(key)) continue;
    if (result.size && result.size.differs) size += 1;
    if (result.typography && result.typography.differs) fonts += 1;
  }

  const parts = ["match", "diff", "missing", "error"]
    .filter(key => counts[key] > 0)
    .map(key => `${counts[key]} ${key}`);
  if (size) parts.push(`${size} size`);
  if (fonts) parts.push(`${fonts} fonts`);
  return parts.length ? parts.join(" · ") : "Not scanned";
}

function updateSummary() {
  if (!state.scanning) refs.scanSummary.textContent = summaryText();
}

function buttonFor(name) {
  const root = state.mode === "dashboards" ? refs.dashboards : refs.components;
  return [...root.querySelectorAll("button")].find(button => button.dataset.name === name);
}

function applyFilter() {
  const query = refs.filter.value.trim().toLowerCase();
  const problemsOnly = refs.problems.checked;

  for (const button of refs.components.querySelectorAll("button")) {
    const status = state.statuses.get(button.dataset.name);
    const problem = status === "diff" || status === "missing" || status === "error";
    const matchesText = button.dataset.name.toLowerCase().includes(query)
      || (state.fixtures.contexts[button.dataset.name] || "").toLowerCase().includes(query);
    button.parentElement.hidden = !matchesText || (problemsOnly && !problem);
  }

  for (const button of refs.dashboards.querySelectorAll("button")) {
    const dashboard = dashboardFor(button.dataset.name);
    const matchesText = button.dataset.name.toLowerCase().includes(query)
      || (dashboard && `${dashboard.name} ${dashboard.description}`.toLowerCase().includes(query));
    button.parentElement.hidden = !matchesText;
  }
}

function updateCard(button, result) {
  if (!button) return;

  const dot = button.querySelector(".tb-dot");
  if (dot) dot.dataset.status = result.status;

  const status = button.querySelector('[data-badge="status"]');
  if (status) {
    status.dataset.status = result.status;
    status.textContent = result.status === "unknown" ? "—" : result.status;
    status.title = "Structural comparison";
  }

  const size = button.querySelector('[data-badge="size"]');
  if (size) size.hidden = !(result.size && result.size.differs);

  const fonts = button.querySelector('[data-badge="fonts"]');
  if (fonts) fonts.hidden = !(result.typography && result.typography.differs);
}

function recordResult(name, result) {
  const key = activeKey(name);
  state.results.set(key, result);
  state.statuses.set(key, result.status);
  updateCard(buttonFor(name), result);

  if (state.selected === name) {
    refs.status.dataset.status = result.status;
    refs.status.textContent = result.status;
  }

  updateSummary();
  applyFilter();
}

function renderDifferences(result) {
  refs.status.dataset.status = result.status;
  refs.status.textContent = result.status;
  refs.diffDetails.dataset.status = result.status;
  refs.diffDetails.open = result.status !== "match"
    || Boolean(result.size && result.size.differs)
    || Boolean(result.typography && result.typography.differs);
  refs.diffSummary.textContent = result.differences.length
    ? `Differences (${result.differences.length})`
    : "No structural differences";
  refs.differences.textContent = "";

  if (result.typography) {
    refs.typography.hidden = !result.typography.differs;
    refs.typography.title = `React: ${result.typography.react.join(", ") || "(none)"}\nPack: ${result.typography.pack.join(", ") || "(none)"}`;
  }

  if (result.typography && result.typography.differs) {
    const note = document.createElement("li");
    note.className = "tb-note";
    note.textContent = `Font sizes: React ${result.typography.react.join(", ") || "(none)"} · pack ${result.typography.pack.join(", ") || "(none)"}`;
    refs.differences.appendChild(note);
  }

  if (!result.differences.length && !(result.typography && result.typography.differs)) {
    const item = document.createElement("li");
    item.className = "tb-match";
    item.textContent = "No structural differences.";
    refs.differences.appendChild(item);
    return;
  }

  for (const difference of result.differences.slice(0, 12)) {
    const item = document.createElement("li");
    const label = document.createElement("strong");
    label.textContent = difference.label;

    const react = document.createElement("div");
    react.textContent = `React: ${difference.react || "(none)"}`;

    const pack = document.createElement("div");
    pack.textContent = `Pack: ${difference.pack || "(none)"}`;

    item.append(label, react, pack);
    refs.differences.appendChild(item);
  }

  if (result.differences.length > 12) {
    const item = document.createElement("li");
    item.textContent = `…and ${result.differences.length - 12} more.`;
    refs.differences.appendChild(item);
  }
}

function snapshotFrame(pane) {
  try {
    const document = frameFor(pane).contentDocument;
    return document && document.body ? snapshot(document) : null;
  } catch (error) {
    return null;
  }
}

function compareCurrent() {
  if (!state.selected) return null;
  const react = snapshotFrame("react");
  const pack = snapshotFrame("pack");
  if (!react || !pack) return null;

  const result = compare(react, pack);
  recordResult(state.selected, result);
  renderDifferences(result);
  return result;
}

let compareTimer = null;
function scheduleCompare(wait = 450) {
  clearTimeout(compareTimer);
  const name = state.selected;
  compareTimer = setTimeout(() => {
    if (state.scanning || state.selected !== name) return;
    compareCurrent();
  }, wait);
}

function select(name, { push = true } = {}) {
  const dashboardMode = state.mode === "dashboards";
  if (dashboardMode) {
    if (!dashboardFor(name)) return;
  } else if (!state.fixtures || !state.fixtures.programs[name]) {
    return;
  }
  state.selected = name;
  const dashboard = dashboardMode ? dashboardFor(name) : null;

  refs.component.textContent = dashboard ? dashboard.name : name;
  refs.program.textContent = programFor(name);
  refs.imageOrientation.hidden = !hasScalableImage(name);
  updateImageOrientationButton();
  updateMoreItemsButton();

  const stretch = dashboardMode ? true : !INLINE.has(name);
  refs.layout.dataset.layout = stretch ? "stretch" : "inline";
  refs.layout.textContent = stretch ? "should stretch" : "content width";
  for (const pane of document.querySelectorAll(".tb-pane")) {
    pane.dataset.stretch = String(stretch);
  }
  refs.status.dataset.status = "unknown";
  refs.status.textContent = "—";
  refs.status.title = "Structural comparison";
  refs.typography.hidden = true;
  refs.diffDetails.dataset.status = "unknown";
  refs.diffDetails.open = false;
  refs.diffSummary.textContent = "Comparing…";
  refs.differences.textContent = "";

  if (dashboardMode) {
    refs.context.textContent = dashboard.description || "";
  } else {
    const context = state.fixtures.contexts[name];
    if (context) {
      refs.context.textContent = `shown inside ${context}`;
    } else if (name === "Slice") {
      refs.context.textContent = "standalone data container; renders nothing by design";
    } else {
      refs.context.textContent = "";
    }
  }

  for (const button of refs.components.querySelectorAll("button")) {
    button.setAttribute("aria-current", String(!dashboardMode && button.dataset.name === name));
  }
  for (const button of refs.dashboards.querySelectorAll("button")) {
    button.setAttribute("aria-current", String(dashboardMode && button.dataset.name === name));
  }

  refs.reactLog.textContent = "—";
  refs.packLog.textContent = "—";
  sendRender("react");
  sendRender("pack");
  sendGuide("react");
  sendGuide("pack");
  updateSizes();
  scheduleMeasure();
  scheduleCompare();

  if (push) {
    history.replaceState(null, "", dashboardMode
      ? `#dashboard/${encodeURIComponent(name)}`
      : `#${encodeURIComponent(name)}`);
    refs.component.focus?.();
  }
}

function buildList() {
  const names = Object.keys(state.fixtures.programs).sort((a, b) => a.localeCompare(b));
  refs.components.textContent = "";

  for (const name of names) {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tb-card";
    button.dataset.name = name;

    const top = document.createElement("span");
    top.className = "tb-card-top";

    const label = document.createElement("span");
    label.className = "tb-name";
    label.textContent = name;

    const dot = document.createElement("span");
    dot.className = "tb-dot";
    dot.dataset.status = "unknown";

    top.append(label, dot);
    button.appendChild(top);

    const context = state.fixtures.contexts[name];
    if (context) {
      const small = document.createElement("span");
      small.className = "tb-card-context";
      small.textContent = `in ${context}`;
      button.appendChild(small);
    }

    const badges = document.createElement("span");
    badges.className = "tb-card-badges";

    const status = document.createElement("span");
    status.className = "tb-mini";
    status.dataset.badge = "status";
    status.dataset.status = "unknown";
    status.textContent = "—";

    const size = document.createElement("span");
    size.className = "tb-mini tb-mini-size";
    size.dataset.badge = "size";
    size.textContent = "size";
    size.hidden = true;

    const fonts = document.createElement("span");
    fonts.className = "tb-mini tb-mini-fonts";
    fonts.dataset.badge = "fonts";
    fonts.textContent = "fonts";
    fonts.hidden = true;

    const layout = document.createElement("span");
    layout.className = "tb-mini tb-mini-layout";
    layout.dataset.badge = "layout";
    layout.textContent = INLINE.has(name) ? "inline" : "stretch";

    badges.append(status, size, fonts, layout);
    button.appendChild(badges);

    button.addEventListener("click", () => select(name));
    item.appendChild(button);
    refs.components.appendChild(item);
  }
}

function buildDashboardList() {
  const dashboards = state.dashboards && Array.isArray(state.dashboards.dashboards)
    ? state.dashboards.dashboards
    : [];
  refs.dashboards.textContent = "";

  for (const dashboard of dashboards) {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tb-card";
    button.dataset.name = dashboard.id;

    const top = document.createElement("span");
    top.className = "tb-card-top";

    const label = document.createElement("span");
    label.className = "tb-name";
    label.textContent = dashboard.name;

    const dot = document.createElement("span");
    dot.className = "tb-dot";
    dot.dataset.status = "unknown";

    top.append(label, dot);
    button.appendChild(top);

    if (dashboard.description) {
      const description = document.createElement("span");
      description.className = "tb-dashboard-desc";
      description.textContent = dashboard.description;
      button.appendChild(description);
    }

    const badges = document.createElement("span");
    badges.className = "tb-card-badges";

    const status = document.createElement("span");
    status.className = "tb-mini";
    status.dataset.badge = "status";
    status.dataset.status = "unknown";
    status.textContent = "—";

    const size = document.createElement("span");
    size.className = "tb-mini tb-mini-size";
    size.dataset.badge = "size";
    size.textContent = "size";
    size.hidden = true;

    const fonts = document.createElement("span");
    fonts.className = "tb-mini tb-mini-fonts";
    fonts.dataset.badge = "fonts";
    fonts.textContent = "fonts";
    fonts.hidden = true;

    badges.append(status, size, fonts);
    button.appendChild(badges);

    button.addEventListener("click", () => setMode("dashboards", { target: dashboard.id }));
    item.appendChild(button);
    refs.dashboards.appendChild(item);
  }
}

function setMode(mode, { target } = {}) {
  if (mode !== "components" && mode !== "dashboards") return;
  const changed = state.mode !== mode;
  state.mode = mode;
  refs.view.dataset.mode = mode;

  refs.tabComponents.setAttribute("aria-selected", String(mode === "components"));
  refs.tabDashboards.setAttribute("aria-selected", String(mode === "dashboards"));
  refs.components.hidden = mode !== "components";
  refs.dashboards.hidden = mode !== "dashboards";
  const problemsLabel = refs.problems.closest("label");
  if (problemsLabel) problemsLabel.hidden = mode !== "components";
  refs.scan.hidden = mode !== "components";
  refs.filter.placeholder = mode === "dashboards" ? "Filter showcases" : "Filter components";

  if (changed) {
    refs.filter.value = "";
    refs.problems.checked = false;
  }
  applyFilter();
  updateSummary();

  const dashboards = state.dashboards && Array.isArray(state.dashboards.dashboards)
    ? state.dashboards.dashboards
    : [];
  const names = mode === "dashboards"
    ? dashboards.map(dashboard => dashboard.id)
    : Object.keys(state.fixtures.programs).sort((a, b) => a.localeCompare(b));
  if (!names.length) {
    refs.component.textContent = mode === "dashboards" ? "No showcases yet" : "No components";
    return;
  }

  const name = target && names.includes(target)
    ? target
    : names.includes(state.selected) ? state.selected : names[0];
  select(name, { push: false });
  history.replaceState(null, "", mode === "dashboards"
    ? `#dashboard/${encodeURIComponent(name)}`
    : `#${encodeURIComponent(name)}`);
}

async function scanAll() {
  if (state.mode !== "components") return;
  if (state.scanning) {
    state.stopScan = true;
    return;
  }
  if (!state.fixtures || state.ready.size < 2) return;

  state.scanning = true;
  state.stopScan = false;
  refs.scan.textContent = "Stop scan";

  const names = Object.keys(state.fixtures.programs).sort((a, b) => a.localeCompare(b));
  let index = 0;

  for (const name of names) {
    if (state.stopScan) break;
    index += 1;
    refs.scanSummary.textContent = `Scanning ${index}/${names.length}…`;
    select(name, { push: false });
    await delay(400);
    if (state.stopScan) break;
    compareCurrent();
  }

  state.scanning = false;
  refs.scan.textContent = "Scan all";
  updateSummary();

  const problem = names.find(name => ["diff", "missing", "error"].includes(state.statuses.get(name)))
    || names.find(name => {
      const result = state.results.get(name);
      return result && ((result.size && result.size.differs) || (result.typography && result.typography.differs));
    });
  select(problem || state.selected || names[0], { push: false });
}

window.addEventListener("message", event => {
  const message = event.data || {};
  if (message.type === "ready") {
    state.ready.add(message.pane);
    sendTheme(message.pane);
    sendGuide(message.pane);
    sendRender(message.pane);
    updateSizes();
    scheduleMeasure();
  }
  if (message.type === "log") {
    const target = message.pane === "react" ? refs.reactLog : refs.packLog;
    target.textContent = safeStringify(message.data);
    scheduleMeasure(300);
    scheduleCompare(300);
  }
});

refs.theme.addEventListener("change", () => {
  state.theme = refs.theme.value;
  document.documentElement.dataset.theme = state.theme;
  sendTheme("react");
  sendTheme("pack");
});

refs.runtime.addEventListener("change", () => {
  state.runtime = refs.runtime.checked;
  sendRender("pack");
  scheduleCompare(500);
});

refs.moreItems.addEventListener("click", () => {
  const next = state.repeat >= 3 ? 1 : state.repeat + 1;
  loadFixtures(next).catch(error => {
    refs.context.textContent = String(error && error.message || error);
  });
});

refs.imageOrientation.addEventListener("click", () => {
  const order = ["landscape", "portrait", "mixed"];
  const index = order.indexOf(state.imageOrientation);
  state.imageOrientation = order[(index + 1) % order.length];
  updateImageOrientationButton();
  if (!state.selected) return;
  refs.program.textContent = programFor(state.selected);
  sendRender("react");
  sendRender("pack");
  scheduleMeasure(300);
  scheduleCompare(500);
});

refs.width.addEventListener("input", () => {
  state.width = Number(refs.width.value);
  state.fit = false;
  refs.fit.checked = false;
  applyWidth();
});

refs.fit.addEventListener("change", () => {
  state.fit = refs.fit.checked;
  applyWidth();
});

refs.guides.addEventListener("change", () => {
  state.guides = refs.guides.checked;
  sendGuide("react");
  sendGuide("pack");
});

refs.filter.addEventListener("input", applyFilter);
refs.problems.addEventListener("change", applyFilter);
refs.scan.addEventListener("click", scanAll);
refs.tabComponents.addEventListener("click", () => setMode("components"));
refs.tabDashboards.addEventListener("click", () => setMode("dashboards"));

for (const button of document.querySelectorAll("[data-focus]")) {
  button.addEventListener("click", () => togglePaneFullscreen(button.dataset.focus));
}
document.addEventListener("fullscreenchange", syncFullscreenButtons);
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  const target = document.querySelector(".tb-pane.is-fullscreen");
  if (!target) return;
  target.classList.remove("is-fullscreen");
  document.documentElement.classList.remove("tb-fullscreen-fallback");
  syncFullscreenButtons();
});
syncFullscreenButtons();

async function start() {
  const [fixtures, dashboards] = await Promise.all([
    fetch("/api/fixtures").then(response => {
      if (!response.ok) throw new Error(`Fixture request failed: ${response.status}`);
      return response.json();
    }),
    fetch("/api/dashboards").then(response => {
      if (!response.ok) throw new Error(`Dashboard request failed: ${response.status}`);
      return response.json();
    })
  ]);
  state.fixtures = fixtures;
  state.dashboards = dashboards;
  state.repeat = state.fixtures.repeat || 1;

  refs.source.textContent = state.fixtures.source || "";
  refs.view.dataset.mode = state.mode;
  buildList();
  buildDashboardList();
  applyFilter();
  updateSummary();

  refs.width.value = String(state.width);
  updateImageOrientationButton();
  refs.react.src = "/workbench/react-pane.html";
  refs.pack.src = "/workbench/pack-pane.html";
  applyWidth();

  if (typeof ResizeObserver === "function") {
    const observer = new ResizeObserver(updateSizes);
    observer.observe(refs.react);
    observer.observe(refs.pack);
  }

  const hash = decodeURIComponent(location.hash.slice(1));
  const dashboardPrefix = "dashboard/";
  const dashboardId = hash.startsWith(dashboardPrefix) ? hash.slice(dashboardPrefix.length) : "";
  const hasDashboard = Boolean(dashboardId && state.dashboards.dashboards.some(dashboard => dashboard.id === dashboardId));
  if (hasDashboard) {
    setMode("dashboards", { target: dashboardId });
  } else {
    const fallback = Object.keys(state.fixtures.programs).sort((a, b) => a.localeCompare(b))[0];
    select(state.fixtures.programs[hash] ? hash : fallback, { push: false });
  }
}

start().catch(error => {
  refs.component.textContent = "Could not load the testbench";
  refs.context.textContent = String(error.message || error);
});
