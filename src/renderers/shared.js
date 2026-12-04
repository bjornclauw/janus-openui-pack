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

  function legend(items, ctx, total) {
    if (!items.length) return "";
    return `<div class="janus-openui-legend">${items.map((item, index) => {
      const percent = total > 0 && typeof item.value === "number"
        ? ` <span class="janus-openui-legend-percent">${Math.round((item.value / total) * 100)}%</span>`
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

  function chartHeight(value, fallback = 180) {
    const height = typeof value === "number" && Number.isFinite(value) ? value : fallback;
    return Math.max(120, Math.min(420, Math.round(height)));
  }

  function frame(props, fallbackHeight) {
    const width = 320;
    const height = chartHeight(props.height, fallbackHeight);
    const left = 42;
    const right = 12;
    const top = 16;
    const bottom = 46;
    const plotWidth = width - left - right;
    const plotHeight = height - top - bottom;
    return { width, height, left, right, top, bottom, plotWidth, plotHeight, baseline: top + plotHeight };
  }

  function yAxis(chart, max, ctx) {
    const ticks = 4;
    let markup = "";
    for (let index = 0; index <= ticks; index += 1) {
      const value = (max * index) / ticks;
      const y = chart.baseline - (index / ticks) * chart.plotHeight;
      markup += `<line class="janus-openui-grid${index === 0 ? " janus-openui-grid-zero" : ""}" x1="${chart.left}" y1="${y.toFixed(1)}" x2="${chart.width - chart.right}" y2="${y.toFixed(1)}"/>`;
      markup += `<text class="janus-openui-y-tick" x="${chart.left - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end">${ctx.escape(ctx.formatNumber(value))}</text>`;
    }
    return markup;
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
    chartHeight,
    frame,
    yAxis,
    axisLabels,
    xTicks,
    polar,
    arcPath,
    iconGlyph,
    runtimeMissing,
    formName,
    uid
  };
})();
