// Chart renderers. Append new components inside this IIFE.
(function () {
  const J = JanusOpenUI;

  janus.openui.register("Series", () => "");

  janus.openui.register("BarChart", J.responsiveChart((props, ctx) => {
    const labels = J.strings(props.labels);
    const series = J.records(props.series);
    if (!labels.length || !series.length) return J.empty(ctx, "No data.");
    const values = series.map(item => J.numbers(item.values));
    const stacked = props.variant === "stacked";
    const chart = J.frame(props, 180);
    const maxValue = stacked
      ? Math.max(...labels.map((_, index) => values.reduce((sum, row) => sum + Math.max(0, row[index] || 0), 0)), 1)
      : Math.max(...values.flat().map(value => Math.max(0, value || 0)), 1);
    const axis = J.axisTicks(maxValue);
    const max = axis.max;
    const groupWidth = chart.plotWidth / labels.length;
    const barWidth = Math.max(3, Math.min(26, (groupWidth * 0.62) / (stacked ? 1 : series.length)));
    const centers = [];
    let bars = "";
    let hits = "";

    labels.forEach((label, index) => {
      centers.push(chart.left + index * groupWidth + groupWidth / 2);
      hits += `<rect class="janus-openui-tip-hit" x="${(chart.left + index * groupWidth).toFixed(1)}" y="${chart.top.toFixed(1)}" width="${groupWidth.toFixed(1)}" height="${chart.plotHeight.toFixed(1)}" fill="transparent" data-tip-index="${index}" data-tip-label="${ctx.escape(label)}"><title>${ctx.escape(label)}</title></rect>`;
      if (stacked) {
        let cumulative = 0;
        series.forEach((item, seriesIndex) => {
          const value = Math.max(0, values[seriesIndex][index] || 0);
          const barHeight = (value / max) * chart.plotHeight;
          const x = chart.left + index * groupWidth + (groupWidth - barWidth) / 2;
          const y = chart.baseline - cumulative - barHeight;
          if (barHeight > 0) {
            bars += `<rect class="janus-openui-series-${seriesIndex % J.SERIES_COUNT} janus-openui-tip-mark" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barWidth.toFixed(1)}" height="${barHeight.toFixed(1)}" data-tip-index="${index}" data-tip-label="${ctx.escape(labels[index])}" data-tip-series="${ctx.escape(String(item.category ?? ""))}" data-tip-value="${ctx.escape(ctx.formatNumber(value))}" data-tip-series-class="janus-openui-series-${seriesIndex % J.SERIES_COUNT}"><title>${ctx.escape(`${labels[index]} · ${item.category}: ${ctx.formatNumber(value)}`)}</title></rect>`;
          }
          cumulative += barHeight;
        });
      } else {
        const groupStart = chart.left + index * groupWidth + (groupWidth - barWidth * series.length) / 2;
        series.forEach((item, seriesIndex) => {
          const value = Math.max(0, values[seriesIndex][index] || 0);
          const barHeight = (value / max) * chart.plotHeight;
          const x = groupStart + seriesIndex * barWidth;
          const y = chart.baseline - barHeight;
          if (barHeight > 0) {
            bars += `<rect class="janus-openui-series-${seriesIndex % J.SERIES_COUNT} janus-openui-tip-mark" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(2, barWidth - 1).toFixed(1)}" height="${barHeight.toFixed(1)}" data-tip-index="${index}" data-tip-label="${ctx.escape(labels[index])}" data-tip-series="${ctx.escape(String(item.category ?? ""))}" data-tip-value="${ctx.escape(ctx.formatNumber(value))}" data-tip-series-class="janus-openui-series-${seriesIndex % J.SERIES_COUNT}"><title>${ctx.escape(`${labels[index]} · ${item.category}: ${ctx.formatNumber(value)}`)}</title></rect>`;
          }
        });
      }
    });

    return `<div class="janus-openui-chart" data-tip-highlight="dim">${J.yLabel(props, ctx)}<svg viewBox="0 0 ${chart.width} ${chart.height}" role="img" aria-label="${ctx.escape("Bar chart")}">${J.yAxis(chart, axis.values, ctx)}${hits}${bars}${J.xTicks(chart, labels, centers, ctx)}</svg>${J.xLabel(props, ctx)}${J.legend(series.map(item => ({ label: item.category })), ctx)}</div>`;
  }));

  janus.openui.register("LineChart", J.responsiveChart((props, ctx) => {
    const labels = J.strings(props.labels);
    const series = J.records(props.series);
    if (!labels.length || !series.length) return J.empty(ctx, "No data.");
    const values = series.map(item => J.numbers(item.values));
    const chart = J.frame(props, 180);
    const axis = J.axisTicks(Math.max(...values.flat().map(value => Math.max(0, value || 0)), 1));
    const max = axis.max;
    const step = labels.length > 1 ? chart.plotWidth / (labels.length - 1) : 0;
    const positions = labels.map((_, index) => labels.length > 1 ? chart.left + step * index : chart.left + chart.plotWidth / 2);
    const stepped = props.variant === "step";
    let paths = "";
    let dots = "";

    let hits = "";
    labels.forEach((label, index) => {
      let x0;
      let x1;
      if (labels.length === 1) {
        x0 = chart.left;
        x1 = chart.left + chart.plotWidth;
      } else if (index === 0) {
        x0 = chart.left;
        x1 = (positions[0] + positions[1]) / 2;
      } else if (index === labels.length - 1) {
        x0 = (positions[index - 1] + positions[index]) / 2;
        x1 = chart.left + chart.plotWidth;
      } else {
        x0 = (positions[index - 1] + positions[index]) / 2;
        x1 = (positions[index] + positions[index + 1]) / 2;
      }
      hits += `<rect class="janus-openui-tip-hit" x="${x0.toFixed(1)}" y="${chart.top.toFixed(1)}" width="${(x1 - x0).toFixed(1)}" height="${chart.plotHeight.toFixed(1)}" fill="transparent" data-tip-index="${index}" data-tip-label="${ctx.escape(label)}"><title>${ctx.escape(label)}</title></rect>`;
    });

    values.forEach((row, seriesIndex) => {
      let path = "";
      let penDown = false;
      row.forEach((value, index) => {
        if (value === null) {
          penDown = false;
          return;
        }
        const x = positions[index];
        const y = chart.baseline - (Math.max(0, value) / max) * chart.plotHeight;
        if (!penDown) {
          path += ` M${x.toFixed(1)} ${y.toFixed(1)}`;
          penDown = true;
        } else if (stepped) {
          path += ` H${x.toFixed(1)} V${y.toFixed(1)}`;
        } else {
          // "natural" falls back to a straight line until a spline is worth the code.
          path += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
        }
        dots += `<circle class="janus-openui-series-${seriesIndex % J.SERIES_COUNT} janus-openui-tip-mark" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.5" data-tip-index="${index}" data-tip-label="${ctx.escape(labels[index])}" data-tip-series="${ctx.escape(String(series[seriesIndex].category ?? ""))}" data-tip-value="${ctx.escape(ctx.formatNumber(value))}" data-tip-series-class="janus-openui-series-${seriesIndex % J.SERIES_COUNT}"><title>${ctx.escape(`${labels[index]} · ${series[seriesIndex].category}: ${ctx.formatNumber(value)}`)}</title></circle>`;
      });
      if (path) paths += `<path class="janus-openui-line janus-openui-series-${seriesIndex % J.SERIES_COUNT}" d="${path.trim()}"/>`;
    });

    return `<div class="janus-openui-chart" data-tip-highlight="dim">${J.yLabel(props, ctx)}<svg viewBox="0 0 ${chart.width} ${chart.height}" role="img" aria-label="${ctx.escape("Line chart")}">${J.yAxis(chart, axis.values, ctx)}${hits}${paths}${dots}${J.xTicks(chart, labels, positions, ctx)}</svg>${J.xLabel(props, ctx)}${J.legend(series.map(item => ({ label: item.category })), ctx)}</div>`;
  }));

  janus.openui.register("PieChart", J.chartTooltips((props, ctx) => {
    const labels = J.strings(props.labels);
    const values = J.numbers(props.values).map(value => Math.max(0, value || 0));
    const total = values.reduce((sum, value) => sum + value, 0);
    if (!labels.length || !values.length || total <= 0) return J.empty(ctx, "No data.");
    const donut = props.variant === "donut";
    const semi = props.appearance === "semiCircular";
    const inner = donut ? 26 : 0;
    const radius = 46;
    const cx = 60;
    const cy = 60;
    const start = semi ? -Math.PI : -Math.PI / 2;
    const sweep = semi ? Math.PI : Math.PI * 2;
    let angle = start;
    let slices = "";

    values.forEach((value, index) => {
      const end = angle + (value / total) * sweep;
      if (value > 0 && end - angle > 0.0005) {
        const mid = (angle + end) / 2;
        const cls = `janus-openui-series-${index % J.SERIES_COUNT}`;
        const pct = J.formatPercent(value, total);
        const tip = `data-tip-index="${index}" data-tip-label="${ctx.escape(labels[index])}" data-tip-series="${ctx.escape(labels[index])}" data-tip-value="${ctx.escape(ctx.formatNumber(value))}" data-tip-pct="${ctx.escape(pct)}" data-tip-series-class="${cls}"`;
        slices += `<g class="janus-openui-pie-group" ${tip} style="--tx:${(Math.cos(mid) * 8).toFixed(1)}px;--ty:${(Math.sin(mid) * 8).toFixed(1)}px" aria-label="${ctx.escape(`${labels[index]}: ${ctx.formatNumber(value)} (${pct})`)}">`
          + `<path class="janus-openui-tip-hit" d="${J.arcPath(cx, cy, radius + 8, inner, angle, end)}" aria-hidden="true"></path>`
          + `<path class="${cls} janus-openui-pie-slice" fill-rule="evenodd" d="${J.arcPath(cx, cy, radius, inner, angle, end)}"></path></g>`;
      }
      angle = end;
    });

    const center = donut
      ? `<text class="janus-openui-donut-total" x="${cx}" y="${semi ? 48 : 56}" text-anchor="middle">${ctx.escape(ctx.formatNumber(total))}</text><text class="janus-openui-donut-label" x="${cx}" y="${semi ? 58 : 70}" text-anchor="middle">Total</text>`
      : "";
    const items = labels.map((label, index) => ({ label, value: values[index] }));
    const className = `janus-openui-chart janus-openui-pie${donut ? " janus-openui-pie-donut" : ""}${semi ? " janus-openui-pie-semi" : ""}`;
    return `<div class="${className}" data-tip-highlight="dim"><svg viewBox="0 0 120 ${semi ? 66 : 120}" role="img" aria-label="${ctx.escape("Pie chart")}">${slices}${center}</svg>${J.legend(items, ctx, total)}</div>`;
  }));

  janus.openui.register("Slice", () => "");

  janus.openui.register("ScatterSeries", () => "");

  janus.openui.register("Point", () => "");

  // Labels plus numeric values, from plucked arrays or from Slice containers.
  function slicePairs(props) {
    const labels = J.strings(props.labels);
    const raw = Array.isArray(props.values) ? props.values : [];
    if (raw.length) {
      return labels.map((label, index) => {
        const value = raw[index];
        return { label, value: typeof value === "number" && Number.isFinite(value) ? Math.max(0, value) : 0 };
      });
    }
    return J.records(props.labels)
      .filter(item => typeof item.category !== "undefined" || typeof item.value !== "undefined")
      .map(item => ({
        label: String(item.category ?? ""),
        value: typeof item.value === "number" && Number.isFinite(item.value) ? Math.max(0, item.value) : 0
      }));
  }

  janus.openui.register("AreaChart", J.responsiveChart((props, ctx) => {
    const labels = J.strings(props.labels);
    const series = J.records(props.series);
    if (!labels.length || !series.length) return J.empty(ctx, "No data.");
    const values = series.map(item => J.numbers(item.values));
    const chart = J.frame(props, 180);
    const axis = J.axisTicks(Math.max(...values.flat().map(value => Math.max(0, value || 0)), 1));
    const max = axis.max;
    const step = labels.length > 1 ? chart.plotWidth / (labels.length - 1) : 0;
    const positions = labels.map((_, index) => labels.length > 1 ? chart.left + step * index : chart.left + chart.plotWidth / 2);
    const stepped = props.variant === "step";
    const yOf = value => chart.baseline - (Math.max(0, value) / max) * chart.plotHeight;
    let areas = "";
    let paths = "";
    let dots = "";

    let hits = "";
    labels.forEach((label, index) => {
      let x0;
      let x1;
      if (labels.length === 1) {
        x0 = chart.left;
        x1 = chart.left + chart.plotWidth;
      } else if (index === 0) {
        x0 = chart.left;
        x1 = (positions[0] + positions[1]) / 2;
      } else if (index === labels.length - 1) {
        x0 = (positions[index - 1] + positions[index]) / 2;
        x1 = chart.left + chart.plotWidth;
      } else {
        x0 = (positions[index - 1] + positions[index]) / 2;
        x1 = (positions[index] + positions[index + 1]) / 2;
      }
      hits += `<rect class="janus-openui-tip-hit" x="${x0.toFixed(1)}" y="${chart.top.toFixed(1)}" width="${(x1 - x0).toFixed(1)}" height="${chart.plotHeight.toFixed(1)}" fill="transparent" data-tip-index="${index}" data-tip-label="${ctx.escape(label)}"><title>${ctx.escape(label)}</title></rect>`;
    });

    values.forEach((row, seriesIndex) => {
      const cls = `janus-openui-series-${seriesIndex % J.SERIES_COUNT}`;
      const flush = segment => {
        if (!segment.length) return;
        let d = `M${segment[0].x.toFixed(1)} ${segment[0].y.toFixed(1)}`;
        for (let index = 1; index < segment.length; index += 1) {
          if (stepped) d += ` H${segment[index].x.toFixed(1)} V${segment[index].y.toFixed(1)}`;
          else d += ` L${segment[index].x.toFixed(1)} ${segment[index].y.toFixed(1)}`;
        }
        paths += `<path class="janus-openui-line ${cls}" d="${d}"/>`;
        const first = segment[0];
        const last = segment[segment.length - 1];
        areas += `<path class="janus-openui-area ${cls}" d="${d} L${last.x.toFixed(1)} ${chart.baseline.toFixed(1)} L${first.x.toFixed(1)} ${chart.baseline.toFixed(1)} Z"/>`;
      };
      let segment = [];
      row.forEach((value, index) => {
        if (value === null) {
          flush(segment);
          segment = [];
          return;
        }
        const x = positions[index];
        const y = yOf(value);
        segment.push({ x, y });
        dots += `<circle class="${cls} janus-openui-tip-mark" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.5" data-tip-index="${index}" data-tip-label="${ctx.escape(labels[index])}" data-tip-series="${ctx.escape(String(series[seriesIndex].category ?? ""))}" data-tip-value="${ctx.escape(ctx.formatNumber(value))}" data-tip-series-class="${cls}"><title>${ctx.escape(`${labels[index]} · ${series[seriesIndex].category}: ${ctx.formatNumber(value)}`)}</title></circle>`;
      });
      flush(segment);
    });

    return `<div class="janus-openui-chart" data-tip-highlight="dim">${J.yLabel(props, ctx)}<svg viewBox="0 0 ${chart.width} ${chart.height}" role="img" aria-label="${ctx.escape("Area chart")}">${J.yAxis(chart, axis.values, ctx)}${hits}${areas}${paths}${dots}${J.xTicks(chart, labels, positions, ctx)}</svg>${J.xLabel(props, ctx)}${J.legend(series.map(item => ({ label: item.category })), ctx)}</div>`;
  }));

  janus.openui.register("HorizontalBarChart", J.responsiveChart((props, ctx) => {
    let labels = J.strings(props.labels);
    let series = J.records(props.series);
    const raw = Array.isArray(props.series) ? props.series : [];
    if (!series.length && raw.length && Array.isArray(raw[0])) {
      const names = labels.slice(1);
      if (names.length) {
        series = names.map((name, nameIndex) => ({
          category: name,
          values: raw.map(row => (Array.isArray(row) ? row[nameIndex + 1] : null))
        }));
        labels = raw.map(row => String(row[0] ?? ""));
      }
    }
    if (!labels.length || !series.length) return J.empty(ctx, "No data.");
    const values = series.map(item => J.numbers(item.values));
    const stacked = props.variant === "stacked";
    const axis = J.axisTicks(stacked
      ? Math.max(...labels.map((_, index) => values.reduce((sum, row) => sum + Math.max(0, row[index] || 0), 0)), 1)
      : Math.max(...values.flat().map(value => Math.max(0, value || 0)), 1));
    const max = axis.max;
    const width = Math.max(280, Math.min(2000, Number(props.__width) || 320));
    const left = 104;
    const right = 38;
    const top = 12;
    const bottom = 36;
    const plotWidth = width - left - right;
    let barHeight = 11;
    const innerGap = 4;
    const groupGap = 10;
    const pitch = () => stacked
      ? barHeight + groupGap
      : series.length * barHeight + (series.length - 1) * innerGap + groupGap;
    const maxPlot = 420 - top - bottom;
    if (labels.length * pitch() > maxPlot) {
      barHeight = Math.max(2, barHeight * (maxPlot / (labels.length * pitch())));
    }
    const plotHeight = labels.length * pitch();
    const height = Math.max(256, Math.min(420, Math.round(top + plotHeight + bottom)));
    const baseline = top + plotHeight;
    const chart = { width, height, left, right, top, bottom, plotWidth, plotHeight, baseline };
    const xOf = value => left + (Math.max(0, value) / max) * plotWidth;

    let grid = "";
    axis.values.forEach((value, index) => {
      const x = left + (value / max) * plotWidth;
      grid += `<line class="janus-openui-grid${index === 0 ? " janus-openui-grid-zero" : ""}" x1="${x.toFixed(1)}" y1="${top}" x2="${x.toFixed(1)}" y2="${baseline}"/>`;
      grid += `<text class="janus-openui-x-tick" x="${x.toFixed(1)}" y="${(baseline + 16).toFixed(1)}" text-anchor="middle">${ctx.escape(ctx.formatNumber(value))}</text>`;
    });

    let bars = "";
    let hits = "";
    labels.forEach((label, index) => {
      const groupTop = top + index * pitch() + groupGap / 2;
      hits += `<rect class="janus-openui-tip-hit" x="${left.toFixed(1)}" y="${(top + index * pitch()).toFixed(1)}" width="${plotWidth.toFixed(1)}" height="${pitch().toFixed(1)}" fill="transparent" data-tip-index="${index}" data-tip-label="${ctx.escape(label)}"><title>${ctx.escape(label)}</title></rect>`;
      const middle = stacked
        ? groupTop + barHeight / 2
        : groupTop + (series.length * barHeight + (series.length - 1) * innerGap) / 2;
      bars += `<text class="janus-openui-y-tick" x="${left - 6}" y="${(middle + 3).toFixed(1)}" text-anchor="end">${ctx.escape(J.shortLabel(label, 17))}</text>`;
      if (stacked) {
        let cursor = left;
        series.forEach((item, seriesIndex) => {
          const value = Math.max(0, values[seriesIndex][index] || 0);
          const barWidth = (value / max) * plotWidth;
          if (barWidth > 0) {
            bars += `<rect class="janus-openui-series-${seriesIndex % J.SERIES_COUNT} janus-openui-tip-mark" x="${cursor.toFixed(1)}" y="${groupTop.toFixed(1)}" width="${barWidth.toFixed(1)}" height="${barHeight.toFixed(1)}" data-tip-index="${index}" data-tip-label="${ctx.escape(labels[index])}" data-tip-series="${ctx.escape(String(item.category ?? ""))}" data-tip-value="${ctx.escape(ctx.formatNumber(value))}" data-tip-series-class="janus-openui-series-${seriesIndex % J.SERIES_COUNT}"><title>${ctx.escape(`${labels[index]} · ${item.category}: ${ctx.formatNumber(value)}`)}</title></rect>`;
          }
          cursor += barWidth;
        });
      } else {
        series.forEach((item, seriesIndex) => {
          const value = Math.max(0, values[seriesIndex][index] || 0);
          const barWidth = (value / max) * plotWidth;
          const y = groupTop + seriesIndex * (barHeight + innerGap);
          if (barWidth > 0) {
            bars += `<rect class="janus-openui-series-${seriesIndex % J.SERIES_COUNT} janus-openui-tip-mark" x="${left}" y="${y.toFixed(1)}" width="${barWidth.toFixed(1)}" height="${barHeight.toFixed(1)}" data-tip-index="${index}" data-tip-label="${ctx.escape(labels[index])}" data-tip-series="${ctx.escape(String(item.category ?? ""))}" data-tip-value="${ctx.escape(ctx.formatNumber(value))}" data-tip-series-class="janus-openui-series-${seriesIndex % J.SERIES_COUNT}"><title>${ctx.escape(`${labels[index]} · ${item.category}: ${ctx.formatNumber(value)}`)}</title></rect>`;
          }
        });
      }
    });

    const xTitle = props.xLabel ? `<div class="janus-openui-axis-label janus-openui-x-axis-label">X-Axis: ${ctx.escape(props.xLabel)}</div>` : "";
    const yTitle = props.yLabel ? `<div class="janus-openui-axis-label janus-openui-y-axis-label">Y-Axis: ${ctx.escape(props.yLabel)}</div>` : "";
    return `<div class="janus-openui-chart" data-tip-highlight="dim"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${ctx.escape("Horizontal bar chart")}">${grid}${hits}${bars}</svg>${xTitle}${yTitle}${J.legend(series.map(item => ({ label: item.category })), ctx)}</div>`;
  }));

  janus.openui.register("RadarChart", J.responsiveChart((props, ctx) => {
    const labels = J.strings(props.labels);
    const series = J.records(props.series);
    if (labels.length < 3 || !series.length) return J.empty(ctx, "No data.");
    const values = series.map(item => J.numbers(item.values));
    const max = J.niceMax(Math.max(...values.flat().map(value => Math.max(0, value || 0)), 1));
    const width = 300;
    const height = 300;
    const cx = 150;
    const cy = 150;
    const radius = 100;
    const angleOf = index => -Math.PI / 2 + (index / labels.length) * Math.PI * 2;
    const pointOf = (index, r) => {
      const angle = angleOf(index);
      return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
    };
    const fmt = point => point.map(n => n.toFixed(1)).join(",");
    let grid = "";
    for (let ring = 1; ring <= 4; ring += 1) {
      grid += `<polygon class="janus-openui-radar-grid" points="${labels.map((_, index) => fmt(pointOf(index, (ring / 4) * radius))).join(" ")}"/>`;
    }
    labels.forEach((label, index) => {
      const [ex, ey] = pointOf(index, radius);
      grid += `<line class="janus-openui-radar-grid" x1="${cx}" y1="${cy}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}"/>`;
      const [lx, ly] = pointOf(index, radius + 15);
      const cos = Math.cos(angleOf(index));
      const anchor = cos > 0.3 ? "start" : cos < -0.3 ? "end" : "middle";
      grid += `<text class="janus-openui-x-tick" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}">${ctx.escape(J.shortLabel(label, 12))}</text>`;
    });
    let shapes = "";
    let dots = "";
    values.forEach((row, seriesIndex) => {
      const cls = `janus-openui-series-${seriesIndex % J.SERIES_COUNT}`;
      const sname = String(series[seriesIndex].category ?? "");
      const points = labels.map((_, index) => {
        const value = row[index];
        const r = value === null ? 0 : (Math.max(0, value) / max) * radius;
        return pointOf(index, r);
      });
      shapes += `<polygon class="janus-openui-radar-shape ${cls}" points="${points.map(fmt).join(" ")}" data-tip-index="${seriesIndex}" data-tip-label="${ctx.escape(sname)}" data-tip-series="${ctx.escape(sname)}" data-tip-value="${ctx.escape(row.map(value => value === null ? "-" : ctx.formatNumber(value)).join(", "))}" data-tip-series-class="${cls}" aria-label="${ctx.escape(sname)}"></polygon>`;
      points.forEach((point, index) => {
        const value = row[index];
        const vtext = value === null ? "-" : ctx.formatNumber(value);
        const tip = `data-tip-index="${seriesIndex}:${index}" data-tip-label="${ctx.escape(labels[index])}" data-tip-series="${ctx.escape(sname)}" data-tip-value="${ctx.escape(vtext)}" data-tip-series-class="${cls}"`;
        dots += `<circle class="janus-openui-tip-hit janus-openui-radar-hit" cx="${point[0].toFixed(1)}" cy="${point[1].toFixed(1)}" r="10" ${tip} aria-hidden="true"></circle>`
          + `<circle class="${cls} janus-openui-radar-dot" cx="${point[0].toFixed(1)}" cy="${point[1].toFixed(1)}" r="2.5" ${tip} aria-label="${ctx.escape(`${sname} · ${labels[index]}: ${vtext}`)}"></circle>`;
      });
    });
    return `<div class="janus-openui-chart janus-openui-radar" data-tip-highlight="dim"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${ctx.escape("Radar chart")}">${grid}${shapes}${dots}</svg>${J.legend(series.map(item => ({ label: item.category })), ctx)}</div>`;
  }));

  janus.openui.register("RadialChart", J.chartTooltips((props, ctx) => {
    const pairs = slicePairs(props);
    if (!pairs.length) return J.empty(ctx, "No data.");
    const total = pairs.reduce((sum, pair) => sum + pair.value, 0);
    if (total <= 0) return J.empty(ctx, "No data.");
    const max = Math.max(...pairs.map(pair => pair.value));
    const width = 200;
    const height = 148;
    const cx = 100;
    const cy = 74;
    const outer = 62;
    const step = pairs.length > 1 ? Math.min(15, 56 / pairs.length) : 0;
    let rings = "";
    pairs.forEach((pair, index) => {
      const r = Math.max(8, outer - index * step);
      const circ = 2 * Math.PI * r;
      const frac = max > 0 ? pair.value / max : 0;
      const cls = `janus-openui-series-${index % J.SERIES_COUNT}`;
      const pct = J.formatPercent(pair.value, total);
      const tip = `data-tip-index="${index}" data-tip-label="${ctx.escape(pair.label)}" data-tip-series="${ctx.escape(pair.label)}" data-tip-value="${ctx.escape(ctx.formatNumber(pair.value))}" data-tip-pct="${ctx.escape(pct)}" data-tip-series-class="${cls}"`;
      rings += `<circle class="janus-openui-radial-track" cx="${cx}" cy="${cy}" r="${r.toFixed(1)}"/>`;
      if (frac > 0) {
        rings += `<circle class="janus-openui-tip-hit janus-openui-radial-hit" cx="${cx}" cy="${cy}" r="${r.toFixed(1)}" ${tip} aria-hidden="true"></circle>`
          + `<circle class="janus-openui-radial-bar ${cls}" cx="${cx}" cy="${cy}" r="${r.toFixed(1)}" stroke-dasharray="${(frac * circ).toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 ${cx} ${cy})" ${tip} aria-label="${ctx.escape(`${pair.label}: ${ctx.formatNumber(pair.value)} (${pct})`)}"></circle>`;
      }
    });
    return `<div class="janus-openui-chart janus-openui-radial" data-tip-highlight="dim"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${ctx.escape("Radial chart")}">${rings}</svg>${J.legend(pairs.map(pair => ({ label: pair.label, value: pair.value })), ctx, total)}</div>`;
  }));

  janus.openui.register("SingleStackedBarChart", J.chartTooltips((props, ctx) => {
    const pairs = slicePairs(props);
    if (!pairs.length) return J.empty(ctx, "No data.");
    const total = pairs.reduce((sum, pair) => sum + pair.value, 0);
    if (total <= 0) return J.empty(ctx, "No data.");
    const width = 320;
    const height = 64;
    const x = 4;
    const y = 14;
    const barWidth = width - 8;
    const barHeight = 22;
    let segments = `<div class="janus-openui-single-stacked-track">`;
    pairs.forEach((pair, index) => {
      const percent = (pair.value / total) * 100;
      if (percent > 0) {
        const cls = `janus-openui-series-${index % J.SERIES_COUNT}`;
        const pct = J.formatPercent(pair.value, total);
        segments += `<span class="${cls} janus-openui-single-stacked-seg" style="width:${percent.toFixed(2)}%" data-tip-index="${index}" data-tip-label="${ctx.escape(pair.label)}" data-tip-series="${ctx.escape(pair.label)}" data-tip-value="${ctx.escape(ctx.formatNumber(pair.value))}" data-tip-pct="${ctx.escape(pct)}" data-tip-series-class="${cls}" aria-label="${ctx.escape(`${pair.label}: ${ctx.formatNumber(pair.value)} (${pct})`)}"></span>`;
      }
    });
    segments += `</div>`;
    return `<div class="janus-openui-chart janus-openui-single-stacked" data-tip-highlight="dim">${segments}${J.legend(pairs.map(pair => ({ label: pair.label, value: pair.value })), ctx, total, { space: true })}</div>`;
  }));

  janus.openui.register("ScatterChart", J.responsiveChart((props, ctx) => {
    const sets = J.records(props.datasets).map(item => ({
      name: String(item.name ?? ""),
      points: J.records(item.points)
        .map(point => ({
          x: typeof point.x === "number" && Number.isFinite(point.x) ? point.x : null,
          y: typeof point.y === "number" && Number.isFinite(point.y) ? point.y : null,
          z: typeof point.z === "number" && Number.isFinite(point.z) ? point.z : null
        }))
        .filter(point => point.x !== null && point.y !== null)
    }));
    const withPoints = sets.filter(set => set.points.length);
    if (!withPoints.length) return J.empty(ctx, "No data.");
    const allX = withPoints.flatMap(set => set.points.map(point => point.x));
    const allY = withPoints.flatMap(set => set.points.map(point => point.y));
    let xMin = Math.min(...allX);
    let xMax = Math.max(...allX);
    let yMin = Math.min(...allY);
    let yMax = Math.max(...allY);
    if (xMin === xMax) {
      xMin -= 1;
      xMax += 1;
    }
    if (yMin === yMax) {
      yMin -= 1;
      yMax += 1;
    }
    const padX = (xMax - xMin) * 0.05;
    const padY = (yMax - yMin) * 0.05;
    xMin -= padX;
    xMax += padX;
    yMin -= padY;
    yMax += padY;
    const chart = J.frame(props, 300);
    const xOf = value => chart.left + ((value - xMin) / (xMax - xMin)) * chart.plotWidth;
    const yOf = value => chart.baseline - ((value - yMin) / (yMax - yMin)) * chart.plotHeight;
    // React's scatter axes label the data coordinates, not a dense 5-step grid.
    const xTicks = [...new Set(allX)].sort((a, b) => a - b);
    const yTicks = [...new Set(allY)].sort((a, b) => a - b);
    let grid = "";
    yTicks.forEach(value => {
      const y = yOf(value);
      grid += `<line class="janus-openui-grid janus-openui-grid-zero" x1="${chart.left}" y1="${y.toFixed(1)}" x2="${chart.width - chart.right}" y2="${y.toFixed(1)}"/>`;
      grid += `<text class="janus-openui-y-tick" x="${chart.left - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end">${ctx.escape(ctx.formatNumber(value))}</text>`;
    });
    xTicks.forEach(value => {
      const x = xOf(value);
      grid += `<line class="janus-openui-grid" x1="${x.toFixed(1)}" y1="${chart.top}" x2="${x.toFixed(1)}" y2="${chart.baseline}"/>`;
      grid += `<text class="janus-openui-x-tick" x="${x.toFixed(1)}" y="${(chart.baseline + 16).toFixed(1)}" text-anchor="middle">${ctx.escape(ctx.formatNumber(value))}</text>`;
    });
    const zValues = withPoints.flatMap(set => set.points.map(point => point.z).filter(z => z !== null));
    const zMin = zValues.length ? Math.min(...zValues) : 0;
    const zMax = zValues.length ? Math.max(...zValues) : 0;
    let dots = "";
    withPoints.forEach((set, setIndex) => {
      const cls = `janus-openui-series-${setIndex % J.SERIES_COUNT}`;
      set.points.forEach((point, pointIndex) => {
        const r = point.z === null || zMax === zMin ? 3 : 3 + ((point.z - zMin) / (zMax - zMin)) * 3.5;
        const label = `(${ctx.formatNumber(point.x)}, ${ctx.formatNumber(point.y)})`;
        dots += `<circle class="${cls} janus-openui-scatter-dot" cx="${xOf(point.x).toFixed(1)}" cy="${yOf(point.y).toFixed(1)}" r="${r.toFixed(1)}" data-base-r="${r.toFixed(1)}" data-tip-index="${setIndex}:${pointIndex}" data-tip-label="${ctx.escape(label)}" data-tip-series="${ctx.escape(set.name)}" data-tip-value="${ctx.escape(label)}" data-tip-series-class="${cls}" aria-label="${ctx.escape(`${set.name} ${label}`)}"></circle>`;
      });
    });
    const plotHit = `<rect class="janus-openui-tip-hit janus-openui-scatter-hit" x="${chart.left}" y="${chart.top}" width="${chart.plotWidth}" height="${chart.plotHeight}"></rect>`;
    const xTitle = props.xLabel ? `<div class="janus-openui-axis-label janus-openui-x-axis-label">X-Axis: ${ctx.escape(props.xLabel)}</div>` : "";
    const yTitle = props.yLabel ? `<div class="janus-openui-axis-label janus-openui-y-axis-label">Y-Axis: ${ctx.escape(props.yLabel)}</div>` : "";
    return `<div class="janus-openui-chart" data-tip-highlight="dim"><svg viewBox="0 0 ${chart.width} ${chart.height}" role="img" aria-label="${ctx.escape("Scatter chart")}">${grid}${plotHit}${dots}</svg>${xTitle}${yTitle}${J.legend(withPoints.map(set => ({ label: set.name })), ctx)}</div>`;
  }));
})();
