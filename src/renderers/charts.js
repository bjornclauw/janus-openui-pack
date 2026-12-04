// Chart renderers. Append new components inside this IIFE.
(function () {
  const J = JanusOpenUI;

  janus.openui.register("Series", () => "");

  janus.openui.register("BarChart", (props, ctx) => {
    const labels = J.strings(props.labels);
    const series = J.records(props.series);
    if (!labels.length || !series.length) return J.empty(ctx, "No data.");
    const values = series.map(item => J.numbers(item.values));
    const stacked = props.variant === "stacked";
    const chart = J.frame(props, 180);
    const maxValue = stacked
      ? Math.max(...labels.map((_, index) => values.reduce((sum, row) => sum + Math.max(0, row[index] || 0), 0)), 1)
      : Math.max(...values.flat().map(value => Math.max(0, value || 0)), 1);
    const max = J.niceMax(maxValue);
    const groupWidth = chart.plotWidth / labels.length;
    const barWidth = Math.max(3, Math.min(26, (groupWidth * 0.62) / (stacked ? 1 : series.length)));
    const centers = [];
    let bars = "";

    labels.forEach((label, index) => {
      centers.push(chart.left + index * groupWidth + groupWidth / 2);
      if (stacked) {
        let cumulative = 0;
        series.forEach((item, seriesIndex) => {
          const value = Math.max(0, values[seriesIndex][index] || 0);
          const barHeight = (value / max) * chart.plotHeight;
          const x = chart.left + index * groupWidth + (groupWidth - barWidth) / 2;
          const y = chart.baseline - cumulative - barHeight;
          if (barHeight > 0) {
            bars += `<rect class="janus-openui-series-${seriesIndex % J.SERIES_COUNT}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barWidth.toFixed(1)}" height="${barHeight.toFixed(1)}"><title>${ctx.escape(`${item.category}: ${ctx.formatNumber(value)}`)}</title></rect>`;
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
            bars += `<rect class="janus-openui-series-${seriesIndex % J.SERIES_COUNT}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(2, barWidth - 1).toFixed(1)}" height="${barHeight.toFixed(1)}"><title>${ctx.escape(`${item.category}: ${ctx.formatNumber(value)}`)}</title></rect>`;
          }
        });
      }
    });

    return `<div class="janus-openui-chart"><svg viewBox="0 0 ${chart.width} ${chart.height}" role="img" aria-label="${ctx.escape("Bar chart")}">${J.yAxis(chart, max, ctx)}${bars}${J.xTicks(chart, labels, centers, ctx)}${J.axisLabels(chart, props, ctx)}</svg>${J.legend(series.map(item => ({ label: item.category })), ctx)}</div>`;
  });

  janus.openui.register("LineChart", (props, ctx) => {
    const labels = J.strings(props.labels);
    const series = J.records(props.series);
    if (!labels.length || !series.length) return J.empty(ctx, "No data.");
    const values = series.map(item => J.numbers(item.values));
    const chart = J.frame(props, 180);
    const max = J.niceMax(Math.max(...values.flat().map(value => Math.max(0, value || 0)), 1));
    const step = labels.length > 1 ? chart.plotWidth / (labels.length - 1) : 0;
    const positions = labels.map((_, index) => labels.length > 1 ? chart.left + step * index : chart.left + chart.plotWidth / 2);
    const stepped = props.variant === "step";
    let paths = "";
    let dots = "";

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
        dots += `<circle class="janus-openui-series-${seriesIndex % J.SERIES_COUNT}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.5"><title>${ctx.escape(`${series[seriesIndex].category}: ${ctx.formatNumber(value)}`)}</title></circle>`;
      });
      if (path) paths += `<path class="janus-openui-line janus-openui-series-${seriesIndex % J.SERIES_COUNT}" d="${path.trim()}"/>`;
    });

    return `<div class="janus-openui-chart"><svg viewBox="0 0 ${chart.width} ${chart.height}" role="img" aria-label="${ctx.escape("Line chart")}">${J.yAxis(chart, max, ctx)}${paths}${dots}${J.xTicks(chart, labels, positions, ctx)}${J.axisLabels(chart, props, ctx)}</svg>${J.legend(series.map(item => ({ label: item.category })), ctx)}</div>`;
  });

  janus.openui.register("PieChart", (props, ctx) => {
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
      slices += `<path class="janus-openui-series-${index % J.SERIES_COUNT}" fill-rule="evenodd" d="${J.arcPath(cx, cy, radius, inner, angle, end)}"><title>${ctx.escape(`${labels[index]}: ${ctx.formatNumber(value)}`)}</title></path>`;
      angle = end;
    });

    const center = donut
      ? `<text class="janus-openui-donut-total" x="${cx}" y="${semi ? 48 : 56}" text-anchor="middle">${ctx.escape(ctx.formatNumber(total))}</text><text class="janus-openui-donut-label" x="${cx}" y="${semi ? 58 : 70}" text-anchor="middle">Total</text>`
      : "";
    const items = labels.map((label, index) => ({ label, value: values[index] }));
    const className = `janus-openui-chart janus-openui-pie${donut ? " janus-openui-pie-donut" : ""}${semi ? " janus-openui-pie-semi" : ""}`;
    return `<div class="${className}"><svg viewBox="0 0 120 ${semi ? 66 : 120}" role="img" aria-label="${ctx.escape("Pie chart")}">${slices}${center}</svg>${J.legend(items, ctx, total)}</div>`;
  });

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

  janus.openui.register("AreaChart", (props, ctx) => {
    const labels = J.strings(props.labels);
    const series = J.records(props.series);
    if (!labels.length || !series.length) return J.empty(ctx, "No data.");
    const values = series.map(item => J.numbers(item.values));
    const chart = J.frame(props, 180);
    const max = J.niceMax(Math.max(...values.flat().map(value => Math.max(0, value || 0)), 1));
    const step = labels.length > 1 ? chart.plotWidth / (labels.length - 1) : 0;
    const positions = labels.map((_, index) => labels.length > 1 ? chart.left + step * index : chart.left + chart.plotWidth / 2);
    const stepped = props.variant === "step";
    const yOf = value => chart.baseline - (Math.max(0, value) / max) * chart.plotHeight;
    let areas = "";
    let paths = "";
    let dots = "";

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
        dots += `<circle class="${cls}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.5"><title>${ctx.escape(`${series[seriesIndex].category}: ${ctx.formatNumber(value)}`)}</title></circle>`;
      });
      flush(segment);
    });

    return `<div class="janus-openui-chart"><svg viewBox="0 0 ${chart.width} ${chart.height}" role="img" aria-label="${ctx.escape("Area chart")}">${J.yAxis(chart, max, ctx)}${areas}${paths}${dots}${J.xTicks(chart, labels, positions, ctx)}${J.axisLabels(chart, props, ctx)}</svg>${J.legend(series.map(item => ({ label: item.category })), ctx)}</div>`;
  });

  janus.openui.register("HorizontalBarChart", (props, ctx) => {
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
    const max = J.niceMax(stacked
      ? Math.max(...labels.map((_, index) => values.reduce((sum, row) => sum + Math.max(0, row[index] || 0), 0)), 1)
      : Math.max(...values.flat().map(value => Math.max(0, value || 0)), 1));
    const width = 320;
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
    const height = Math.max(120, Math.min(420, Math.round(top + plotHeight + bottom)));
    const baseline = top + plotHeight;
    const chart = { width, height, left, right, top, bottom, plotWidth, plotHeight, baseline };
    const xOf = value => left + (Math.max(0, value) / max) * plotWidth;

    let grid = "";
    for (let index = 0; index <= 4; index += 1) {
      const x = left + (index / 4) * plotWidth;
      grid += `<line class="janus-openui-grid${index === 0 ? " janus-openui-grid-zero" : ""}" x1="${x.toFixed(1)}" y1="${top}" x2="${x.toFixed(1)}" y2="${baseline}"/>`;
      grid += `<text class="janus-openui-x-tick" x="${x.toFixed(1)}" y="${(baseline + 16).toFixed(1)}" text-anchor="middle">${ctx.escape(ctx.formatNumber((max * index) / 4))}</text>`;
    }

    let bars = "";
    labels.forEach((label, index) => {
      const groupTop = top + index * pitch() + groupGap / 2;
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
            bars += `<rect class="janus-openui-series-${seriesIndex % J.SERIES_COUNT}" x="${cursor.toFixed(1)}" y="${groupTop.toFixed(1)}" width="${barWidth.toFixed(1)}" height="${barHeight.toFixed(1)}"><title>${ctx.escape(`${item.category}: ${ctx.formatNumber(value)}`)}</title></rect>`;
          }
          cursor += barWidth;
        });
        const total = values.reduce((sum, row) => sum + Math.max(0, row[index] || 0), 0);
        bars += `<text class="janus-openui-bar-value" x="${(cursor + 4).toFixed(1)}" y="${(middle + 3).toFixed(1)}">${ctx.escape(ctx.formatNumber(total))}</text>`;
      } else {
        series.forEach((item, seriesIndex) => {
          const value = Math.max(0, values[seriesIndex][index] || 0);
          const barWidth = (value / max) * plotWidth;
          const y = groupTop + seriesIndex * (barHeight + innerGap);
          if (barWidth > 0) {
            bars += `<rect class="janus-openui-series-${seriesIndex % J.SERIES_COUNT}" x="${left}" y="${y.toFixed(1)}" width="${barWidth.toFixed(1)}" height="${barHeight.toFixed(1)}"><title>${ctx.escape(`${item.category}: ${ctx.formatNumber(value)}`)}</title></rect>`;
          }
          bars += `<text class="janus-openui-bar-value" x="${(left + barWidth + 4).toFixed(1)}" y="${(y + barHeight / 2 + 3).toFixed(1)}">${ctx.escape(ctx.formatNumber(value))}</text>`;
        });
      }
    });

    const axis = props.xLabel
      ? `<text class="janus-openui-axis-label" x="${chart.left + chart.plotWidth / 2}" y="${chart.height - 6}" text-anchor="middle">${ctx.escape(props.xLabel)}</text>`
      : "";
    return `<div class="janus-openui-chart"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${ctx.escape("Horizontal bar chart")}">${grid}${bars}${axis}</svg>${J.legend(series.map(item => ({ label: item.category })), ctx)}</div>`;
  });

  janus.openui.register("RadarChart", (props, ctx) => {
    const labels = J.strings(props.labels);
    const series = J.records(props.series);
    if (labels.length < 3 || !series.length) return J.empty(ctx, "No data.");
    const values = series.map(item => J.numbers(item.values));
    const max = J.niceMax(Math.max(...values.flat().map(value => Math.max(0, value || 0)), 1));
    const width = 320;
    const height = 224;
    const cx = 110;
    const cy = 112;
    const radius = 72;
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
      const points = labels.map((_, index) => {
        const value = row[index];
        const r = value === null ? 0 : (Math.max(0, value) / max) * radius;
        return pointOf(index, r);
      });
      shapes += `<polygon class="janus-openui-radar-shape ${cls}" points="${points.map(fmt).join(" ")}"><title>${ctx.escape(String(series[seriesIndex].category ?? ""))}</title></polygon>`;
      points.forEach((point, index) => {
        const value = row[index];
        dots += `<circle class="${cls}" cx="${point[0].toFixed(1)}" cy="${point[1].toFixed(1)}" r="2.5"><title>${ctx.escape(`${series[seriesIndex].category}: ${value === null ? "-" : ctx.formatNumber(value)}`)}</title></circle>`;
      });
    });
    return `<div class="janus-openui-chart"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${ctx.escape("Radar chart")}">${grid}${shapes}${dots}</svg>${J.legend(series.map(item => ({ label: item.category })), ctx)}</div>`;
  });

  janus.openui.register("RadialChart", (props, ctx) => {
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
      rings += `<circle class="janus-openui-radial-track" cx="${cx}" cy="${cy}" r="${r.toFixed(1)}"/>`;
      if (frac > 0) {
        rings += `<circle class="janus-openui-radial-bar janus-openui-series-${index % J.SERIES_COUNT}" cx="${cx}" cy="${cy}" r="${r.toFixed(1)}" stroke-dasharray="${(frac * circ).toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 ${cx} ${cy})"><title>${ctx.escape(`${pair.label}: ${ctx.formatNumber(pair.value)}`)}</title></circle>`;
      }
    });
    const center = `<text class="janus-openui-donut-total" x="${cx}" y="${cy + 1}" text-anchor="middle">${ctx.escape(ctx.formatNumber(total))}</text><text class="janus-openui-donut-label" x="${cx}" y="${cy + 14}" text-anchor="middle">Total</text>`;
    return `<div class="janus-openui-chart"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${ctx.escape("Radial chart")}">${rings}${center}</svg>${J.legend(pairs.map(pair => ({ label: pair.label, value: pair.value })), ctx, total)}</div>`;
  });

  janus.openui.register("SingleStackedBarChart", (props, ctx) => {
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
    let cursor = x;
    let segments = `<rect class="janus-openui-stack-track" x="${x}" y="${y}" width="${barWidth}" height="${barHeight}"/>`;
    pairs.forEach((pair, index) => {
      const segWidth = (pair.value / total) * barWidth;
      if (segWidth > 0) {
        segments += `<rect class="janus-openui-series-${index % J.SERIES_COUNT}" x="${cursor.toFixed(1)}" y="${y}" width="${segWidth.toFixed(1)}" height="${barHeight}"><title>${ctx.escape(`${pair.label}: ${ctx.formatNumber(pair.value)} (${Math.round((pair.value / total) * 100)}%)`)}</title></rect>`;
      }
      cursor += segWidth;
    });
    const caption = `<text class="janus-openui-axis-label" x="${x + barWidth / 2}" y="${y + barHeight + 18}" text-anchor="middle">${ctx.escape(`Total ${ctx.formatNumber(total)}`)}</text>`;
    return `<div class="janus-openui-chart"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${ctx.escape("Single stacked bar chart")}">${segments}${caption}</svg>${J.legend(pairs.map(pair => ({ label: pair.label, value: pair.value })), ctx, total)}</div>`;
  });

  janus.openui.register("ScatterChart", (props, ctx) => {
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
    const chart = J.frame(props, 200);
    const xOf = value => chart.left + ((value - xMin) / (xMax - xMin)) * chart.plotWidth;
    const yOf = value => chart.baseline - ((value - yMin) / (yMax - yMin)) * chart.plotHeight;
    let grid = "";
    for (let index = 0; index <= 4; index += 1) {
      const yValue = yMin + ((yMax - yMin) * index) / 4;
      const y = yOf(yValue);
      grid += `<line class="janus-openui-grid${index === 0 ? " janus-openui-grid-zero" : ""}" x1="${chart.left}" y1="${y.toFixed(1)}" x2="${chart.width - chart.right}" y2="${y.toFixed(1)}"/>`;
      grid += `<text class="janus-openui-y-tick" x="${chart.left - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end">${ctx.escape(ctx.formatNumber(yValue))}</text>`;
      const xValue = xMin + ((xMax - xMin) * index) / 4;
      const gx = xOf(xValue);
      grid += `<line class="janus-openui-grid" x1="${gx.toFixed(1)}" y1="${chart.top}" x2="${gx.toFixed(1)}" y2="${chart.baseline}"/>`;
      grid += `<text class="janus-openui-x-tick" x="${gx.toFixed(1)}" y="${(chart.baseline + 16).toFixed(1)}" text-anchor="middle">${ctx.escape(ctx.formatNumber(xValue))}</text>`;
    }
    const zValues = withPoints.flatMap(set => set.points.map(point => point.z).filter(z => z !== null));
    const zMin = zValues.length ? Math.min(...zValues) : 0;
    const zMax = zValues.length ? Math.max(...zValues) : 0;
    let dots = "";
    withPoints.forEach((set, setIndex) => {
      const cls = `janus-openui-series-${setIndex % J.SERIES_COUNT}`;
      set.points.forEach(point => {
        const r = point.z === null || zMax === zMin ? 3 : 3 + ((point.z - zMin) / (zMax - zMin)) * 3.5;
        dots += `<circle class="${cls}" cx="${xOf(point.x).toFixed(1)}" cy="${yOf(point.y).toFixed(1)}" r="${r.toFixed(1)}"><title>${ctx.escape(`${set.name} (${ctx.formatNumber(point.x)}, ${ctx.formatNumber(point.y)})`)}</title></circle>`;
      });
    });
    return `<div class="janus-openui-chart"><svg viewBox="0 0 ${chart.width} ${chart.height}" role="img" aria-label="${ctx.escape("Scatter chart")}">${grid}${dots}${J.axisLabels(chart, props, ctx)}</svg>${J.legend(withPoints.map(set => ({ label: set.name })), ctx)}</div>`;
  });
})();
