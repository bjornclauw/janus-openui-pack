// Content and media renderers. Append new components inside this IIFE.
(function () {
  const J = JanusOpenUI;

  janus.openui.register("TextContent", (props, ctx) => {
    const size = props.size || "default";
    const markdown = J.markdownBlock(ctx, props.text);
    const body = markdown != null ? markdown : ctx.escape(props.text);
    return `<div class="janus-openui-text" data-size="${ctx.escape(size)}">${body}</div>`;
  });

  janus.openui.register("InlineHeader", (props, ctx) => {
    const heading = props.heading ? `<h4>${J.markdownInline(ctx, props.heading)}</h4>` : "";
    const description = props.description ? `<p>${J.markdownInline(ctx, props.description)}</p>` : "";
    return heading || description ? `<header class="janus-openui-inline-header">${heading}${description}</header>` : "";
  });

  janus.openui.register("TextCallout", (props, ctx) => {
    const variant = props.variant || "neutral";
    const title = props.title ? `<strong>${ctx.escape(props.title)}</strong>` : "";
    const description = props.description ? `<p>${ctx.escape(props.description)}</p>` : "";
    return `<div class="janus-openui-callout" data-variant="${ctx.escape(variant)}">${title}${description}</div>`;
  });

  janus.openui.register("MarkDownRenderer", (props, ctx) => {
    const variant = props.variant || "clear";
    const bridge = ctx.openui && ctx.openui.markdown && typeof ctx.openui.markdown.render === "function"
      ? ctx.openui.markdown.render
      : null;
    let body;
    if (bridge) {
      body = String(bridge(props.textMarkdown ?? ""));
    } else {
      const paragraphs = String(props.textMarkdown ?? "").split(/\r?\n\r?\n/);
      body = paragraphs
        .map(paragraph => {
          const lines = paragraph.split(/\r?\n/).map(line => ctx.escape(line)).join("<br>");
          return `<p>${lines}</p>`;
        })
        .join("");
    }
    return `<div class="janus-openui-markdown" data-variant="${ctx.escape(variant)}">${body}</div>`;
  });

  janus.openui.register("Callout", {
    render(props, ctx) {
      const openui = ctx && ctx.openui;
      const field = openui && typeof openui.getStateField === "function"
        ? openui.getStateField("visible", props.visible)
        : null;
      const isVisible = field
        ? field.value !== false && field.value !== "false"
        : props.visible !== false;
      if (!isVisible) return "";
      const variant = props.variant || "info";
      const title = props.title ? `<strong>${ctx.escape(props.title)}</strong>` : "";
      const markdown = props.description ? J.markdownBlock(ctx, props.description) : null;
      const description = props.description
        ? `<div class="janus-openui-callout-description">${markdown != null ? markdown : ctx.escape(props.description)}</div>`
        : "";
      return `<div class="janus-openui-callout" data-variant="${ctx.escape(variant)}"${J.runtimeMissing(ctx)}>${title}${description}</div>`;
    },
    mount(container, props, ctx) {
      const openui = ctx && ctx.openui;
      if (!openui || typeof openui.getStateField !== "function") return undefined;
      const field = openui.getStateField("visible", props.visible);
      if (!field.isReactive) return undefined;
      const isVisible = field.value !== false && field.value !== "false";
      if (!isVisible) return undefined;
      const timer = setTimeout(() => field.setValue(false), 3000);
      return () => clearTimeout(timer);
    }
  });

  janus.openui.register("Image", (props, ctx) => {
    if (!props.src) {
      const label = props.alt ? ctx.escape(props.alt) : "Image";
      return `<div class="janus-openui-image-missing" role="img" aria-label="${ctx.escape(props.alt ?? "Image")}">${label}</div>`;
    }
    const src = J.resolveAsset(ctx, props.src);
    return `<img class="janus-openui-image" src="${ctx.escape(src)}" alt="${ctx.escape(props.alt ?? "")}" loading="lazy">`;
  });

  janus.openui.register("ImageBlock", (props, ctx) => {
    if (!props.src) {
      const label = props.alt ? ctx.escape(props.alt) : "Image";
      return `<figure class="janus-openui-image-block"><div class="janus-openui-image-missing" role="img" aria-label="${ctx.escape(props.alt ?? "Image")}">${label}</div></figure>`;
    }
    const src = J.resolveAsset(ctx, props.src);
    return `<figure class="janus-openui-image-block"><img class="janus-openui-image" src="${ctx.escape(src)}" alt="${ctx.escape(props.alt ?? "")}" loading="lazy"></figure>`;
  });

  janus.openui.register("ImageGallery", (props, ctx) => {
    const images = Array.isArray(props.images) ? props.images : [];
    const items = images
      .filter(item => item && typeof item === "object")
      .map(item => {
        const alt = item.alt ?? "";
        const details = item.details ? ` data-details="${ctx.escape(item.details)}"` : "";
        const src = J.resolveAsset(ctx, item.src);
        const visual = item.src
          ? `<img class="janus-openui-image" src="${ctx.escape(src)}" alt="${ctx.escape(alt)}" loading="lazy">`
          : `<div class="janus-openui-image-missing" role="img" aria-label="${ctx.escape(alt || "Image")}">${ctx.escape(alt || "Image")}</div>`;
        return `<figure class="janus-openui-gallery-item"${details}>${visual}</figure>`;
      })
      .join("");
    return `<div class="janus-openui-gallery">${items}</div>`;
  });

  janus.openui.register("CodeBlock", {
    render(props, ctx) {
      const code = String(props.codeString ?? "");
      const highlight = ctx.openui && typeof ctx.openui.highlight === "function"
        ? ctx.openui.highlight(code, String(props.language ?? ""))
        : null;
      const body = highlight != null && highlight !== "" ? highlight : ctx.escape(code);
      return `<div class="janus-openui-codeblock"><button type="button" class="janus-openui-copy" data-copy="true" aria-label="Copy code"><span aria-hidden="true">Copy</span></button><pre><code data-language="${ctx.escape(props.language ?? "")}">${body}</code></pre></div>`;
    },
    mount(container, props) {
      const button = container.querySelector("[data-copy]");
      if (!button) return undefined;
      const code = String(props.codeString ?? "");
      const onClick = async () => {
        try {
          await navigator.clipboard.writeText(code);
          button.dataset.copied = "true";
          setTimeout(() => { delete button.dataset.copied; }, 1000);
        } catch (error) {
          console.warn("Copy failed", error);
        }
      };
      button.addEventListener("click", onClick);
      return () => button.removeEventListener("click", onClick);
    }
  });
})();
