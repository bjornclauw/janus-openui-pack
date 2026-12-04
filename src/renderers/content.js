// Content and media renderers. Append new components inside this IIFE.
(function () {
  const J = JanusOpenUI;

  janus.openui.register("TextContent", (props, ctx) => {
    const size = props.size || "default";
    return `<p class="janus-openui-text" data-size="${ctx.escape(size)}">${ctx.escape(props.text)}</p>`;
  });

  janus.openui.register("InlineHeader", (props, ctx) => {
    const heading = props.heading ? `<h4>${ctx.escape(props.heading)}</h4>` : "";
    const description = props.description ? `<p>${ctx.escape(props.description)}</p>` : "";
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
    const bridge = ctx.janus && ctx.janus.markdown && typeof ctx.janus.markdown.render === "function"
      ? ctx.janus.markdown.render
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

  janus.openui.register("Callout", (props, ctx) => {
    if (props.visible === false) return "";
    const variant = props.variant || "info";
    const title = props.title ? `<strong>${ctx.escape(props.title)}</strong>` : "";
    const description = props.description ? `<p>${ctx.escape(props.description)}</p>` : "";
    return `<div class="janus-openui-callout" data-variant="${ctx.escape(variant)}">${title}${description}</div>`;
  });

  janus.openui.register("Image", (props, ctx) => {
    if (!props.src) {
      const label = props.alt ? ctx.escape(props.alt) : "Image";
      return `<div class="janus-openui-image-missing" role="img" aria-label="${ctx.escape(props.alt ?? "Image")}">${label}</div>`;
    }
    return `<img class="janus-openui-image" src="${ctx.escape(props.src)}" alt="${ctx.escape(props.alt ?? "")}" loading="lazy">`;
  });

  janus.openui.register("ImageBlock", (props, ctx) => {
    if (!props.src) {
      const label = props.alt ? ctx.escape(props.alt) : "Image";
      return `<figure class="janus-openui-image-block"><div class="janus-openui-image-missing" role="img" aria-label="${ctx.escape(props.alt ?? "Image")}">${label}</div></figure>`;
    }
    const caption = props.alt ? `<figcaption>${ctx.escape(props.alt)}</figcaption>` : "";
    return `<figure class="janus-openui-image-block"><img class="janus-openui-image" src="${ctx.escape(props.src)}" alt="${ctx.escape(props.alt ?? "")}" loading="lazy">${caption}</figure>`;
  });

  janus.openui.register("ImageGallery", (props, ctx) => {
    const images = Array.isArray(props.images) ? props.images : [];
    const items = images
      .filter(item => item && typeof item === "object")
      .map(item => {
        const alt = item.alt ?? "";
        const details = item.details ? `<figcaption>${ctx.escape(item.details)}</figcaption>` : "";
        const visual = item.src
          ? `<img class="janus-openui-image" src="${ctx.escape(item.src)}" alt="${ctx.escape(alt)}" loading="lazy">`
          : `<div class="janus-openui-image-missing" role="img" aria-label="${ctx.escape(alt || "Image")}">${ctx.escape(alt || "Image")}</div>`;
        return `<figure class="janus-openui-gallery-item">${visual}${details}</figure>`;
      })
      .join("");
    return `<div class="janus-openui-gallery">${items}</div>`;
  });

  janus.openui.register("CodeBlock", (props, ctx) => {
    const label = props.language ? `<span class="janus-openui-code-label">${ctx.escape(props.language)}</span>` : "";
    return `<div class="janus-openui-codeblock">${label}<pre><code>${ctx.escape(props.codeString ?? "")}</code></pre></div>`;
  });
})();
