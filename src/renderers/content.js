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
    return `<span class="janus-openui-image-frame"><img class="janus-openui-image" src="${ctx.escape(src)}" alt="${ctx.escape(props.alt ?? "")}" loading="lazy"></span>`;
  });

  janus.openui.register("ImageBlock", (props, ctx) => {
    if (!props.src) {
      const label = props.alt ? ctx.escape(props.alt) : "Image";
      return `<div class="janus-openui-image-block-frame"><figure class="janus-openui-image-block"><div class="janus-openui-image-missing" role="img" aria-label="${ctx.escape(props.alt ?? "Image")}">${label}</div></figure></div>`;
    }
    const src = J.resolveAsset(ctx, props.src);
    const backdrop = ` style="--janus-openui-image-bg:url('${ctx.escape(src)}')"`;
    return `<div class="janus-openui-image-block-frame"><figure class="janus-openui-image-block"${backdrop}><img class="janus-openui-image" src="${ctx.escape(src)}" alt="${ctx.escape(props.alt ?? "")}" loading="lazy"></figure></div>`;
  });

  janus.openui.register("ImageGallery", {
    render(props, ctx) {
      const images = Array.isArray(props.images)
        ? props.images.filter(item => item && typeof item === "object")
        : [];
      const visible = images.slice(0, 5);

      const cell = (item, index) => {
        const alt = item.alt ?? "";
        const details = item.details ? ` data-details="${ctx.escape(item.details)}"` : "";
        const src = J.resolveAsset(ctx, item.src);
        const visual = item.src
          ? `<img class="janus-openui-image" src="${ctx.escape(src)}" alt="${ctx.escape(alt)}" loading="lazy">`
          : `<div class="janus-openui-image-missing" role="img" aria-label="${ctx.escape(alt || "Image")}">${ctx.escape(alt || "Image")}</div>`;
        return `<figure class="janus-openui-gallery-item" data-gallery-index="${index}"${details}>${visual}</figure>`;
      };

      const items = visible.map(cell).join("");
      const showAll = images.length > 5
        ? `<button type="button" class="janus-openui-gallery-show-all" data-gallery-show-all>Show All</button>`
        : "";
      const thumbs = images.map((item, index) => {
        const alt = item.alt ?? "";
        const src = J.resolveAsset(ctx, item.src);
        const details = item.details ? ` data-details="${ctx.escape(item.details)}"` : "";
        const visual = item.src
          ? `<img src="${ctx.escape(src)}" alt="${ctx.escape(alt)}" loading="lazy">`
          : "";
        return `<button type="button" class="janus-openui-gallery-thumb" data-gallery-thumb="${index}"${details} aria-label="${ctx.escape(`Show image ${index + 1}`)}">${visual}</button>`;
      }).join("");

      const first = images[0] || {};
      const firstSrc = first.src ? J.resolveAsset(ctx, first.src) : "";
      const modalImage = first.src
        ? `<img class="janus-openui-gallery-modal-image" src="${ctx.escape(firstSrc)}" alt="${ctx.escape(first.alt ?? "")}" loading="lazy">`
        : "";
      const template = images.length
        ? `<template class="janus-openui-gallery-template"><div class="janus-openui-gallery-modal" role="presentation">` +
          `<div class="janus-openui-gallery-modal-content" role="dialog" aria-modal="true" aria-label="All Photos">` +
          `<div class="janus-openui-gallery-modal-header"><span class="janus-openui-gallery-modal-title">All Photos</span><button type="button" class="janus-openui-gallery-modal-close" data-gallery-close aria-label="Close gallery">×</button></div>` +
          `<div class="janus-openui-gallery-modal-main">${modalImage}</div>` +
          `<div class="janus-openui-gallery-modal-carousel">` +
          `<button type="button" class="janus-openui-gallery-modal-carousel-button" data-gallery-thumbs-prev aria-label="Scroll images left" hidden>‹</button>` +
          `<div class="janus-openui-gallery-modal-thumbs" data-gallery-thumbs>${thumbs}</div>` +
          `<button type="button" class="janus-openui-gallery-modal-carousel-button" data-gallery-thumbs-next aria-label="Scroll images right" hidden>›</button>` +
          `</div>` +
          `</div></div></template>`
        : "";

      const imageOrientations = images
        .map(item => {
          const dimensions = /(?:^|\/)(\d+)\/(\d+)(?:$|[?#])/.exec(String(item.src || ""));
          if (!dimensions) return null;
          return Number(dimensions[1]) < Number(dimensions[2]) ? "portrait" : "landscape";
        })
        .filter(Boolean);
      const hasPortrait = imageOrientations.includes("portrait");
      const hasLandscape = imageOrientations.includes("landscape");
      const orientation = hasPortrait && hasLandscape
        ? "mixed"
        : hasPortrait ? "portrait" : "landscape";
      return `<div class="janus-openui-gallery" data-count="${Math.min(visible.length, 5)}" data-orientation="${orientation}"><div class="janus-openui-gallery-grid">${items}</div>${showAll}${template}</div>`;
    },
    mount(container) {
      const gallery = container.querySelector(".janus-openui-gallery");
      const template = gallery && gallery.querySelector("template.janus-openui-gallery-template");
      if (!gallery) return undefined;

      const gridImages = [...gallery.querySelectorAll(".janus-openui-gallery-item img")];
      const updateOrientation = () => {
        const orientations = gridImages
          .filter(img => img.naturalWidth && img.naturalHeight)
          .map(img => img.naturalWidth < img.naturalHeight ? "portrait" : "landscape");
        if (!orientations.length) return;
        const hasPortrait = orientations.includes("portrait");
        const hasLandscape = orientations.includes("landscape");
        gallery.dataset.orientation = hasPortrait && hasLandscape
          ? "mixed"
          : hasPortrait ? "portrait" : "landscape";
      };
      updateOrientation();
      gridImages.forEach(img => {
        if (!img.complete) img.addEventListener("load", updateOrientation, { once: true });
      });

      const thumbnails = template
        ? [...template.content.querySelectorAll("[data-gallery-thumb]")]
        : [];
      const data = thumbnails.map(thumb => {
        const thumbImage = thumb.querySelector("img");
        return {
          src: thumbImage ? thumbImage.getAttribute("src") : "",
          alt: thumbImage ? thumbImage.getAttribute("alt") : "",
          details: thumb.getAttribute("data-details") || ""
        };
      });

      let modal = null;
      let current = 0;
      let carouselCleanup = null;
      let body = null;
      let previousOverflow = "";

      const show = index => {
        if (!modal || !data.length) return;
        current = ((index % data.length) + data.length) % data.length;
        const item = data[current];
        const main = modal.querySelector(".janus-openui-gallery-modal-image");
        if (main) {
          if (item.src) main.setAttribute("src", item.src);
          main.setAttribute("alt", item.alt);
        }
        modal.querySelectorAll("[data-gallery-thumb]").forEach((thumb, thumbIndex) => {
          const active = thumbIndex === current;
          thumb.classList.toggle("is-active", active);
          if (active) thumb.setAttribute("aria-current", "true");
          else thumb.removeAttribute("aria-current");
        });
      };

      const setupCarousel = () => {
        const thumbs = modal.querySelector("[data-gallery-thumbs]");
        const prev = modal.querySelector("[data-gallery-thumbs-prev]");
        const next = modal.querySelector("[data-gallery-thumbs-next]");
        if (!thumbs) return () => {};

        const update = () => {
          const max = thumbs.scrollWidth - thumbs.clientWidth;
          if (prev) prev.hidden = thumbs.scrollLeft <= 1;
          if (next) next.hidden = max <= 1 || thumbs.scrollLeft >= max - 1;
        };
        const scroll = direction => {
          thumbs.scrollBy({
            left: direction * thumbs.clientWidth * 0.28,
            behavior: "smooth"
          });
        };
        const onPrev = () => scroll(-1);
        const onNext = () => scroll(1);

        if (prev) prev.addEventListener("click", onPrev);
        if (next) next.addEventListener("click", onNext);
        thumbs.addEventListener("scroll", update, { passive: true });
        const observer = typeof ResizeObserver === "function" ? new ResizeObserver(update) : null;
        if (observer) observer.observe(thumbs);
        update();

        return () => {
          if (prev) prev.removeEventListener("click", onPrev);
          if (next) next.removeEventListener("click", onNext);
          thumbs.removeEventListener("scroll", update);
          if (observer) observer.disconnect();
        };
      };

      const open = index => {
        if (modal || !template) return;
        const fragment = template.content.cloneNode(true);
        modal = fragment.firstElementChild;
        if (!modal) return;
        const root = container.getRootNode ? container.getRootNode() : null;
        const host = root && root.nodeType === 11
          ? root
          : (container.ownerDocument && container.ownerDocument.body) || container;
        host.appendChild(modal);
        modal.addEventListener("click", onModalClick);
        carouselCleanup = setupCarousel();
        body = container.ownerDocument && container.ownerDocument.body;
        if (body) {
          previousOverflow = body.style.overflow;
          body.style.overflow = "hidden";
        }
        show(index);
      };

      const close = () => {
        if (!modal) return;
        if (carouselCleanup) carouselCleanup();
        carouselCleanup = null;
        modal.removeEventListener("click", onModalClick);
        modal.remove();
        modal = null;
        if (body) {
          body.style.overflow = previousOverflow;
          body = null;
        }
      };

      function onModalClick(event) {
        const target = event.target;
        if (!target) return;
        if (target === modal) {
          close();
          return;
        }
        if (!target.closest) return;
        if (target.closest("[data-gallery-close]")) {
          close();
          return;
        }
        const thumb = target.closest("[data-gallery-thumb]");
        if (thumb) show(Number(thumb.getAttribute("data-gallery-thumb")));
      }

      const onClick = event => {
        const target = event.target;
        if (!target || !target.closest || !gallery.contains(target)) return;
        if (target.closest("[data-gallery-show-all]")) {
          open(0);
          return;
        }
        const item = target.closest("[data-gallery-index]");
        if (item) open(Number(item.getAttribute("data-gallery-index")));
      };

      const document = container.ownerDocument;
      const onKeyDown = event => {
        if (event.key === "Escape" && modal) close();
      };

      gallery.addEventListener("click", onClick);
      if (document) document.addEventListener("keydown", onKeyDown);

      return () => {
        gallery.removeEventListener("click", onClick);
        if (document) document.removeEventListener("keydown", onKeyDown);
        gridImages.forEach(img => img.removeEventListener("load", updateOrientation));
        close();
      };
    }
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
