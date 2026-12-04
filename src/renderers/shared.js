// Shared helpers for the native OpenUI renderers.
// This file is concatenated before the group modules by scripts/build-pack.mjs.

const JanusOpenUI = (() => {
  const SERIES_COUNT = 8;

  const ICON_GLYPHS = {
    "circle-check": "✓",
    "circle-alert": "!",
    "circle-x": "×",
    "triangle-alert": "!",
    "clock": "◷",
    "calendar": "▦",
    "arrow-up": "↑",
    "arrow-down": "↓",
    "trending-up": "↗",
    "trending-down": "↘",
    "star": "★",
    "tag": "●"
  };

  function strings(value) {
    return Array.isArray(value) ? value.map(item => String(item ?? "")) : [];
  }

  function numbers(value) {
    return Array.isArray(value)
      ? value.map(item => typeof item === "number" && Number.isFinite(item) ? item : null)
      : [];
  }

  function records(value) {
    return Array.isArray(value)
      ? value.map(item => item && typeof item === "object" && item.props ? item.props : item)
        .filter(item => item && typeof item === "object")
      : [];
  }

  function children(value) {
    return Array.isArray(value) ? value : [];
  }

  function bool(value, fallback = false) {
    return value === undefined ? fallback : Boolean(value);
  }

  function shortLabel(value, max = 10) {
    return value.length <= max ? value : `${value.slice(0, max - 1)}…`;
  }

  function legend(items, ctx, total, options = {}) {
    if (!items.length) return "";
    return `<div class="janus-openui-legend">${items.map((item, index) => {
      const value = formatPercent(item.value, total);
      const percent = total > 0 && typeof item.value === "number"
        ? ` <span class="janus-openui-legend-percent">${options.space ? value.replace("%", " %") : value}</span>`
        : "";
      return `<span class="janus-openui-legend-item janus-openui-series-${index % SERIES_COUNT}"><i class="janus-openui-swatch"></i><span>${ctx.escape(item.label)}</span>${percent}</span>`;
    }).join("")}</div>`;
  }

  function empty(ctx, text) {
    return `<div class="janus-openui-chart"><div class="janus-openui-empty">${ctx.escape(text)}</div></div>`;
  }

  function niceMax(value) {
    if (!Number.isFinite(value) || value <= 0) return 1;
    const magnitude = Math.pow(10, Math.floor(Math.log10(value)));
    const normalized = value / magnitude;
    const step = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
    return step * magnitude;
  }

  // d3-style tick step and values, so the axes match the React charts.
  function tickStep(start, stop, count) {
    const step = Math.abs(stop - start) / Math.max(1, count);
    const power = Math.floor(Math.log10(step));
    const error = step / Math.pow(10, power);
    const factor = error >= Math.sqrt(50) ? 10 : error >= Math.sqrt(10) ? 5 : error >= Math.sqrt(2) ? 2 : 1;
    return Math.pow(10, power) * factor;
  }

  function tickValues(start, stop, count = 5) {
    const step = tickStep(start, stop, count);
    const first = Math.ceil(start / step) * step;
    const last = Math.floor(stop / step) * step;
    const values = [];
    for (let value = first; value <= last + step / 2; value += step) {
      values.push(Number(value.toFixed(10)));
    }
    return values;
  }

  function axisTicks(maxValue, count = 5) {
    const max = Math.max(1, Number(maxValue) || 1);
    const values = tickValues(0, max, count);
    if (!values.length || values[0] !== 0) values.unshift(0);
    return { max: values[values.length - 1] || max, values };
  }

  function formatPercent(value, total) {
    if (!total || !Number.isFinite(value)) return "0.0%";
    return `${(Math.max(0, value) / total * 100).toFixed(1)}%`;
  }

  function chartHeight(value, fallback = 180) {
    const height = typeof value === "number" && Number.isFinite(value) ? value : fallback;
    return Math.max(120, Math.min(420, Math.round(height)));
  }

  function frame(props, fallbackHeight) {
    // The mount pass sets __width to the container width; without it, render at 320.
    const width = Math.max(280, Math.min(2000, Number(props.__width) || 320));
    const height = chartHeight(props.height, fallbackHeight);
    const left = 42;
    const right = 12;
    const top = 16;
    const bottom = 46;
    const plotWidth = width - left - right;
    const plotHeight = height - top - bottom;
    return { width, height, left, right, top, bottom, plotWidth, plotHeight, baseline: top + plotHeight };
  }

  function yAxis(chart, values, ctx) {
    const max = values[values.length - 1] || 1;
    return values.map((value, index) => {
      const y = chart.baseline - (value / max) * chart.plotHeight;
      return `<line class="janus-openui-grid${index === 0 ? " janus-openui-grid-zero" : ""}" x1="${chart.left}" y1="${y.toFixed(1)}" x2="${chart.width - chart.right}" y2="${y.toFixed(1)}"/>`
        + `<text class="janus-openui-y-tick" x="${chart.left - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end">${ctx.escape(ctx.formatNumber(value))}</text>`;
    }).join("");
  }

  function axisLabels(chart, props, ctx) {
    const center = chart.top + chart.plotHeight / 2;
    const x = props.xLabel
      ? `<text class="janus-openui-axis-label" x="${chart.left + chart.plotWidth / 2}" y="${chart.height - 6}" text-anchor="middle">${ctx.escape(props.xLabel)}</text>`
      : "";
    const y = props.yLabel
      ? `<text class="janus-openui-axis-label" x="12" y="${center}" text-anchor="middle" transform="rotate(-90 12 ${center})">${ctx.escape(props.yLabel)}</text>`
      : "";
    return x + y;
  }

  function yLabel(props, ctx) {
    return props.yLabel
      ? `<div class="janus-openui-axis-label janus-openui-y-axis-label">${ctx.escape(props.yLabel)}</div>`
      : "";
  }

  function xLabel(props, ctx) {
    return props.xLabel
      ? `<div class="janus-openui-axis-label janus-openui-x-axis-label">${ctx.escape(props.xLabel)}</div>`
      : "";
  }

  function xTicks(chart, labels, positions, ctx) {
    return labels.map((label, index) =>
      `<text class="janus-openui-x-tick" x="${positions[index].toFixed(1)}" y="${(chart.baseline + 16).toFixed(1)}" text-anchor="middle">${ctx.escape(shortLabel(label))}</text>`
    ).join("");
  }

  function polar(cx, cy, radius, angle) {
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
  }

  function arcPath(cx, cy, radius, inner, start, end) {
    const full = end - start >= Math.PI * 2 - 0.0001;
    if (full) {
      const outer = `M${cx - radius} ${cy} A${radius} ${radius} 0 1 1 ${cx + radius} ${cy} A${radius} ${radius} 0 1 1 ${cx - radius} ${cy} Z`;
      if (!inner) return outer;
      return `${outer} M${cx - inner} ${cy} A${inner} ${inner} 0 1 0 ${cx + inner} ${cy} A${inner} ${inner} 0 1 0 ${cx - inner} ${cy} Z`;
    }
    const [x1, y1] = polar(cx, cy, radius, start);
    const [x2, y2] = polar(cx, cy, radius, end);
    const large = end - start > Math.PI ? 1 : 0;
    if (!inner) return `M${cx} ${cy} L${x1} ${y1} A${radius} ${radius} 0 ${large} 1 ${x2} ${y2} Z`;
    const [ix2, iy2] = polar(cx, cy, inner, end);
    const [ix1, iy1] = polar(cx, cy, inner, start);
    return `M${x1} ${y1} A${radius} ${radius} 0 ${large} 1 ${x2} ${y2} L${ix2} ${iy2} A${inner} ${inner} 0 ${large} 0 ${ix1} ${iy1} Z`;
  }

  function iconGlyph(name) {
    return ICON_GLYPHS[name] || "";
  }

  // Contract interactions are inert without the runtime. Mark the component root so the
  // absence is visible in the DOM instead of silently doing nothing.
  function runtimeMissing(ctx) {
    return ctx && ctx.openui ? "" : ' data-openui-runtime="missing"';
  }

  // The name of the form that contains this element, if any.
  function formName(root) {
    if (!root || typeof root.closest !== "function") return undefined;
    const form = root.closest("form.janus-openui-form");
    return form ? form.getAttribute("data-form-name") || undefined : undefined;
  }

  // Optional host bridge for vault-relative image paths.
  // Charts are drawn at a fixed viewBox. Re-render at the measured container width so the
  // SVG keeps its height instead of scaling with the pane.
  function responsiveChart(render) {
    return {
      render,
      mount(container, props, ctx) {
        const chart = container.matches && container.matches(".janus-openui-chart")
          ? container
          : container.querySelector(".janus-openui-chart");
        if (!chart) return undefined;

        let current = chart;
        let lastWidth = 0;
        let observer = null;

        const draw = () => {
          const width = Math.round(current.getBoundingClientRect().width);
          if (!width || Math.abs(width - lastWidth) < 2) return;
          lastWidth = width;

          const holder = document.createElement("div");
          holder.innerHTML = render({ ...props, __width: width }, ctx);
          const next = holder.firstElementChild;
          if (!next) return;

          const previous = current;
          previous.replaceWith(next);
          current = next;

          // Observe the chart itself: the mount container can be display:contents.
          if (observer) {
            observer.unobserve(previous);
            observer.observe(next);
          }
        };

        draw();
        if (typeof ResizeObserver !== "function") return undefined;
        observer = new ResizeObserver(draw);
        observer.observe(current);
        return () => observer.disconnect();
      }
    };
  }

  // Block Markdown: return the host HTML, or null so the caller can keep its escaped fallback.
  function markdownBlock(ctx, text) {
    const bridge = ctx && ctx.openui && ctx.openui.markdown;
    if (!bridge || typeof bridge.render !== "function") return null;
    const html = bridge.render(String(text ?? ""));
    return html == null || html === "" ? null : String(html);
  }

  // Inline Markdown: feature-detect renderInline and fall back to escaped text.
  function markdownInline(ctx, text) {
    const bridge = ctx && ctx.openui && ctx.openui.markdown;
    if (bridge && typeof bridge.renderInline === "function") {
      const html = bridge.renderInline(String(text ?? ""));
      if (html != null && html !== "") return String(html);
    }
    return ctx.escape(text ?? "");
  }

  // Host icon SVG, or the local glyph when the bridge is absent or returns nothing.
  function iconHtml(ctx, name, category) {
    const bridge = ctx && ctx.openui && ctx.openui.icon;
    if (typeof bridge === "function") {
      const html = bridge(String(name ?? ""), category === undefined ? undefined : String(category));
      if (html != null && html !== "") return String(html);
    }
    return iconGlyph(name);
  }

  function resolveAsset(ctx, src) {
    if (!src) return src;
    const resolver = ctx && ctx.openui && ctx.openui.resolveAsset;
    return typeof resolver === "function" ? resolver(src) : src;
  }

  let nextId = 1;
  function uid(prefix = "janus-openui") {
    return `${prefix}-${nextId++}`;
  }

  return {
    SERIES_COUNT,
    strings,
    numbers,
    records,
    children,
    bool,
    shortLabel,
    legend,
    empty,
    niceMax,
    axisTicks,
    formatPercent,
    chartHeight,
    frame,
    yAxis,
    axisLabels,
    xLabel,
    yLabel,
    xTicks,
    polar,
    arcPath,
    iconGlyph,
    runtimeMissing,
    formName,
    resolveAsset,
    markdownBlock,
    markdownInline,
    iconHtml,
    responsiveChart,
    uid
  };
})();
