// Button renderers. Append new components inside this IIFE.
(function () {
  const J = JanusOpenUI;

  function fire(target, component, props) {
    target.dispatchEvent(new CustomEvent("janus-openui-action", {
      bubbles: true,
      detail: { component, props }
    }));
  }

  function attachClick(container, selector, component, props) {
    if (!container || typeof container.querySelectorAll !== "function") return () => {};
    const buttons = Array.from(container.querySelectorAll(selector));
    const cleanups = buttons.map(button => {
      const onClick = event => {
        event.preventDefault();
        fire(button, component, props);
      };
      button.addEventListener("click", onClick);
      return () => button.removeEventListener("click", onClick);
    });
    return () => cleanups.forEach(cleanup => cleanup());
  }

  function renderIcon(icon, ctx) {
    if (icon === null || icon === undefined || typeof icon === "boolean") return "";
    if (typeof icon === "object") {
      const rendered = ctx.renderChildren(icon);
      if (rendered && !rendered.includes("janus-openui-missing")) return rendered;
      const inner = icon.props && typeof icon.props === "object" ? icon.props : icon;
      const name = inner && typeof inner.name === "string" ? inner.name : String(inner.name ?? "");
      return `<span class="janus-openui-icon" data-icon="${ctx.escape(name)}" aria-hidden="true">${J.iconGlyph(name)}</span>`;
    }
    const name = String(icon);
    return `<span class="janus-openui-icon" data-icon="${ctx.escape(name)}" aria-hidden="true">${J.iconGlyph(name)}</span>`;
  }

  janus.openui.register("Button", {
    render(props, ctx) {
      const variant = props.variant || "primary";
      const type = props.type || "normal";
      const size = props.size || "medium";
      return `<button type="button" class="janus-openui-button" data-variant="${ctx.escape(variant)}" data-type="${ctx.escape(type)}" data-tone="${ctx.escape(type)}" data-size="${ctx.escape(size)}">${ctx.escape(props.label ?? "")}</button>`;
    },
    mount(container, props) {
      return attachClick(container, ".janus-openui-button", "Button", props);
    }
  });

  janus.openui.register("Buttons", (props, ctx) => {
    const direction = props.direction || "row";
    return `<div class="janus-openui-buttons" data-direction="${ctx.escape(direction)}">${ctx.renderChildren(props.buttons)}</div>`;
  });

  janus.openui.register("IconButton", {
    render(props, ctx) {
      const variant = props.variant || "secondary";
      const size = props.size || "medium";
      const shape = props.shape || "square";
      const label = props.name ?? "";
      return `<button type="button" class="janus-openui-icon-button" data-variant="${ctx.escape(variant)}" data-size="${ctx.escape(size)}" data-shape="${ctx.escape(shape)}" aria-label="${ctx.escape(label)}" title="${ctx.escape(label)}">${renderIcon(props.icon, ctx)}</button>`;
    },
    mount(container, props) {
      return attachClick(container, ".janus-openui-icon-button", "IconButton", props);
    }
  });
})();
