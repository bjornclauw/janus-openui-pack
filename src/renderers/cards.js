// Inline card building blocks and card blocks. Append new components inside this IIFE.
(function () {
  const J = JanusOpenUI;

  janus.openui.register("MetricIndicatorInline", (props, ctx) => {
    const direction = props.trend && props.trend.direction === "down" ? "down" : "up";
    const trend = props.trend && typeof props.trend === "object"
      ? `<span class="janus-openui-trend" data-direction="${ctx.escape(direction)}">${direction === "up" ? "↑" : "↓"} ${ctx.escape(ctx.formatNumber(props.trend.value))}%</span>`
      : "";
    const subtext = props.subtext ? `<span class="janus-openui-subtext">${ctx.escape(props.subtext)}</span>` : "";
    return `<div class="janus-openui-metric"><strong>${ctx.escape(props.value)}</strong>${subtext}${trend}</div>`;
  });

  function trendMarkup(props, ctx) {
    if (!props.trend || typeof props.trend !== "object") return "";
    const direction = props.trend.direction === "down" ? "down" : "up";
    const arrow = direction === "up" ? "↑" : "↓";
    return `<span class="janus-openui-trend" data-direction="${ctx.escape(direction)}">${arrow} ${ctx.escape(ctx.formatNumber(props.trend.value))}%</span>`;
  }

  function subtextTone(subtextVariant, subtext) {
    if (subtextVariant !== "metric" || typeof subtext !== "string" || !subtext) return "";
    if (subtext.startsWith("+")) return "positive";
    if (subtext.startsWith("-")) return "negative";
    return "";
  }

  function subtextMarkup(subtext, subtextVariant, ctx) {
    if (subtext == null || subtext === "") return "";
    const variant = subtextVariant || "text";
    const tone = subtextTone(variant, subtext);
    const toneAttr = tone ? ` data-tone="${ctx.escape(tone)}"` : "";
    return `<span class="janus-openui-textline-subtext" data-variant="${ctx.escape(variant)}"${toneAttr}>${J.markdownInline(ctx, subtext)}</span>`;
  }

  function textline(kind, props, ctx) {
    const variant = props.variant || "text";
    const size = props.size || "sm";
    const value = kind === "bold"
      ? `<strong class="janus-openui-textline-value">${J.markdownInline(ctx, props.value)}</strong>`
      : `<span class="janus-openui-textline-value">${J.markdownInline(ctx, props.value)}</span>`;
    return `<span class="janus-openui-textline" data-kind="${kind}" data-variant="${ctx.escape(variant)}" data-size="${ctx.escape(size)}">${value}${subtextMarkup(props.subtext, props.subtextVariant, ctx)}</span>`;
  }

  janus.openui.register("Text", (props, ctx) => textline("text", props, ctx));

  janus.openui.register("BoldText", (props, ctx) => textline("bold", props, ctx));

  // React splits card blocks into explicit rows so a trailing single card does not
  // sit alone in a multi-column grid. Mirror that row plan here.
  function rowCounts(count, maxPerRow) {
    if (count <= 0) return [];
    if (count === 1) return [1];
    if (maxPerRow === 2) {
      const rows = Array(Math.floor(count / 2)).fill(2);
      if (count % 2) rows.push(1);
      return rows;
    }
    if (count % 3 === 0) return Array(count / 3).fill(3);
    if (count % 3 === 2) {
      const rows = Array(Math.floor(count / 3)).fill(3);
      rows.splice(Math.ceil(rows.length / 2), 0, 2);
      return rows;
    }
    return [...Array(Math.floor((count - 4) / 3)).fill(3), 2, 2];
  }

  function cardBlock(className, props, ctx, maxPerRow) {
    const items = Array.isArray(props.items) ? props.items : [];
    const layout = props.layout === "carousel" ? "carousel" : "grid";
    const responsive = props.responsive === false ? "false" : "true";
    const count = items.length;
    const odd = count % 2 === 1 ? "true" : "false";
    const attrs = `data-layout="${layout}" data-count="${count}" data-odd="${odd}" data-responsive="${responsive}"`;
    const clickable = props.action ? ` data-clickable="true"` : "";
    const missing = props.action ? J.runtimeMissing(ctx) : "";

    if (layout === "carousel") {
      return `<div class="${className}" ${attrs}${clickable}${missing}>${ctx.renderChildren(items)}</div>`;
    }

    let index = 0;
    const body = rowCounts(count, maxPerRow).map(size => {
      const row = items.slice(index, index + size);
      index += size;
      return `<div class="janus-openui-card-row" data-count="${size}">${ctx.renderChildren(row)}</div>`;
    }).join("");
    return `<div class="${className}" ${attrs}${clickable}${missing}><div class="janus-openui-card-grid">${body}</div></div>`;
  }

  function titleBody(title, subtitle, bold, ctx) {
    const titleMarkup = title != null && title !== ""
      ? `<span class="janus-openui-mediatitle"${bold === true ? ' data-bold="true"' : ""}>${J.markdownInline(ctx, title)}</span>`
      : "";
    const subtitleMarkup = subtitle != null && subtitle !== ""
      ? `<span class="janus-openui-mediasubtitle">${J.markdownInline(ctx, subtitle)}</span>`
      : "";
    return titleMarkup || subtitleMarkup
      ? `<span class="janus-openui-mediabody">${titleMarkup}${subtitleMarkup}</span>`
      : "";
  }

  function trailingMetric(props, ctx) {
    const node = props.metric != null ? props.metric : props.trailing;
    return node != null ? `<span class="janus-openui-mediametric">${ctx.renderChildren(node)}</span>` : "";
  }

  janus.openui.register("IconText", (props, ctx) => {
    const layout = props.layout || "horizontal";
    const iconVariant = props.iconVariant || "neutral";
    const iconSize = props.iconSize || "m";
    const icon = props.icon
      ? `<span class="janus-openui-mediaicon" data-icon-variant="${ctx.escape(iconVariant)}" data-icon-size="${ctx.escape(iconSize)}">${ctx.renderChildren(props.icon)}</span>`
      : "";
    return `<span class="janus-openui-mediatext" data-layout="${ctx.escape(layout)}">${icon}${titleBody(props.title, props.subtitle, props.bold, ctx)}${trailingMetric(props, ctx)}</span>`;
  });

  janus.openui.register("ImageText", (props, ctx) => {
    const layout = props.layout || "horizontal";
    const size = typeof props.imageSize === "number" && Number.isFinite(props.imageSize) && props.imageSize > 0
      ? ` style="width:${Math.round(props.imageSize)}px;height:${Math.round(props.imageSize)}px"`
      : "";
    const alt = props.alt != null ? ctx.escape(props.alt) : "";
    const src = J.resolveAsset(ctx, props.src);
    const image = `<img class="janus-openui-mediaimage" src="${ctx.escape(src)}" alt="${alt}" loading="lazy"${size}>`;
    return `<span class="janus-openui-mediatext" data-layout="${ctx.escape(layout)}">${image}${titleBody(props.title, props.subtitle, props.bold, ctx)}${trailingMetric(props, ctx)}</span>`;
  });

  janus.openui.register("ImageTextLarge", (props, ctx) => {
    const alt = props.alt != null ? ctx.escape(props.alt) : "";
    const src = J.resolveAsset(ctx, props.src);
    const image = props.src
      ? `<img class="janus-openui-bannerimage" src="${ctx.escape(src)}" alt="${alt}" loading="lazy">`
      : "";
    return `<span class="janus-openui-bannertext">${image}${titleBody(props.title, props.subtitle, props.bold !== false, ctx)}${trailingMetric(props, ctx)}</span>`;
  });

  janus.openui.register("MetricIndicatorWithStrikethrough", (props, ctx) => {
    const previous = props.previousValue != null && props.previousValue !== ""
      ? `<s class="janus-openui-previous">${ctx.escape(props.previousValue)}</s>`
      : "";
    const subtext = props.subtext ? `<span class="janus-openui-subtext">${ctx.escape(props.subtext)}</span>` : "";
    return `<div class="janus-openui-metric" data-variant="strikethrough"><span class="janus-openui-metric-row"><strong>${ctx.escape(props.value)}</strong>${previous}</span>${subtext}${trendMarkup(props, ctx)}</div>`;
  });

  function idAttr(props, ctx) {
    return typeof props.id === "string" && props.id !== "" ? ` data-id="${ctx.escape(props.id)}"` : "";
  }

  function attachBlockAction(container, props, ctx) {
    const openui = ctx && ctx.openui;
    if (!openui || !props.action) return undefined;
    const target = container.matches && container.matches("[data-clickable]")
      ? container
      : container.querySelector("[data-clickable]");
    if (!target) return undefined;
    const onClick = event => {
      const origin = event.target;
      if (origin && origin.closest && origin.closest("button, a, input, textarea, select")) return;
      const item = origin && origin.closest ? origin.closest("[data-id]") : null;
      const label = item ? item.getAttribute("data-id") : "Card";
      openui.run(props.action, { userMessage: String(label || "Card") });
    };
    target.addEventListener("click", onClick);
    return () => target.removeEventListener("click", onClick);
  }

  janus.openui.register("SnippetCardItem", (props, ctx) => {
    const rhs = props.rhs != null
      ? `<div class="janus-openui-snippet-rhs">${ctx.renderChildren(props.rhs)}</div>`
      : "";
    return `<article class="janus-openui-snippet-card"${idAttr(props, ctx)}><div class="janus-openui-snippet-lhs">${ctx.renderChildren(props.lhs)}</div>${rhs}</article>`;
  });

  janus.openui.register("SnippetCardBlock", {
    render(props, ctx) {
      return cardBlock("janus-openui-snippet-block", props, ctx, 2);
    },
    mount(container, props, ctx) {
      return attachBlockAction(container, props, ctx);
    }
  });

  janus.openui.register("OverviewCardItem", (props, ctx) => {
    const bottom = props.bottom != null
      ? `<div class="janus-openui-overview-bottom">${ctx.renderChildren(props.bottom)}</div>`
      : "";
    return `<article class="janus-openui-overview-card"${idAttr(props, ctx)}><div class="janus-openui-overview-top">${ctx.renderChildren(props.top)}</div>${bottom}</article>`;
  });

  janus.openui.register("OverviewCardBlock", {
    render(props, ctx) {
      return cardBlock("janus-openui-overview-block", props, ctx, 3);
    },
    mount(container, props, ctx) {
      return attachBlockAction(container, props, ctx);
    }
  });

  janus.openui.register("ContextCardItem", (props, ctx) => {
    const title = typeof props.title === "string"
      ? `<span class="janus-openui-context-title-text">${ctx.escape(props.title)}</span>`
      : ctx.renderChildren(props.title);
    const body = props.body != null && props.body !== ""
      ? `<p class="janus-openui-context-body">${J.markdownInline(ctx, props.body)}</p>`
      : "";
    const bgSrc = typeof props.bgImageSrc === "string" && props.bgImageSrc !== "" ? J.resolveAsset(ctx, props.bgImageSrc) : "";
    const bg = bgSrc
      ? ` data-bg-image="true" style="background-image:url('${ctx.escape(bgSrc)}')"${props.bgImageAlt ? ` aria-label="${ctx.escape(props.bgImageAlt)}"` : ""}`
      : "";
    const tint = props.bgColor === "gray" ? ` data-bg="gray"` : "";
    return `<article class="janus-openui-context-card"${idAttr(props, ctx)}${tint}${bg}><div class="janus-openui-context-title">${title}</div>${body}</article>`;
  });

  janus.openui.register("ContextCardBlock", {
    render(props, ctx) {
      return cardBlock("janus-openui-context-block", props, ctx, 3);
    },
    mount(container, props, ctx) {
      return attachBlockAction(container, props, ctx);
    }
  });

  janus.openui.register("CompositeCardItem", (props, ctx) => {
    const header = props.header != null
      ? `<div class="janus-openui-composite-header">${ctx.renderChildren(props.header)}</div>`
      : "";
    const bodyItems = Array.isArray(props.body) ? props.body : [];
    const body = bodyItems.length
      ? `<div class="janus-openui-composite-body">${ctx.renderChildren(bodyItems)}</div>`
      : "";
    let footer = "";
    if (props.footer && typeof props.footer === "object") {
      const price = props.footer.price != null
        ? `<div class="janus-openui-composite-price">${ctx.renderChildren(props.footer.price)}</div>`
        : "";
      const button = props.footer.button != null
        ? `<div class="janus-openui-composite-button">${ctx.renderChildren(props.footer.button)}</div>`
        : "";
      if (price || button) footer = `<div class="janus-openui-composite-footer">${price}${button}</div>`;
    }
    return `<article class="janus-openui-composite-card"${idAttr(props, ctx)}>${header}${body}${footer}</article>`;
  });

  janus.openui.register("CompositeCardBlock", {
    render(props, ctx) {
      return cardBlock("janus-openui-composite-block", props, ctx, 2);
    },
    mount(container, props, ctx) {
      return attachBlockAction(container, props, ctx);
    }
  });

  janus.openui.register("VisualCardItem", (props, ctx) => {
    const bgSrc = typeof props.bgImageSrc === "string" && props.bgImageSrc !== "" ? J.resolveAsset(ctx, props.bgImageSrc) : "";
    const bg = bgSrc
      ? ` data-bg-image="true" style="background-image:url('${ctx.escape(bgSrc)}')"${props.bgImageAlt ? ` aria-label="${ctx.escape(props.bgImageAlt)}"` : ""}`
      : "";
    const tag = props.tag != null
      ? `<div class="janus-openui-visual-tag">${ctx.renderChildren(props.tag)}</div>`
      : "";
    return `<article class="janus-openui-visual-card"${idAttr(props, ctx)}${bg}><div class="janus-openui-visual-top">${tag}</div><div class="janus-openui-visual-panel">${ctx.renderChildren(props.body)}</div></article>`;
  });

  janus.openui.register("VisualCardBlock", {
    render(props, ctx) {
      return cardBlock("janus-openui-visual-block", props, ctx, 3);
    },
    mount(container, props, ctx) {
      return attachBlockAction(container, props, ctx);
    }
  });
})();
