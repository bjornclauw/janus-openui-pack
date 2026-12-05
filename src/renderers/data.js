// Data-display renderers. Append new components inside this IIFE.
(function () {
  const J = JanusOpenUI;

  janus.openui.register("Tag", (props, ctx) => {
    const size = props.size || "md";
    const variant = props.variant || "neutral";
    const icon = props.icon ? ctx.renderChildren(props.icon) : "";
    return `<span class="janus-openui-tag" data-size="${ctx.escape(size)}" data-variant="${ctx.escape(variant)}">${icon}<span class="janus-openui-tag-text">${ctx.escape(props.text)}</span></span>`;
  });

  janus.openui.register("Icon", (props, ctx) => {
    const name = String(props.name ?? "");
    const category = props.category ? ` data-category="${ctx.escape(props.category)}"` : "";
    return `<span class="janus-openui-icon" data-icon="${ctx.escape(name)}"${category} title="${ctx.escape(name)}" aria-hidden="true">${J.iconHtml(ctx, name, props.category)}</span>`;
  });

  // Static chevrons for the scroll controls, matching React's icon buttons.
  function tableScrollIcon(direction) {
    const path = direction === "prev" ? "M10 3 5 8l5 5" : "M6 3l5 5-5 5";
    return `<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="${path}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg>`;
  }

  function tableScrollTargets(container) {
    const wraps = [];
    if (!container || typeof container.querySelectorAll !== "function") return wraps;
    if (container.classList && container.classList.contains("janus-openui-table-wrap")) wraps.push(container);
    container.querySelectorAll(".janus-openui-table-wrap").forEach(wrap => {
      if (wraps.indexOf(wrap) < 0) wraps.push(wrap);
    });
    return wraps;
  }

  function attachTableScroll(container) {
    const wraps = tableScrollTargets(container).filter(wrap => wrap.querySelector(".janus-openui-table-scroller"));
    if (!wraps.length) return undefined;
    const cleanups = [];
    wraps.forEach(wrap => {
      const scroller = wrap.querySelector(".janus-openui-table-scroller");
      if (!scroller) return;
      let prev = null;
      let next = null;

      function createButtons() {
        if (prev && next) return;
        const doc = wrap.ownerDocument;
        const make = (direction, label) => {
          const button = doc.createElement("button");
          button.type = "button";
          button.className = `janus-openui-table-scroll janus-openui-table-scroll-${direction}`;
          button.setAttribute("data-scroll", direction);
          button.setAttribute("aria-label", label);
          button.hidden = true;
          button.innerHTML = tableScrollIcon(direction);
          return button;
        };
        prev = make("prev", "Scroll left");
        next = make("next", "Scroll right");
        wrap.insertBefore(next, scroller);
        wrap.insertBefore(prev, next);
        prev.addEventListener("click", onPrev);
        next.addEventListener("click", onNext);
      }

      function columnLefts() {
        const cells = scroller.querySelectorAll("thead th");
        if (!cells.length) return [];
        const base = scroller.getBoundingClientRect().left;
        const lefts = [];
        cells.forEach(cell => {
          lefts.push(Math.max(0, Math.round(cell.getBoundingClientRect().left - base + scroller.scrollLeft)));
        });
        return Array.from(new Set(lefts)).sort((a, b) => a - b);
      }

      function update() {
        const max = scroller.scrollWidth - scroller.clientWidth;
        const scrollable = max > 1;
        wrap.setAttribute("data-scrollable", scrollable ? "true" : "false");
        if (!scrollable) {
          if (prev) prev.hidden = true;
          if (next) next.hidden = true;
          return;
        }
        createButtons();
        prev.hidden = false;
        next.hidden = false;
        prev.disabled = scroller.scrollLeft <= 1;
        next.disabled = scroller.scrollLeft >= max - 1;
      }

      function scrollStep(direction) {
        const max = scroller.scrollWidth - scroller.clientWidth;
        const lefts = columnLefts();
        if (!lefts.length) {
          try {
            scroller.scrollBy({ left: direction * scroller.clientWidth, behavior: "smooth" });
          } catch (err) {
            scroller.scrollLeft += direction * scroller.clientWidth;
          }
          return;
        }
        const current = scroller.scrollLeft;
        let target;
        if (direction > 0) {
          const found = lefts.find(left => left > current + 1);
          target = typeof found === "number" ? found : max;
        } else {
          const before = lefts.filter(left => left < current - 1);
          target = before.length ? before[before.length - 1] : 0;
        }
        const clamped = Math.max(0, Math.min(target, max));
        try {
          scroller.scrollTo({ left: clamped, behavior: "smooth" });
        } catch (err) {
          scroller.scrollLeft = clamped;
        }
      }

      function onPrev() { scrollStep(-1); }
      function onNext() { scrollStep(1); }
      scroller.addEventListener("scroll", update);
      const observer = typeof ResizeObserver === "function" ? new ResizeObserver(update) : null;
      if (observer) observer.observe(scroller);
      update();

      cleanups.push(() => {
        if (prev) {
          prev.removeEventListener("click", onPrev);
          prev.remove();
        }
        if (next) {
          next.removeEventListener("click", onNext);
          next.remove();
        }
        scroller.removeEventListener("scroll", update);
        if (observer) observer.disconnect();
      });
    });
    if (!cleanups.length) return undefined;
    return function cleanup() {
      cleanups.forEach(fn => fn());
    };
  }

  janus.openui.register("Table", {
    render(props, ctx) {
      const columns = J.records(props.columns);
      if (!columns.length) return `<div class="janus-openui-empty">No data.</div>`;
      const data = columns.map(column => Array.isArray(column.data) ? column.data : column.data == null ? [] : [column.data]);
      const rows = Math.max(...data.map(column => column.length), 0);
      const head = columns.map(column =>
        `<th scope="col" data-type="${column.type === "number" ? "number" : "string"}">${ctx.escape(column.label)}</th>`
      ).join("");
      let body = "";
      for (let row = 0; row < rows; row += 1) {
        body += `<tr>${data.map((column, index) => {
          const cell = column[row];
          const type = columns[index].type === "number" ? "number" : "string";
          const content = cell && typeof cell === "object" ? ctx.renderChildren(cell) : ctx.escape(cell ?? "");
          return `<td data-type="${type}">${content}</td>`;
        }).join("")}</tr>`;
      }
      return `<div class="janus-openui-table-wrap" data-scrollable="false"><div class="janus-openui-table-scroller"><table class="janus-openui-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div></div>`;
    },
    mount(container) {
      return attachTableScroll(container);
    }
  });

  janus.openui.register("Col", () => "");

  function tagPill(text, size, ctx) {
    return `<span class="janus-openui-tag" data-size="${ctx.escape(size)}" data-variant="neutral"><span class="janus-openui-tag-text">${ctx.escape(text)}</span></span>`;
  }

  janus.openui.register("TagBlock", (props, ctx) => {
    const size = props.size || "md";
    const tags = J.strings(props.tags);
    let inner = tags.map(tag => tagPill(tag, size, ctx)).join("");
    if (!inner && props.children != null) inner = ctx.renderChildren(props.children);
    if (!inner) return `<div class="janus-openui-empty">No data.</div>`;
    return `<div class="janus-openui-tagblock">${inner}</div>`;
  });

  function entityRow(row, ctx, extra) {
    const rightVariant = row.rightVariant === "number" ? "number" : "text";
    return `<div class="janus-openui-entity-row"${extra || ""}><dt>${J.markdownInline(ctx, row.left ?? "")}</dt><dd data-variant="${rightVariant}">${J.markdownInline(ctx, row.right ?? "")}</dd></div>`;
  }

  janus.openui.register("EntityList", (props, ctx) => {
    const size = props.size === "small" ? "small" : "default";
    const rows = Array.isArray(props.rows)
      ? props.rows.filter(row => row && typeof row === "object")
      : [];
    let inner = "";
    if (size === "default" && props.header && typeof props.header === "object") {
      inner += entityRow(props.header, ctx, ' data-section="header"');
    }
    inner += rows.map(row => entityRow(row, ctx)).join("");
    if (size === "default" && props.footer && typeof props.footer === "object") {
      inner += entityRow(props.footer, ctx, ' data-section="footer"');
    }
    if (!inner) return `<div class="janus-openui-empty">No data.</div>`;
    return `<dl class="janus-openui-entity-list" data-size="${ctx.escape(size)}">${inner}</dl>`;
  });

  function listIndicator(item, index, variant, ctx) {
    if (variant === "image") {
      const image = item.image && typeof item.image === "object" ? item.image : null;
      if (image && image.src) {
        return `<img class="janus-openui-list-media" src="${ctx.escape(image.src)}" alt="${ctx.escape(image.alt ?? "")}" loading="lazy">`;
      }
      return `<span class="janus-openui-list-media janus-openui-list-media-empty" aria-hidden="true"></span>`;
    }
    return `<span class="janus-openui-list-index" aria-hidden="true">${ctx.escape(String(index + 1))}</span>`;
  }

  function listItemInner(item, index, variant, ctx) {
    const title = item.title != null ? String(item.title) : "";
    const subtitle = item.subtitle != null && item.subtitle !== "" ? `<span class="janus-openui-list-subtitle">${ctx.escape(item.subtitle)}</span>` : "";
    let action = "";
    if (item.action && item.actionLabel != null && item.actionLabel !== "") {
      action = `<span class="janus-openui-list-action">${ctx.escape(item.actionLabel)}</span>`;
    } else if (item.action) {
      action = `<span class="janus-openui-list-action" aria-hidden="true">›</span>`;
    }
    return `${listIndicator(item, index, variant, ctx)}<div class="janus-openui-list-body"><span class="janus-openui-list-title">${ctx.escape(title)}</span>${subtitle}</div>${action}`;
  }

  function attachListAction(container, items, ctx) {
    const openui = ctx && ctx.openui;
    if (!openui) return undefined;
    const onClick = event => {
      const target = event.target;
      const li = target && target.closest ? target.closest("li[data-has-action]") : null;
      if (!li || !container.contains(li)) return;
      const index = Number(li.getAttribute("data-index"));
      const item = items[index];
      if (!item || !item.action) return;
      openui.run(item.action, { userMessage: String(item.title ?? "List item") });
    };
    container.addEventListener("click", onClick);
    return () => container.removeEventListener("click", onClick);
  }

  janus.openui.register("ListBlock", {
    render(props, ctx) {
      const variant = props.variant === "image" ? "image" : "number";
      const size = props.size === "small" ? "small" : "default";
      const items = J.records(props.items);
      if (!items.length) return `<div class="janus-openui-empty">No data.</div>`;
      const listTag = variant === "number" ? "ol" : "ul";
      const hasAction = items.some(item => Boolean(item.action));
      const lis = items.map((item, index) =>
        `<li class="janus-openui-list-item" data-index="${index}"${item.action ? ' data-has-action="true"' : ""}>${listItemInner(item, index, variant, ctx)}</li>`
      ).join("");
      return `<${listTag} class="janus-openui-list" data-variant="${variant}" data-size="${ctx.escape(size)}"${hasAction ? J.runtimeMissing(ctx) : ""}>${lis}</${listTag}>`;
    },
    mount(container, props, ctx) {
      return attachListAction(container, J.records(props.items), ctx);
    }
  });

  janus.openui.register("ListItem", {
    render(props, ctx) {
      const item = props && typeof props === "object" ? props : {};
      const variant = item.image && typeof item.image === "object" ? "image" : "number";
      return `<ul class="janus-openui-list" data-variant="${variant}" data-size="default"${item.action ? J.runtimeMissing(ctx) : ""}><li class="janus-openui-list-item" data-index="0"${item.action ? ' data-has-action="true"' : ""}>${listItemInner(item, 0, variant, ctx)}</li></ul>`;
    },
    mount(container, props, ctx) {
      return attachListAction(container, [props], ctx);
    }
  });

  function editableCell(column, value, rowId, ctx) {
    const key = String(column.key ?? "default");
    const label = String(column.header != null && column.header !== "" ? column.header : key);
    const id = J.uid("janus-openui-cell");
    const shared = `id="${ctx.escape(id)}" data-row="${ctx.escape(rowId)}" data-key="${ctx.escape(key)}" aria-label="${ctx.escape(label)}"`;
    if (column.type === "select") {
      const current = String(value ?? "");
      const options = Array.isArray(column.options) ? column.options.filter(opt => opt && typeof opt === "object") : [];
      const items = options.map(opt => {
        const optValue = String(opt.value ?? "");
        const optLabel = String(opt.label != null ? opt.label : optValue);
        const selected = optValue === current ? " selected" : "";
        return `<option value="${ctx.escape(optValue)}"${selected}>${ctx.escape(optLabel)}</option>`;
      }).join("");
      return `<select class="janus-openui-editable-input" ${shared}>${items}</select>`;
    }
    const inputType = column.type === "number" ? "number" : column.type === "date-single" ? "date" : column.type === "url" ? "url" : "text";
    return `<input class="janus-openui-editable-input" type="${inputType}" value="${ctx.escape(value ?? "")}" ${shared}>`;
  }

  janus.openui.register("EditableTable", {
    render(props, ctx) {
      const columns = Array.isArray(props.columns)
        ? props.columns.filter(column => column && typeof column === "object")
        : [];
      if (!columns.length) return `<div class="janus-openui-empty">No data.</div>`;
      const openui = ctx && ctx.openui;
      const tableName = String(props.name ?? "");
      const stored = openui && typeof openui.getFieldValue === "function"
        ? openui.getFieldValue(tableName, tableName)
        : undefined;
      const source = Array.isArray(stored) ? stored : props.data;
      const rows = Array.isArray(source)
        ? source.filter(row => row && typeof row === "object")
        : [];
      const head = columns.map(column =>
        `<th scope="col">${ctx.escape(column.header ?? column.key ?? "")}</th>`
      ).join("");
      const body = rows.map(row => {
        const rowId = String(row.id ?? "");
        const values = Array.isArray(row.values) ? row.values : [];
        const cells = columns.map((column, index) =>
          `<td>${editableCell(column, values[index], rowId, ctx)}</td>`
        ).join("");
        return `<tr>${cells}</tr>`;
      }).join("");
      const name = tableName ? ` data-name="${ctx.escape(tableName)}"` : "";
      return `<div class="janus-openui-table-wrap janus-openui-table-wrap-editable"${name}${J.runtimeMissing(ctx)}>` +
        `<div class="janus-openui-table-scroller"><table class="janus-openui-table janus-openui-editable"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div></div>`;
    },
    mount(container, props, ctx) {
      const scrollCleanup = attachTableScroll(container);
      const openui = ctx && ctx.openui;
      if (!openui) return scrollCleanup;

      const columns = Array.isArray(props.columns)
        ? props.columns.filter(column => column && typeof column === "object")
        : [];
      const tableName = String(props.name ?? "");
      const stored = typeof openui.getFieldValue === "function"
        ? openui.getFieldValue(tableName, tableName)
        : undefined;
      const source = Array.isArray(stored) ? stored : props.data;
      const rows = (Array.isArray(source) ? source : [])
        .filter(row => row && typeof row === "object")
        .map(row => ({
          id: String(row.id ?? ""),
          values: Array.isArray(row.values) ? [...row.values] : []
        }));

      function onChange(event) {
        const field = event.target && event.target.closest
          ? event.target.closest("[data-row][data-key]")
          : null;
        if (!field || !container.contains(field)) return;

        const row = rows.find(item => item.id === field.getAttribute("data-row"));
        const index = columns.findIndex(column => String(column.key ?? "default") === field.getAttribute("data-key"));
        if (!row || index < 0) return;

        row.values[index] = field.value;
        openui.setFieldValue(tableName, "EditableTable", tableName, rows, true);
      }

      container.addEventListener("change", onChange);
      return function cleanup() {
        container.removeEventListener("change", onChange);
        if (scrollCleanup) scrollCleanup();
      };
    }
  });
})();
