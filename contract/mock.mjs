/**
 * Test double for the pack-facing OpenUI runtime contract v1.
 * It records calls and implements a small state/field/validation store.
 * It is not the Janus runtime; use it to test renderer calls locally.
 */

function keyFor(formName, name) {
  return `${formName ?? ""}\u0000${name}`;
}

function isEmpty(value) {
  return value === undefined || value === null || value === ""
    || (Array.isArray(value) && value.length === 0)
    || (typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === 0);
}

function ruleType(rule) {
  if (typeof rule === "string") return { type: rule };
  return rule && typeof rule === "object" ? rule : { type: String(rule) };
}

function ruleValue(rule, key) {
  if (!rule || typeof rule !== "object") return undefined;
  return rule[key] ?? rule.value;
}

function validateValue(value, rules) {
  for (const raw of rules ?? []) {
    const rule = ruleType(raw);
    const type = rule.type;
    if (type === "required" && isEmpty(value)) return "This field is required.";
    if (isEmpty(value)) continue;
    if (type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value))) {
      return "Enter a valid email address.";
    }
    if (type === "url") {
      try {
        new URL(String(value));
      } catch {
        return "Enter a valid URL.";
      }
    }
    if (type === "numeric" && !Number.isFinite(Number(value))) return "Enter a number.";
    if (type === "min" && Number(value) < Number(ruleValue(raw, "value"))) {
      return `Must be at least ${ruleValue(raw, "value")}.`;
    }
    if (type === "max" && Number(value) > Number(ruleValue(raw, "value"))) {
      return `Must be at most ${ruleValue(raw, "value")}.`;
    }
    if (type === "minLength" && String(value).length < Number(ruleValue(raw, "value"))) {
      return `Must be at least ${ruleValue(raw, "value")} characters.`;
    }
    if (type === "maxLength" && String(value).length > Number(ruleValue(raw, "value"))) {
      return `Must be at most ${ruleValue(raw, "value")} characters.`;
    }
    if (type === "pattern" && ruleValue(raw, "value")) {
      try {
        if (!new RegExp(String(ruleValue(raw, "value"))).test(String(value))) {
          return "The value does not match the required pattern.";
        }
      } catch {
        return "The validation pattern is invalid.";
      }
    }
  }
  return undefined;
}

export function createOpenUiMock(options = {}) {
  const initialState = new Map(Object.entries(options.state ?? {}));
  const state = new Map(initialState);
  const fields = new Map();
  const actions = [];
  const calls = [];
  const registeredFields = new Map();
  const errors = {};
  const formStack = [];
  let isStreaming = options.isStreaming === true;
  let isQueryLoading = options.isQueryLoading === true;

  const record = (method, args) => {
    calls.push({ method, args });
  };

  function getState(name) {
    return state.get(name);
  }

  function setState(name, value) {
    state.set(name, value);
    record("setState", [name, value]);
  }

  function resetState(...names) {
    const targets = names.length ? names : [...initialState.keys()];
    for (const name of targets) {
      if (initialState.has(name)) state.set(name, initialState.get(name));
      else state.delete(name);
    }
    record("resetState", names);
  }

  function getStateField(name, value) {
    const reactive = initialState.has(name) || (options.reactive ?? []).includes(name);
    const current = reactive ? state.get(name) : value;
    return {
      name,
      value: current,
      setValue: next => setState(name, next),
      isReactive: reactive
    };
  }

  function run(action, runOptions) {
    actions.push({ action, options: runOptions });
    record("run", [action, runOptions]);
    if (typeof options.onRun === "function") return options.onRun(action, runOptions);
    return undefined;
  }

  function getFormName() {
    return formStack.length ? formStack[formStack.length - 1] : undefined;
  }

  function beginForm(name) {
    formStack.push(name);
    record("beginForm", [name]);
  }

  function endForm() {
    const name = formStack.pop();
    record("endForm", [name]);
    return name;
  }

  function getFieldValue(formName, name) {
    return fields.get(keyFor(formName, name));
  }

  function setFieldValue(formName, componentType, name, value, shouldTriggerSaveCallback = false) {
    fields.set(keyFor(formName, name), value);
    record("setFieldValue", [formName, componentType, name, value, shouldTriggerSaveCallback]);
    if (shouldTriggerSaveCallback && typeof options.onFieldSave === "function") {
      options.onFieldSave({ formName, componentType, name, value });
    }
  }

  function setDefaultValue(args) {
    const { formName, componentType, name, existingValue, defaultValue, shouldTriggerSaveCallback = false } = args;
    if (existingValue === undefined && defaultValue !== undefined) {
      setFieldValue(formName, componentType, name, defaultValue, shouldTriggerSaveCallback);
    }
    record("setDefaultValue", [args]);
  }

  const formValidation = {
    errors,
    getFieldError(name) {
      return errors[name];
    },
    validateField(name, value, rules) {
      const error = validateValue(value, rules);
      if (error) errors[name] = error;
      else delete errors[name];
      record("validateField", [name, value, rules, error]);
      return !error;
    },
    registerField(name, rules, getValue) {
      registeredFields.set(name, { rules, getValue });
      record("registerField", [name, rules]);
    },
    unregisterField(name) {
      registeredFields.delete(name);
      record("unregisterField", [name]);
    },
    validateForm() {
      let valid = true;
      for (const [name, field] of registeredFields) {
        const value = typeof field.getValue === "function" ? field.getValue() : getFieldValue(undefined, name);
        const error = validateValue(value, field.rules);
        if (error) {
          errors[name] = error;
          valid = false;
        } else {
          delete errors[name];
        }
      }
      record("validateForm", [valid]);
      return valid;
    },
    clearFieldError(name) {
      delete errors[name];
      record("clearFieldError", [name]);
    }
  };

  const mock = {
    version: 1,
    get isStreaming() {
      return isStreaming;
    },
    get isQueryLoading() {
      return isQueryLoading;
    },
    getState,
    setState,
    resetState,
    getStateField,
    run,
    getFormName,
    beginForm,
    endForm,
    getFieldValue,
    setFieldValue,
    setDefaultValue,
    formValidation,
    markdown: {
      render: options.markdown && typeof options.markdown.render === "function"
        ? options.markdown.render
        : text => String(text),
      ...(options.markdown && typeof options.markdown.renderInline === "function"
        ? { renderInline: options.markdown.renderInline }
        : {})
    },
    icon: options.icon,
    highlight: options.highlight,
    resolveAsset: options.resolveAsset,

    // Test helpers
    calls,
    actions,
    state,
    fields,
    setStreaming(value) {
      isStreaming = Boolean(value);
    },
    setQueryLoading(value) {
      isQueryLoading = Boolean(value);
    },
    resetCalls() {
      calls.length = 0;
      actions.length = 0;
    }
  };

  return mock;
}
