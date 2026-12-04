// Structural comparison for the testbench. It reads the rendered DOM, not the markup,
// so classes, wrappers and inline styles do not count as differences.

const COUNT_SELECTORS = {
  button: "button:not([role='combobox']):not([role='tab']):not([role='switch']):not([role='checkbox']):not([role='radio']), [role='button']",
  tab: "[role='tab']",
  tabpanel: "[role='tabpanel']",
  text: "input[type='text'], input[type='email'], input[type='password'], input[type='number'], input[type='url'], input[type='date'], textarea",
  toggle: "input[type='checkbox'], [role='checkbox'], [role='switch']",
  radio: "input[type='radio'], [role='radio']",
  choice: "select, [role='combobox']",
  range: "input[type='range']",
  table: "table",
  row: "tr",
  list: "ul, ol",
  item: "li",
  image: "img",
  link: "a[href]",
  chart: "svg[role='img']"
};

const CONTROL_SELECTOR = [
  "button",
  "input",
  "select",
  "textarea",
  "[role='button']",
  "[role='tab']",
  "[role='checkbox']",
  "[role='radio']",
  "[role='switch']",
  "[role='combobox']"
].join(", ");

function textWithin(root, document) {
  if (!root) return "";

  const view = document.defaultView;
  const showText = view.NodeFilter.SHOW_TEXT;
  const reject = view.NodeFilter.FILTER_REJECT;
  const accept = view.NodeFilter.FILTER_ACCEPT;

  // Icons are markup, not content: skip aria-hidden glyphs, scripts, styles, hidden panels
  // and form control display values (their state is compared separately).
  const walker = document.createTreeWalker(root, showText, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent) return reject;
      if (parent.closest("[hidden], script, style, template, select, [role='combobox'], .janus-openui-chart-tooltip")) return reject;

      const hidden = parent.closest("[aria-hidden='true']");
      // A numeric marker (step or list index) is meaningful even when aria-hidden; icons are not.
      if (hidden && !/^\d+$/.test(node.nodeValue.trim())) return reject;

      if (typeof parent.checkVisibility === "function" && !parent.checkVisibility()) return reject;
      return accept;
    }
  });

  const parts = [];
  let node = walker.nextNode();
  while (node) {
    const text = node.nodeValue.replace(/\s+/g, " ").trim();
    if (text) parts.push(text);
    node = walker.nextNode();
  }

  // Highlighters often add spaces around punctuation; that is not visible content.
  return parts.join(" ").replace(/\s+/g, " ").replace(/\s+([;,.!?])/g, "$1").trim();
}

function textOf(document) {
  return textWithin(document.body, document);
}

function labelText(element, document) {
  const ids = (element.getAttribute("aria-labelledby") || "").split(/\s+/).filter(Boolean);
  return ids.map(id => textWithin(document.getElementById(id), document))
    .join(" ").replace(/\s+/g, " ").trim();
}

function nameOf(element, document) {
  // A button's visible text is its structural name. Icon-only buttons fall back to
  // unnamed on both sides; their aria-label is accessibility, not visible structure.
  if (element.tagName === "BUTTON") return textWithin(element, document);

  const aria = element.getAttribute("aria-label");
  if (aria) return aria.trim();

  const labelled = labelText(element, document);
  if (labelled) return labelled;

  const id = element.getAttribute("id");
  if (id) {
    const label = document.querySelector(`label[for="${id.replace(/"/g, '\\"')}"]`);
    if (label) return textWithin(label, document);
  }

  const wrapping = element.closest("label");
  if (wrapping) return textWithin(wrapping, document);

  if (element.getAttribute("placeholder")) return element.getAttribute("placeholder").trim();
  if (element.getAttribute("title")) return element.getAttribute("title").trim();
  return "";
}

function kindOf(element) {
  const role = element.getAttribute("role");
  if (role === "tab") return "tab";
  if (role === "switch" || role === "checkbox") return "toggle";
  if (role === "radio") return "radio";
  if (role === "combobox") return "choice";
  if (role === "button") return "button";

  if (element.tagName === "SELECT") return "choice";
  if (element.tagName === "TEXTAREA") return "text";
  if (element.tagName === "BUTTON") return "button";

  if (element.tagName === "INPUT") {
    if (element.type === "hidden") return "hidden";
    if (element.type === "checkbox") return "toggle";
    if (element.type === "radio") return "radio";
    if (element.type === "range") return "range";
    if (element.type === "submit" || element.type === "button") return "button";
    return "text";
  }

  return null;
}

