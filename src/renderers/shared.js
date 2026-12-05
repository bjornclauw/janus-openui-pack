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
      return `<span class="janus-openui-legend-item janus-openui-series-${index % SERIES_COUNT}" data-legend-index="${index}" tabindex="0" data-hidden="false"><i class="janus-openui-swatch"></i><span>${ctx.escape(item.label)}</span>${percent}</span>`;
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
    // React keeps the data maximum as the scale domain while the nice ticks
    // may stop below it (e.g. max 14 renders ticks 0, 5, 10).
    return { max, values };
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
    const bottom = 34;
    const plotWidth = width - left - right;
    const plotHeight = height - top - bottom;
    return { width, height, left, right, top, bottom, plotWidth, plotHeight, baseline: top + plotHeight };
  }

  function yAxis(chart, values, ctx, maxValue) {
    const max = Number.isFinite(maxValue) && maxValue > 0
      ? maxValue
      : values[values.length - 1] || 1;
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

  // Native <title> tooltips are what leave a ghost behind the styled one, so migrate the
  // text to data attributes at mount and remove the native tooltip.
  function migrateChartTitles(chart) {
    for (const title of [...chart.querySelectorAll("title")]) {
      const mark = title.parentElement;
      const text = title.textContent.trim();
      if (mark && text) {
        mark.setAttribute("data-tooltip", text);
        if (!mark.getAttribute("aria-label")) mark.setAttribute("aria-label", text);
      }
      title.remove();
    }

    for (const element of chart.querySelectorAll("[title]")) {
      const text = element.getAttribute("title");
      if (!text) continue;
      element.setAttribute("data-tooltip", text);
      if (!element.getAttribute("aria-label")) element.setAttribute("aria-label", text);
      element.removeAttribute("title");
    }
  }

  // Grouped tooltip payload: marks (and transparent hit overlays) that share a
  // `data-tip-index` belong to one category. Chart renderers must emit, per mark:
  //   data-tip-index         category/group index (marks with the same value group)
  //   data-tip-label         category label shown as the tooltip header
  //   data-tip-series        series name shown in the row
  //   data-tip-value         pre-formatted value shown in the row
  //   data-tip-pct           (optional) percentage shown after the value
  //   data-tip-color         (optional) CSS colour for the row swatch, or
  //   data-tip-series-class  (optional) class such as janus-openui-series-0
  // Hit overlays are transparent shapes carrying only `data-tip-index` (plus the
  // label/series/value of their group, or nothing when they sit beside marks)
  // that cover whole bands, rows, nearest-x slices or pie hit arcs.
  // Marks with only `data-tooltip` keep the legacy single-line fallback.
  function tipGroupMarks(chart, index) {
    const marks = [];
    for (const element of chart.querySelectorAll("[data-tip-index]")) {
      if (element.getAttribute("data-tip-index") === index) marks.push(element);
    }
    return marks;
  }

  function hiddenSeriesSet(chart) {
    const raw = chart && chart.getAttribute ? chart.getAttribute("data-hidden-series") : "";
    return new Set(String(raw || "").split(/\s+/).filter(Boolean));
  }

  function isHiddenSeriesMark(chart, mark) {
    const hidden = hiddenSeriesSet(chart);
    if (!hidden.size) return false;
    for (const index of hidden) {
      if (mark.classList.contains(`janus-openui-series-${index}`)) return true;
    }
    return false;
  }

  function ensureTipAria(chart) {
    for (const element of chart.querySelectorAll("[data-tip-index]")) {
      if (element.getAttribute("aria-label")) continue;
      const label = element.getAttribute("data-tip-label") || "";
      const series = element.getAttribute("data-tip-series") || "";
      const value = element.getAttribute("data-tip-value") || "";
      const detail = series ? `${series}: ${value}`.trim() : value;
      const text = [label, detail].filter(part => part).join(" · ");
      if (text) element.setAttribute("aria-label", text);
    }
  }

  function setTipHighlight(chart, activeIndex) {
    const dim = chart.getAttribute("data-tip-highlight") === "dim";
    for (const element of chart.querySelectorAll("[data-tip-index]")) {
      const isActive = activeIndex !== null && element.getAttribute("data-tip-index") === activeIndex;
      element.classList.toggle("is-hover", isActive);
      element.classList.toggle("is-dim", dim && activeIndex !== null && !isActive);
    }
  }

  function renderTipGroup(tip, chart, index) {
    const marks = tipGroupMarks(chart, index);
    if (!marks.length) return false;
    const labelled = marks.find(mark => mark.getAttribute("data-tip-label"));
    const label = labelled ? labelled.getAttribute("data-tip-label") : "";
    tip.innerHTML = "";
    tip.dataset.group = index;
    if (label) {
      const labelElement = document.createElement("div");
      labelElement.className = "janus-openui-chart-tooltip-label";
      labelElement.textContent = label;
      tip.appendChild(labelElement);
    }
    const rows = document.createElement("div");
    rows.className = "janus-openui-chart-tooltip-rows";
    for (const mark of marks) {
      // Hit overlays only resolve the group; the visible marks define the rows.
      if (mark.classList.contains("janus-openui-tip-hit")) continue;
      if (isHiddenSeriesMark(chart, mark)) continue;
      if (!mark.getAttribute("data-tip-series") && !mark.getAttribute("data-tip-value")) continue;
      const row = document.createElement("div");
      row.className = "janus-openui-chart-tooltip-row";
      const swatch = document.createElement("i");
      swatch.className = "janus-openui-chart-tooltip-swatch";
      const seriesClass = mark.getAttribute("data-tip-series-class");
      if (seriesClass) swatch.classList.add(...seriesClass.split(/\s+/).filter(Boolean));
      const color = mark.getAttribute("data-tip-color");
      if (color) swatch.style.backgroundColor = color;
      row.appendChild(swatch);
      const seriesElement = document.createElement("span");
      seriesElement.className = "janus-openui-chart-tooltip-series";
      seriesElement.textContent = mark.getAttribute("data-tip-series") || "";
      row.appendChild(seriesElement);
      const valueElement = document.createElement("span");
      valueElement.className = "janus-openui-chart-tooltip-value";
      valueElement.textContent = mark.getAttribute("data-tip-value") || "";
      row.appendChild(valueElement);
      const pct = mark.getAttribute("data-tip-pct");
      if (pct) {
        const pctElement = document.createElement("span");
        pctElement.className = "janus-openui-chart-tooltip-pct";
        pctElement.textContent = pct;
        row.appendChild(pctElement);
      }
      rows.appendChild(row);
    }
    // A group of bare overlays still shows its label with no rows.
    tip.appendChild(rows);
    return true;
  }

  function nearestScatterDot(chart, clientX, clientY) {
    let best = null;
    let bestDistance = 30;
    for (const dot of chart.querySelectorAll(".janus-openui-scatter-dot")) {
      const rect = dot.getBoundingClientRect();
      const dx = clientX - (rect.left + rect.width / 2);
      const dy = clientY - (rect.top + rect.height / 2);
      const distance = Math.hypot(dx, dy);
      if (distance <= bestDistance) {
        best = dot;
        bestDistance = distance;
      }
    }
    return best;
  }

  function attachLegendToggle(chart, hideNow) {
    const legend = chart.querySelector(".janus-openui-legend");
    if (!legend) return () => {};
    const items = Array.from(legend.querySelectorAll("[data-legend-index]"));
    if (!items.length) return () => {};

    // Pie/radial/stacked charts do not reflow when a series disappears, so a
    // legend click highlights that series instead of hiding it.
    const highlightMode = (typeof chart.matches === "function"
      && chart.matches(".janus-openui-pie, .janus-openui-radial, .janus-openui-single-stacked"))
      || chart.getAttribute("data-chart-variant") === "stacked";

    const seriesMarks = () => Array.from(chart.querySelectorAll("[data-tip-series-class]"));

    const clearHighlight = () => {
      for (const mark of chart.querySelectorAll(".is-legend-hover, .is-legend-dim")) {
        mark.classList.remove("is-legend-hover", "is-legend-dim");
      }
      items.forEach(item => item.removeAttribute("data-active"));
      chart.removeAttribute("data-legend-active");
    };

    const applyHighlight = index => {
      const targetClass = `janus-openui-series-${index}`;
      for (const mark of seriesMarks()) {
        const classes = String(mark.getAttribute("data-tip-series-class") || "").split(/\s+/);
        const active = classes.includes(targetClass);
        mark.classList.toggle("is-legend-hover", active);
        mark.classList.toggle("is-legend-dim", !active);
      }
      items.forEach(item => {
        item.setAttribute("data-active", item.getAttribute("data-legend-index") === index ? "true" : "false");
      });
    };

    const sync = () => {
      if (highlightMode) {
        const active = chart.getAttribute("data-legend-active");
        if (active != null) applyHighlight(active);
        else items.forEach(item => item.removeAttribute("data-active"));
        return;
      }
      const hidden = hiddenSeriesSet(chart);
      items.forEach(item => {
        const isHidden = hidden.has(item.getAttribute("data-legend-index"));
        item.setAttribute("data-hidden", isHidden ? "true" : "false");
      });
    };

    const toggle = item => {
      const index = item.getAttribute("data-legend-index");
      if (index == null) return;
      if (highlightMode) {
        if (chart.getAttribute("data-legend-active") === index) {
          clearHighlight();
        } else {
          chart.setAttribute("data-legend-active", index);
          applyHighlight(index);
        }
        hideNow();
        return;
      }
      const hidden = hiddenSeriesSet(chart);
      if (hidden.has(index)) {
        hidden.delete(index);
      } else if (hidden.size < items.length - 1) {
        hidden.add(index);
      } else {
        // React keeps at least one series visible.
        return;
      }
      if (hidden.size) chart.setAttribute("data-hidden-series", Array.from(hidden).join(" "));
      else chart.removeAttribute("data-hidden-series");
      sync();
      hideNow();
    };

    const targetItem = event => {
      const target = event.target && event.target.closest
        ? event.target.closest("[data-legend-index]")
        : null;
      return target && legend.contains(target) ? target : null;
    };
    const onClick = event => {
      const item = targetItem(event);
      if (!item) return;
      event.preventDefault();
      toggle(item);
    };
    const onKeyDown = event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const item = targetItem(event);
      if (!item) return;
      event.preventDefault();
      toggle(item);
    };

    legend.addEventListener("click", onClick);
    legend.addEventListener("keydown", onKeyDown);
    sync();
    return () => {
      legend.removeEventListener("click", onClick);
      legend.removeEventListener("keydown", onKeyDown);
    };
  }

  function attachChartTooltip(chart) {
    if (!chart) return undefined;
    if (chart.__janusTooltipCleanup) return chart.__janusTooltipCleanup;

    migrateChartTitles(chart);
    ensureTipAria(chart);

    const tip = document.createElement("div");
    tip.className = "janus-openui-chart-tooltip";
    tip.setAttribute("role", "tooltip");
    tip.hidden = true;
    chart.appendChild(tip);

    let hideTimer = 0;
    let activeIndex = null;
    const hideNow = () => {
      clearTimeout(hideTimer);
      hideTimer = 0;
      activeIndex = null;
      delete tip.dataset.group;
      tip.hidden = true;
      setTipHighlight(chart, null);
    };
    const scheduleHide = () => {
      clearTimeout(hideTimer);
      hideTimer = setTimeout(hideNow, 80);
    };
    const position = (clientX, clientY) => {
      const rect = chart.getBoundingClientRect();
      const width = chart.clientWidth || rect.width;
      const height = chart.clientHeight || rect.height;
      const left = Math.max(4, Math.min(clientX - rect.left + 12, width - tip.offsetWidth - 4));
      const top = Math.max(4, Math.min(clientY - rect.top + 12, height - tip.offsetHeight - 4));
      tip.style.left = `${left}px`;
      tip.style.top = `${top}px`;
    };

    const move = event => {
      let target = event.target && event.target.closest
        ? event.target.closest("[data-tip-index],[data-tooltip]")
        : null;

      // Scatter has a transparent plot catcher; resolve the nearest dot within 30px.
      if ((!target || !target.getAttribute("data-tip-index")) && event.target && event.target.closest
        && event.target.closest(".janus-openui-scatter-hit")
        && typeof event.clientX === "number") {
        target = nearestScatterDot(chart, event.clientX, event.clientY) || target;
      }

      if (!target || !chart.contains(target)) return scheduleHide();

      const index = target.getAttribute ? target.getAttribute("data-tip-index") : null;
      if (index) {
        if (index !== activeIndex || tip.hidden || tip.dataset.group !== index) {
          if (!renderTipGroup(tip, chart, index)) return scheduleHide();
          activeIndex = index;
          setTipHighlight(chart, index);
        }
        clearTimeout(hideTimer);
        tip.hidden = false;
        if (typeof event.clientX === "number" && typeof event.clientY === "number") {
          position(event.clientX, event.clientY);
        }
        return;
      }

      const text = target.getAttribute("data-tooltip");
      if (!text) return scheduleHide();
      if (activeIndex !== null) {
        activeIndex = null;
        delete tip.dataset.group;
        setTipHighlight(chart, null);
      }
      clearTimeout(hideTimer);
      tip.textContent = text;
      tip.hidden = false;
      if (typeof event.clientX === "number" && typeof event.clientY === "number") {
        position(event.clientX, event.clientY);
      }
    };

    chart.addEventListener("pointermove", move);
    chart.addEventListener("pointerleave", hideNow);
    chart.addEventListener("pointercancel", hideNow);
    const legendCleanup = attachLegendToggle(chart, hideNow);

    const cleanup = () => {
      clearTimeout(hideTimer);
      chart.removeEventListener("pointermove", move);
      chart.removeEventListener("pointerleave", hideNow);
      chart.removeEventListener("pointercancel", hideNow);
      legendCleanup();
      setTipHighlight(chart, null);
      tip.remove();
      delete chart.__janusTooltipCleanup;
    };

    chart.__janusTooltipCleanup = cleanup;
    return cleanup;
  }

  function chartTooltips(render) {
    return {
      render,
      mount(container) {
        const chart = container.matches && container.matches(".janus-openui-chart")
          ? container
          : container.querySelector(".janus-openui-chart");
        return attachChartTooltip(chart);
      }
    };
  }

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
        let tooltipCleanup = null;

        const draw = () => {
          const width = Math.round(current.getBoundingClientRect().width);
          if (!width || Math.abs(width - lastWidth) < 2) return;
          lastWidth = width;

          const holder = document.createElement("div");
          holder.innerHTML = render({ ...props, __width: width }, ctx);
          const next = holder.firstElementChild;
          if (!next) return;

          const previous = current;
          if (previous.__janusTooltipCleanup) previous.__janusTooltipCleanup();
          const hiddenSeries = previous.getAttribute("data-hidden-series");
          if (hiddenSeries) next.setAttribute("data-hidden-series", hiddenSeries);
          const activeLegend = previous.getAttribute("data-legend-active");
          if (activeLegend != null) next.setAttribute("data-legend-active", activeLegend);
          previous.replaceWith(next);
          current = next;
          tooltipCleanup = attachChartTooltip(current);

          // Observe the chart itself: the mount container can be display:contents.
          if (observer) {
            observer.unobserve(previous);
            observer.observe(next);
          }
        };

        draw();
        if (!tooltipCleanup) tooltipCleanup = attachChartTooltip(current);

        if (typeof ResizeObserver === "function") {
          observer = new ResizeObserver(draw);
          observer.observe(current);
        }

        return () => {
          if (observer) observer.disconnect();
          if (tooltipCleanup) tooltipCleanup();
        };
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
    chartTooltips,
    responsiveChart,
    attachChartTooltip,
    migrateChartTitles,
    uid
  };
})();
