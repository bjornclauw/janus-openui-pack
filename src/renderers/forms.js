// Form and input renderers. Append new components inside this IIFE.
(function () {
  const J = JanusOpenUI;

  // Id for a leaf control. FormControl stamps __controlId on its input before
  // rendering so the wrapper label can link to the real control via `for`.
  function controlId(props) {
    if (props && typeof props.__controlId === "string" && props.__controlId) return props.__controlId;
    return J.uid("janus-openui-field");
  }

  function typeNameOf(node) {
    if (!node || typeof node !== "object") return "";
    if (typeof node.typeName === "string") return node.typeName;
    if (typeof node.type === "string" && node.type !== "element") return node.type;
    return "";
  }

  // Inputs with their own label/legend need no `for` target from FormControl.
  const GROUPED = {
    CheckBoxGroup: true,
    RadioGroup: true,
    SwitchGroup: true,
    Chips: true,
    OptionCards: true
  };

  // Validation rules expressed as native attributes where possible.
  function ruleAttrs(rules, ctx) {
    if (!rules || typeof rules !== "object") return "";
    let out = "";
    if (rules.required === true) out += " required";
    if (Number.isFinite(rules.minLength)) out += ` minlength="${ctx.escape(rules.minLength)}"`;
    if (Number.isFinite(rules.maxLength)) out += ` maxlength="${ctx.escape(rules.maxLength)}"`;
    if (rules.pattern != null && rules.pattern !== "") out += ` pattern="${ctx.escape(rules.pattern)}"`;
    if (Number.isFinite(rules.min)) out += ` min="${ctx.escape(rules.min)}"`;
    if (Number.isFinite(rules.max)) out += ` max="${ctx.escape(rules.max)}"`;
    return out;
  }

  // Map email/url/numeric rules onto a native input type when no explicit type wins.
  function inputType(props) {
    if (props.type) return props.type;
    const rules = props.rules || {};
    if (rules.email === true) return "email";
    if (rules.url === true) return "url";
    if (rules.numeric === true) return "number";
    return "text";
  }

  function recordsOf(props, key) {
    return J.records(props[key]).filter(item => item && typeof item === "object");
  }

  function selectionOf(type, defaultValue) {
    const list = defaultValue == null ? [] : Array.isArray(defaultValue) ? defaultValue : [defaultValue];
    const clean = list.filter(value => value != null && value !== "").map(value => String(value));
    return type === "single" ? clean.slice(0, 1) : clean;
  }

  // Query the mount container for component roots. Handles the container being
  // the component root itself or an ancestor, and never wires a root twice.
  function eachRoot(container, selector, setup) {
    const cleanups = [];
    const seen = new Set();
    const visit = el => {
      if (!el || seen.has(el)) return;
      seen.add(el);
      if (el.dataset && el.dataset.janusWired === "true") return;
      const cleanup = setup(el);
      if (el.dataset) el.dataset.janusWired = "true";
      if (typeof cleanup === "function") cleanups.push(cleanup);
    };
    if (container && typeof container.matches === "function" && container.matches(selector)) visit(container);
    if (container && typeof container.querySelectorAll === "function") {
      container.querySelectorAll(selector).forEach(visit);
    }
    return () => {
      cleanups.forEach(fn => {
        try { fn(); } catch (ignored) { /* cleanup is best effort */ }
      });
    };
  }

  function hiddenInputs(name, values, ctx) {
    return values.map(value => `<input type="hidden" name="${ctx.escape(name)}" value="${ctx.escape(value)}">`).join("");
  }

  function readSelection(root, type, itemSelector) {
    const values = [];
    root.querySelectorAll(itemSelector).forEach(button => {
      if (button.getAttribute("aria-pressed") === "true") values.push(button.getAttribute("data-value") ?? "");
    });
    return type === "single" ? (values[0] ?? null) : values;
  }

  function syncHiddenInputs(root, name, values) {
    root.querySelectorAll('input[type="hidden"]').forEach(el => el.remove());
    values.forEach(value => {
      const el = document.createElement("input");
      el.type = "hidden";
      el.name = name;
      el.value = value;
      root.appendChild(el);
    });
  }

  function wireSelection(container, selector, itemSelector, component, props) {
    return eachRoot(container, selector, root => {
      const type = root.getAttribute("data-type") === "single" ? "single" : "multiple";
      const name = root.getAttribute("data-name") || "";
      const onClick = event => {
        const button = event.target && event.target.closest ? event.target.closest(itemSelector) : null;
        if (!button || !root.contains(button) || button.disabled) return;
        if (type === "single") {
          const was = button.getAttribute("aria-pressed") === "true";
          root.querySelectorAll(itemSelector).forEach(other => other.setAttribute("aria-pressed", "false"));
          button.setAttribute("aria-pressed", was ? "false" : "true");
        } else {
          button.setAttribute("aria-pressed", button.getAttribute("aria-pressed") === "true" ? "false" : "true");
        }
        const value = readSelection(root, type, itemSelector);
        const values = value == null ? [] : Array.isArray(value) ? value : [value];
        syncHiddenInputs(root, name, values);
        root.dispatchEvent(new CustomEvent("janus-openui-change", {
          bubbles: true,
          detail: { component, value, props: props || null }
        }));
      };
      root.addEventListener("click", onClick);
      return () => root.removeEventListener("click", onClick);
    });
  }

  // Collect named control values for the submit event. Single checkboxes and
  // switches become booleans, repeated names (checkbox groups, hidden pill
  // inputs) become arrays, unset radios become null.
  function collectValues(form) {
    const values = {};
    const elements = form.elements ? Array.from(form.elements) : [];
    const counts = {};
    elements.forEach(el => {
      if (el && el.name && !el.disabled && (el.type === "checkbox" || el.type === "hidden")) {
        counts[el.name] = (counts[el.name] || 0) + 1;
      }
    });
    const pushValue = (name, value) => {
      if (Array.isArray(values[name])) values[name].push(value);
      else if (values[name] !== undefined) values[name] = [values[name], value];
      else values[name] = value;
    };
    elements.forEach(el => {
      if (!el || !el.name || el.disabled) return;
      if (el.type === "submit" || el.type === "button" || el.tagName === "BUTTON") return;
      if (el.type === "checkbox") {
        if ((counts[el.name] || 0) > 1) {
          if (values[el.name] === undefined) values[el.name] = [];
          if (el.checked) pushValue(el.name, el.value && el.value !== "on" ? el.value : true);
        } else {
          values[el.name] = el.checked;
        }
        return;
      }
      if (el.type === "radio") {
        if (el.checked) values[el.name] = el.value;
        else if (values[el.name] === undefined) values[el.name] = null;
        return;
      }
      if (el.tagName === "SELECT" && el.multiple) {
        values[el.name] = Array.from(el.selectedOptions).map(option => option.value);
        return;
      }
      pushValue(el.name, el.value);
    });
    return values;
  }

  janus.openui.register("Label", (props, ctx) => {
    return `<label class="janus-openui-label">${ctx.escape(props.text ?? "")}</label>`;
  });

  janus.openui.register("Input", (props, ctx) => {
    const id = controlId(props);
    const type = inputType(props);
    let attrs = `type="${ctx.escape(type)}" id="${ctx.escape(id)}" name="${ctx.escape(props.name ?? "")}" class="janus-openui-input"`;
    if (props.placeholder != null && props.placeholder !== "") attrs += ` placeholder="${ctx.escape(props.placeholder)}"`;
    if (props.value != null && props.value !== "") attrs += ` value="${ctx.escape(props.value)}"`;
    return `<input ${attrs}${ruleAttrs(props.rules, ctx)}>`;
  });

  janus.openui.register("TextArea", (props, ctx) => {
    const id = controlId(props);
    const rows = Number.isFinite(props.rows) ? Math.max(1, Math.round(props.rows)) : 3;
    let attrs = `id="${ctx.escape(id)}" name="${ctx.escape(props.name ?? "")}" class="janus-openui-textarea" rows="${rows}"`;
    if (props.placeholder != null && props.placeholder !== "") attrs += ` placeholder="${ctx.escape(props.placeholder)}"`;
    return `<textarea ${attrs}${ruleAttrs(props.rules, ctx)}>${ctx.escape(props.value ?? "")}</textarea>`;
  });

  janus.openui.register("Select", (props, ctx) => {
    const id = controlId(props);
    const items = recordsOf(props, "items").filter(item => item.value != null && item.value !== "");
    const current = props.value != null ? String(props.value) : "";
    const size = props.size || "medium";
    const placeholder = props.placeholder != null && props.placeholder !== ""
      ? `<option value="" disabled${current ? "" : " selected"}>${ctx.escape(props.placeholder)}</option>`
      : "";
    const options = items.map(item => {
      const value = String(item.value);
      const selected = current !== "" && current === value ? " selected" : "";
      return `<option value="${ctx.escape(value)}"${selected}>${ctx.escape(item.label ?? value)}</option>`;
    }).join("");
    return `<select id="${ctx.escape(id)}" name="${ctx.escape(props.name ?? "")}" class="janus-openui-select" data-size="${ctx.escape(size)}"${ruleAttrs(props.rules, ctx)}>${placeholder}${options}</select>`;
  });

  janus.openui.register("SelectItem", () => "");

  janus.openui.register("DatePicker", (props, ctx) => {
    const id = controlId(props);
    const mode = props.mode === "range" ? "range" : "single";
    const name = String(props.name ?? "");
    if (mode === "range") {
      const range = Array.isArray(props.value) ? props.value : [];
      const from = typeof range[0] === "string" ? range[0] : "";
      const to = typeof range[1] === "string" ? range[1] : "";
      return `<div class="janus-openui-date-range" data-name="${ctx.escape(name)}">`
        + `<label class="janus-openui-date-part"><span>From</span><input type="date" id="${ctx.escape(id)}-from" name="${ctx.escape(name)}-from" class="janus-openui-input"${from ? ` value="${ctx.escape(from)}"` : ""}${ruleAttrs(props.rules, ctx)}></label>`
        + `<label class="janus-openui-date-part"><span>To</span><input type="date" id="${ctx.escape(id)}-to" name="${ctx.escape(name)}-to" class="janus-openui-input"${to ? ` value="${ctx.escape(to)}"` : ""}${ruleAttrs(props.rules, ctx)}></label>`
        + `</div>`;
    }
    const value = typeof props.value === "string" ? props.value : "";
    return `<input type="date" id="${ctx.escape(id)}" name="${ctx.escape(name)}" class="janus-openui-input janus-openui-date"${value ? ` value="${ctx.escape(value)}"` : ""}${ruleAttrs(props.rules, ctx)}>`;
  });

  janus.openui.register("Slider", {
    render(props, ctx) {
      const id = controlId(props);
      const min = Number.isFinite(props.min) ? props.min : 0;
      const max = Number.isFinite(props.max) ? props.max : 100;
      const start = Array.isArray(props.value) && Number.isFinite(props.value[0]) ? props.value[0]
        : Array.isArray(props.defaultValue) && Number.isFinite(props.defaultValue[0]) ? props.defaultValue[0]
          : min;
      const variant = props.variant === "discrete" ? "discrete" : "continuous";
      const step = Number.isFinite(props.step) ? props.step : (variant === "discrete" ? 1 : "any");
      const label = props.label ? `<span class="janus-openui-slider-label">${ctx.escape(props.label)}</span>` : "";
      return `<div class="janus-openui-slider" data-name="${ctx.escape(props.name ?? "")}" data-variant="${variant}">`
        + `${label}<input type="range" id="${ctx.escape(id)}" name="${ctx.escape(props.name ?? "")}" class="janus-openui-range" min="${ctx.escape(min)}" max="${ctx.escape(max)}" step="${ctx.escape(step)}" value="${ctx.escape(start)}"${ruleAttrs(props.rules, ctx)}>`
        + `<output class="janus-openui-slider-value" for="${ctx.escape(id)}">${ctx.escape(start)}</output></div>`;
    },
    mount(container) {
      return eachRoot(container, ".janus-openui-slider", root => {
        const input = root.querySelector('input[type="range"]');
        const output = root.querySelector("output.janus-openui-slider-value");
        if (!input || !output) return undefined;
        const update = () => { output.textContent = input.value; };
        input.addEventListener("input", update);
        return () => input.removeEventListener("input", update);
      });
    }
  });

  janus.openui.register("CheckBoxGroup", (props, ctx) => {
    const items = recordsOf(props, "items");
    if (!items.length) return "";
    const name = String(props.name ?? "");
    const options = items.map(item => {
      const id = J.uid("janus-openui-check");
      const checked = item.defaultChecked === true ? " checked" : "";
      const label = `<strong>${ctx.escape(item.label ?? item.name ?? "")}</strong>`;
      const description = item.description ? `<small>${ctx.escape(item.description)}</small>` : "";
      return `<label class="janus-openui-check" for="${ctx.escape(id)}"><input type="checkbox" id="${ctx.escape(id)}" name="${ctx.escape(item.name ?? "")}"${checked}><span class="janus-openui-check-text">${label}${description}</span></label>`;
    }).join("");
    return `<fieldset class="janus-openui-check-group" data-name="${ctx.escape(name)}"><legend>${ctx.escape(name)}</legend>${options}</fieldset>`;
  });

  janus.openui.register("CheckBoxItem", () => "");

  janus.openui.register("RadioGroup", (props, ctx) => {
    const items = recordsOf(props, "items");
    if (!items.length) return "";
    const name = String(props.name ?? "");
    const current = props.value ?? props.defaultValue ?? null;
    const options = items.map(item => {
      const id = J.uid("janus-openui-radio");
      const checked = current != null && String(current) === String(item.value) ? " checked" : "";
      const label = `<strong>${ctx.escape(item.label ?? item.value ?? "")}</strong>`;
      const description = item.description ? `<small>${ctx.escape(item.description)}</small>` : "";
      return `<label class="janus-openui-radio" for="${ctx.escape(id)}"><input type="radio" id="${ctx.escape(id)}" name="${ctx.escape(name)}" value="${ctx.escape(item.value ?? "")}"${checked}><span class="janus-openui-check-text">${label}${description}</span></label>`;
    }).join("");
    return `<fieldset class="janus-openui-radio-group" data-name="${ctx.escape(name)}"><legend>${ctx.escape(name)}</legend>${options}</fieldset>`;
  });

  janus.openui.register("RadioItem", () => "");

  janus.openui.register("SwitchGroup", (props, ctx) => {
    const items = recordsOf(props, "items");
    if (!items.length) return "";
    const name = String(props.name ?? "");
    const variant = props.variant || "clear";
    const options = items.map(item => {
      const id = J.uid("janus-openui-switch");
      const checked = item.defaultChecked === true ? " checked" : "";
      const label = item.label ? `<strong>${ctx.escape(item.label)}</strong>` : "";
      const description = item.description ? `<small>${ctx.escape(item.description)}</small>` : "";
      return `<label class="janus-openui-switch" for="${ctx.escape(id)}"><input type="checkbox" role="switch" id="${ctx.escape(id)}" name="${ctx.escape(item.name ?? "")}"${checked}><span class="janus-openui-switch-track" aria-hidden="true"></span><span class="janus-openui-switch-text">${label}${description}</span></label>`;
    }).join("");
    return `<fieldset class="janus-openui-switch-group" data-name="${ctx.escape(name)}" data-variant="${ctx.escape(variant)}"><legend>${ctx.escape(name)}</legend>${options}</fieldset>`;
  });

  janus.openui.register("SwitchItem", () => "");

  janus.openui.register("Chips", {
    render(props, ctx) {
      const name = String(props.name ?? "");
      const type = props.type === "single" || props.type === "multiple" ? props.type : "multiple";
      const items = recordsOf(props, "items").filter(item => item.value != null && item.value !== "");
      if (!items.length) return "";
      const selected = selectionOf(type, props.defaultValue);
      const pills = items.map(item => {
        const value = String(item.value);
        const pressed = selected.includes(value) ? "true" : "false";
        const icon = item.icon ? ctx.renderChildren(item.icon) : "";
        return `<button type="button" class="janus-openui-chip" data-value="${ctx.escape(value)}" aria-pressed="${pressed}"${item.disabled === true ? " disabled" : ""}>${icon}<span>${ctx.escape(item.label ?? value)}</span></button>`;
      }).join("");
      return `<div class="janus-openui-chips" data-name="${ctx.escape(name)}" data-type="${type}">${pills}${hiddenInputs(name, selected, ctx)}</div>`;
    },
    mount(container, props) {
      return wireSelection(container, ".janus-openui-chips", ".janus-openui-chip", "Chips", props);
    }
  });

  janus.openui.register("ChipItem", () => "");

  janus.openui.register("OptionCards", {
    render(props, ctx) {
      const name = String(props.name ?? "");
      const type = props.type === "single" || props.type === "multiple" ? props.type : "single";
      const items = recordsOf(props, "items").filter(item => item.value != null && item.value !== "");
      if (!items.length) return "";
      const selected = selectionOf(type, props.defaultValue);
      const cards = items.map(item => {
        const value = String(item.value);
        const pressed = selected.includes(value) ? "true" : "false";
        const media = item.topContent ? `<span class="janus-openui-option-media">${ctx.renderChildren(item.topContent)}</span>` : "";
        const subtitle = item.subtitle ? `<span class="janus-openui-option-subtitle">${ctx.escape(item.subtitle)}</span>` : "";
        return `<button type="button" class="janus-openui-option-card" data-value="${ctx.escape(value)}" aria-pressed="${pressed}"${item.disabled === true ? " disabled" : ""}>${media}<span class="janus-openui-option-title">${ctx.escape(item.title ?? value)}</span>${subtitle}</button>`;
      }).join("");
      return `<div class="janus-openui-option-cards" data-name="${ctx.escape(name)}" data-type="${type}">${cards}${hiddenInputs(name, selected, ctx)}</div>`;
    },
    mount(container, props) {
      return wireSelection(container, ".janus-openui-option-cards", ".janus-openui-option-card", "OptionCards", props);
    }
  });

  janus.openui.register("OptionCard", () => "");

  janus.openui.register("FormControl", (props, ctx) => {
    const input = props.input;
    const grouped = GROUPED[typeNameOf(input)] === true;
    const id = J.uid("janus-openui-field");
    let label;
    if (input && typeof input === "object" && input.props && !grouped) {
      // Always restamp: the tree can be rendered more than once, and a stale id would leave the
      // label pointing at a control that no longer carries it.
      input.props.__controlId = id;
      label = `<label class="janus-openui-label" for="${ctx.escape(id)}">${ctx.escape(props.label ?? "")}</label>`;
    } else {
      label = `<span class="janus-openui-label" id="${ctx.escape(id)}">${ctx.escape(props.label ?? "")}</span>`;
    }
    const hint = props.hint ? `<p class="janus-openui-hint">${ctx.escape(props.hint)}</p>` : "";
    return `<div class="janus-openui-form-control">${label}<div class="janus-openui-form-control-input">${ctx.renderChildren(input)}</div>${hint}</div>`;
  });

  janus.openui.register("Form", {
    render(props, ctx) {
      const fields = ctx.renderChildren(props.fields);
      const buttons = props.buttons ? ctx.renderChildren(props.buttons) : "";
      return `<form class="janus-openui-form" data-form-name="${ctx.escape(props.name ?? "")}">${fields}${buttons}</form>`;
    },
    mount(container) {
      return eachRoot(container, "form.janus-openui-form", form => {
        const onSubmit = event => {
          event.preventDefault();
          const values = collectValues(form);
          form.dispatchEvent(new CustomEvent("janus-openui-submit", {
            bubbles: true,
            detail: { form: form.getAttribute("data-form-name") || "", values }
          }));
        };
        form.addEventListener("submit", onSubmit);
        return () => form.removeEventListener("submit", onSubmit);
      });
    }
  });
})();