function stateOf(element, kind) {
  const state = {};

  // Choice controls are implemented differently (native select vs Radix trigger).
  // Compare what the control displays, not its internal expanded/value model.
  if (kind === "choice") {
    if (element.tagName === "SELECT") {
      const option = element.selectedOptions && element.selectedOptions[0];
      state.display = (option ? option.textContent : "").replace(/\s+/g, " ").trim();
    } else {
      state.display = (element.innerText || element.textContent || "").replace(/\s+/g, " ").trim();
    }
    return state;
  }

  if (["text", "number", "date", "range", "email", "url", "password"].includes(element.type)) state.value = String(element.value ?? "");

  const pressed = element.getAttribute("aria-pressed");
  const selected = element.getAttribute("aria-selected");

  const checked = element.getAttribute("aria-checked") === "true" || Boolean(element.checked);

  // Toggle-like buttons expose their state as pressed, selected or aria-checked depending
  // on the implementation. Compare the state, not the attribute.
  if (kind === "toggle" || kind === "radio" || (kind === "button" && (pressed !== null || selected !== null))) {
    state.on = checked || pressed === "true" || selected === "true";
  } else {
    if (pressed !== null) state.pressed = pressed;
    if (selected !== null) state.selected = selected;
  }

  if (element.getAttribute("aria-expanded")) state.expanded = element.getAttribute("aria-expanded");
  if (element.disabled || element.getAttribute("aria-disabled") === "true") state.disabled = true;
  return state;
}

function fontSizes(document) {
  const sizes = new Set();
  for (const element of document.querySelectorAll("#root *")) {
    if (element.closest(".janus-openui-chart-tooltip")) continue;
    const style = document.defaultView.getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden") continue;

    if (element.tagName.toLowerCase() === "title") continue;

    const hasDirectText = [...element.childNodes].some(node => node.nodeType === 3 && node.nodeValue.trim());
    const isControl = ["INPUT", "SELECT", "TEXTAREA", "BUTTON"].includes(element.tagName);
    if (!hasDirectText && !isControl) continue;
    if (["hidden", "range", "checkbox", "radio"].includes(element.type)) continue;

    sizes.add(style.fontSize);
  }
  return [...sizes].sort();
}

function underfilledGrids(document) {
  const result = [];
  for (const element of document.querySelectorAll("#root *")) {
    const view = document.defaultView;
    if (view.getComputedStyle(element).display !== "grid") continue;

    const children = [...element.children].filter(child => child.getBoundingClientRect().width > 0);
    if (children.length !== 1) continue;

    const gridWidth = element.getBoundingClientRect().width;
    const childWidth = children[0].getBoundingClientRect().width;
    if (gridWidth > 0 && childWidth < gridWidth * 0.8) {
      result.push({
        grid: Math.round(gridWidth),
        child: Math.round(childWidth)
      });
    }
  }
  return result;
}

function controlsOf(document) {
  const seen = new Set();
  const controls = [];

  for (const element of document.querySelectorAll(CONTROL_SELECTOR)) {
    if (seen.has(element)) continue;
    seen.add(element);

    const kind = kindOf(element);
    if (!kind || kind === "hidden") continue;

    controls.push({
      kind,
      name: nameOf(element, document),
      state: stateOf(element, kind)
    });
  }

  return controls.sort((a, b) => `${a.kind}\u0000${a.name}`.localeCompare(`${b.kind}\u0000${b.name}`));
}

export function snapshot(document) {
  const counts = {};
  for (const [key, selector] of Object.entries(COUNT_SELECTORS)) {
    counts[key] = document.querySelectorAll(selector).length;
  }

  const images = [...document.querySelectorAll("img")].map(image => ({
    alt: image.getAttribute("alt") ?? "",
    src: image.getAttribute("src") ?? ""
  }));

  const errors = [
    ...(document.getElementById("errors") && !document.getElementById("errors").hidden
      ? [document.getElementById("errors").textContent]
      : []),
    ...[...document.querySelectorAll(".pane-error")].map(element => element.textContent)
  ].filter(Boolean);

  const root = document.getElementById("root");
  const rect = root ? root.getBoundingClientRect() : null;

  return {
    text: textOf(document),
    counts,
    controls: controlsOf(document),
    images,
    fonts: fontSizes(document),
    underfilled: underfilledGrids(document),
    size: rect ? { width: Math.round(rect.width), height: Math.round(rect.height) } : null,
    missing: document.querySelectorAll(".janus-openui-missing").length,
    errors
  };
}

function excerpt(text, start, length = 90) {
  const from = Math.max(0, start - 40);
  return text.slice(from, from + length);
}

function firstDifference(a, b) {
  const limit = Math.min(a.length, b.length);
  let index = 0;
  while (index < limit && a[index] === b[index]) index += 1;
  return { react: excerpt(a, index), pack: excerpt(b, index) };
}

function controlKey(control) {
  return `${control.kind}:${control.name}`;
}

function controlLabel(control) {
  return `${control.kind} "${control.name || "(unnamed)"}"`;
}

function describeState(state) {
  const parts = [];
  if ("checked" in state) parts.push(`checked=${state.checked}`);
  if ("on" in state) parts.push(`on=${state.on}`);
  if ("value" in state) parts.push(`value="${state.value}"`);
  if ("pressed" in state) parts.push(`pressed=${state.pressed}`);
  if ("selected" in state) parts.push(`selected=${state.selected}`);
  if ("expanded" in state) parts.push(`expanded=${state.expanded}`);
  if ("display" in state) parts.push(`display="${state.display}"`);
  if (state.disabled) parts.push("disabled");
  return parts.join(", ");
}

export function compare(react, pack) {
  const differences = [];

  if (react.missing || pack.missing) {
    differences.push({
      label: "Missing renderer",
      react: react.missing ? `${react.missing} placeholder(s)` : "none",
      pack: pack.missing ? `${pack.missing} placeholder(s)` : "none"
    });
  }

  if (react.errors.length || pack.errors.length) {
    differences.push({
      label: "Render error",
      react: react.errors.join("\n").slice(0, 400) || "none",
      pack: pack.errors.join("\n").slice(0, 400) || "none"
    });
  }

  if (react.text !== pack.text) {
    const diff = firstDifference(react.text, pack.text);
    differences.push({ label: "Visible text", react: diff.react, pack: diff.pack });
  }

  for (const key of Object.keys(COUNT_SELECTORS)) {
    if (react.counts[key] !== pack.counts[key]) {
      differences.push({
        label: `${key} count`,
        react: String(react.counts[key]),
        pack: String(pack.counts[key])
      });
    }
  }

  const reactControls = new Map(react.controls.map(control => [controlKey(control), control]));
  const packControls = new Map(pack.controls.map(control => [controlKey(control), control]));

  for (const [key, control] of reactControls) {
    if (!packControls.has(key)) {
      differences.push({ label: `Control only in React: ${controlLabel(control)}`, react: "present", pack: "absent" });
    }
  }
  for (const [key, control] of packControls) {
    if (!reactControls.has(key)) {
      differences.push({ label: `Control only in pack: ${controlLabel(control)}`, react: "absent", pack: "present" });
    }
  }
  for (const [key, control] of reactControls) {
    const other = packControls.get(key);
    if (!other) continue;
    const reactState = describeState(control.state);
    const packState = describeState(other.state);
    if (reactState !== packState) {
      differences.push({
        label: `Control state: ${controlLabel(control)}`,
        react: reactState || "none",
        pack: packState || "none"
      });
    }
  }

  const reactImages = JSON.stringify(react.images);
  const packImages = JSON.stringify(pack.images);
  if (reactImages !== packImages) {
    differences.push({
      label: "Images",
      react: reactImages.slice(0, 300),
      pack: packImages.slice(0, 300)
    });
  }

  // A single grid child that leaves most of the grid empty is a stretch bug.
  const reactGrids = JSON.stringify(react.underfilled || []);
  const packGrids = JSON.stringify(pack.underfilled || []);
  if (reactGrids !== packGrids) {
    differences.push({
      label: "Grid item does not stretch",
      react: reactGrids === "[]" ? "fills the grid" : reactGrids,
      pack: packGrids === "[]" ? "fills the grid" : packGrids
    });
  }

  // Type scale is a separate signal: it affects almost every component and would drown
  // the structural status.
  const typography = react.fonts && pack.fonts && react.fonts.length && pack.fonts.length
    ? {
        react: react.fonts,
        pack: pack.fonts,
        differs: JSON.stringify(react.fonts) !== JSON.stringify(pack.fonts)
      }
    : null;

  let size = null;
  if (react.size && pack.size) {
    const widthGap = Math.abs(react.size.width - pack.size.width);
    const heightGap = Math.abs(react.size.height - pack.size.height);
    const allowedWidth = Math.max(12, Math.max(react.size.width, pack.size.width) * 0.10);
    const allowedHeight = Math.max(12, Math.max(react.size.height, pack.size.height) * 0.20);
    size = {
      react: react.size,
      pack: pack.size,
      differs: widthGap > allowedWidth || heightGap > allowedHeight
    };

    if (size.differs) {
      differences.push({
        label: "Rendered size",
        react: `${react.size.width}×${react.size.height}`,
        pack: `${pack.size.width}×${pack.size.height}`
      });
    }
  }

  if (react.missing || pack.missing) return { status: "missing", differences, size, typography };
  if (react.errors.length || pack.errors.length) return { status: "error", differences, size, typography };

  // The status badge is structural only; size and type scale are separate signals.
  const structural = differences.filter(difference => difference.label !== "Rendered size");
  return { status: structural.length ? "diff" : "match", differences, size, typography };
}
