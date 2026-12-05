// Layout and interaction renderers. Append new components inside this IIFE.
(function () {
  const J = JanusOpenUI;

  janus.openui.register("Stack", (props, ctx) => {
    const direction = props.direction || "column";
    const gap = props.gap || "m";
    const align = props.align || "stretch";
    const justify = props.justify || "start";
    const wrap = props.wrap === true ? "wrap" : "nowrap";
    return `<div class="janus-openui-stack" data-direction="${ctx.escape(direction)}" data-gap="${ctx.escape(gap)}" data-align="${ctx.escape(align)}" data-justify="${ctx.escape(justify)}" data-wrap="${wrap}">${ctx.renderChildren(props.children)}</div>`;
  });

  janus.openui.register("Card", (props, ctx) => {
    const variant = props.variant || "card";
    const direction = props.direction || "column";
    const gap = props.gap || "m";
    const align = props.align || "stretch";
    const justify = props.justify || "start";
    const wrap = props.wrap === true ? "wrap" : "nowrap";
    const items = J.children(props.children);
    const kpi = items.length === 1 && items[0] && items[0].typeName === "MetricIndicatorInline";
    return `<section class="janus-openui-card" data-variant="${ctx.escape(variant)}" data-direction="${ctx.escape(direction)}" data-gap="${ctx.escape(gap)}" data-align="${ctx.escape(align)}" data-justify="${ctx.escape(justify)}" data-wrap="${wrap}"${kpi ? ' data-kpi="true"' : ""}>${ctx.renderChildren(props.children)}</section>`;
  });

  janus.openui.register("CardHeader", (props, ctx) => {
    const title = props.title ? `<h3>${ctx.escape(props.title)}</h3>` : "";
    const subtitle = props.subtitle ? `<p>${ctx.escape(props.subtitle)}</p>` : "";
    return title || subtitle ? `<header class="janus-openui-card-header">${title}${subtitle}</header>` : "";
  });

  janus.openui.register("Separator", (props, ctx) => {
    const orientation = props.orientation === "vertical" ? "vertical" : "horizontal";
    const decorative = props.decorative !== false;
    return `<div class="janus-openui-separator" data-orientation="${orientation}" role="${decorative ? "presentation" : "separator"}" aria-orientation="${orientation}"></div>`;
  });

  janus.openui.register("TabItem", () => "");

  janus.openui.register("Tabs", {
    render(props, ctx) {
      const items = J.records(props.items).filter(item => item.value != null);
      if (!items.length) return "";
      const base = J.uid("janus-openui-tabs");
      const tabs = items.map((item, index) => {
        const selected = index === 0;
        return `<button type="button" role="tab" id="${ctx.escape(`${base}-tab-${index}`)}" aria-selected="${selected ? "true" : "false"}" aria-controls="${ctx.escape(`${base}-panel-${index}`)}" tabindex="${selected ? "0" : "-1"}" data-value="${ctx.escape(String(item.value ?? ""))}">${ctx.escape(item.trigger ?? String(item.value ?? ""))}</button>`;
      }).join("");
      const panels = items.map((item, index) =>
        `<div role="tabpanel" id="${ctx.escape(`${base}-panel-${index}`)}" aria-labelledby="${ctx.escape(`${base}-tab-${index}`)}"${index === 0 ? "" : " hidden"}>${ctx.renderChildren(item.content)}</div>`
      ).join("");
      return `<div class="janus-openui-tabs" data-tabs="${ctx.escape(base)}"><div class="janus-openui-tabs-bar"><button type="button" class="janus-openui-tabs-scroll" data-tabs-prev hidden aria-label="Scroll tabs left">${carouselIcon(ctx, "chevron-left")}</button><div role="tablist" aria-label="Tabs">${tabs}</div><button type="button" class="janus-openui-tabs-scroll" data-tabs-next hidden aria-label="Scroll tabs right">${carouselIcon(ctx, "chevron-right")}</button></div>${panels}</div>`;
    },
    mount(container, props, ctx) {
      const list = container.querySelector('[role="tablist"]');
      const tabs = Array.from(container.querySelectorAll('[role="tab"]'));
      const panels = Array.from(container.querySelectorAll('[role="tabpanel"]'));
      const prev = container.querySelector("[data-tabs-prev]");
      const next = container.querySelector("[data-tabs-next]");
      if (!tabs.length) return () => {};
      function reveal(index) {
        const tab = tabs[index];
        if (!tab) return;
        const left = tab.offsetLeft - (list ? list.clientWidth / 2 : 0) + tab.offsetWidth / 2;
        if (list && typeof list.scrollTo === "function") {
          try {
            list.scrollTo({ left, behavior: "smooth" });
          } catch (error) {
            // Older DOM implementations may not accept an options argument.
          }
        } else if (typeof tab.scrollIntoView === "function") {
          try {
            tab.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
          } catch (error) {
            // Older DOM implementations may not accept an options argument.
          }
        }
      }
      function select(index) {
        tabs.forEach((tab, tabIndex) => {
          const selected = tabIndex === index;
          tab.setAttribute("aria-selected", selected ? "true" : "false");
          tab.tabIndex = selected ? 0 : -1;
        });
        panels.forEach((panel, panelIndex) => {
          if (panelIndex === index) panel.removeAttribute("hidden");
          else panel.setAttribute("hidden", "");
        });
        reveal(index);
      }
      function onClick(event) {
        select(tabs.indexOf(event.currentTarget));
      }
      function onKeyDown(event) {
        const current = tabs.indexOf(event.currentTarget);
        let target = -1;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") target = (current + 1) % tabs.length;
        else if (event.key === "ArrowLeft" || event.key === "ArrowUp") target = (current - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") target = 0;
        else if (event.key === "End") target = tabs.length - 1;
        if (target >= 0) {
          event.preventDefault();
          select(target);
          tabs[target].focus();
        }
      }
      tabs.forEach(tab => {
        tab.addEventListener("click", onClick);
        tab.addEventListener("keydown", onKeyDown);
      });
      function scrollTabs(direction) {
        if (!list) return;
        list.scrollBy({ left: direction * 120, behavior: "smooth" });
      }
      const onPrev = () => scrollTabs(-1);
      const onNext = () => scrollTabs(1);
      function updateScroll() {
        if (!list) return;
        const max = list.scrollWidth - list.clientWidth;
        const canLeft = list.scrollLeft > 1;
        const canRight = max > 1 && list.scrollLeft < max - 1;
        if (prev) prev.hidden = !canLeft;
        if (next) next.hidden = !canRight;
      }
      updateScroll();
      if (prev) prev.addEventListener("click", onPrev);
      if (next) next.addEventListener("click", onNext);
      if (list) list.addEventListener("scroll", updateScroll, { passive: true });
      const resize = typeof ResizeObserver === "function" ? new ResizeObserver(updateScroll) : null;
      if (resize && list) resize.observe(list);
      const mutation = typeof MutationObserver === "function"
        ? new MutationObserver(updateScroll)
        : null;
      if (mutation && list) mutation.observe(list, { childList: true, subtree: true });
      return () => {
        tabs.forEach(tab => {
          tab.removeEventListener("click", onClick);
          tab.removeEventListener("keydown", onKeyDown);
        });
        if (prev) prev.removeEventListener("click", onPrev);
        if (next) next.removeEventListener("click", onNext);
        if (list) list.removeEventListener("scroll", updateScroll);
        if (resize) resize.disconnect();
        if (mutation) mutation.disconnect();
      };
    }
  });

  janus.openui.register("AccordionItem", () => "");

  janus.openui.register("Accordion", {
    render(props, ctx) {
      const items = J.records(props.items).filter(item => item.value != null);
      if (!items.length) return "";
      const base = J.uid("janus-openui-accordion");
      const sections = items.map((item, index) => {
        const open = index === 0;
        const buttonId = `${base}-trigger-${index}`;
        const panelId = `${base}-panel-${index}`;
        return `<div class="janus-openui-accordion-item" data-value="${ctx.escape(String(item.value ?? ""))}">` +
          `<button type="button" class="janus-openui-accordion-trigger" id="${ctx.escape(buttonId)}" aria-expanded="${open ? "true" : "false"}" aria-controls="${ctx.escape(panelId)}">` +
          `<span class="janus-openui-accordion-label">${ctx.escape(item.trigger ?? "")}</span>` +
          `<span class="janus-openui-accordion-chevron" aria-hidden="true"><svg viewBox="0 0 16 16" width="16" height="16" focusable="false"><path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg></span></button>` +
          `<div class="janus-openui-accordion-panel" id="${ctx.escape(panelId)}" role="region" aria-labelledby="${ctx.escape(buttonId)}"${open ? "" : " hidden"}>${ctx.renderChildren(item.content)}</div></div>`;
      }).join("");
      return `<div class="janus-openui-accordion" data-accordion="${ctx.escape(base)}">${sections}</div>`;
    },
    mount(container, props, ctx) {
      const triggers = Array.from(container.querySelectorAll(".janus-openui-accordion-trigger"));
      if (!triggers.length) return () => {};
      function onClick(event) {
        const trigger = event.currentTarget;
        const wasOpen = trigger.getAttribute("aria-expanded") === "true";
        triggers.forEach(other => {
          const panel = other.parentElement ? other.parentElement.querySelector(".janus-openui-accordion-panel") : null;
          const open = other === trigger ? !wasOpen : false;
          other.setAttribute("aria-expanded", open ? "true" : "false");
          if (panel) {
            if (open) panel.removeAttribute("hidden");
            else panel.setAttribute("hidden", "");
          }
        });
      }
      triggers.forEach(trigger => trigger.addEventListener("click", onClick));
      return () => {
        triggers.forEach(trigger => trigger.removeEventListener("click", onClick));
      };
    }
  });

  janus.openui.register("StepsItem", () => "");

  janus.openui.register("Steps", (props, ctx) => {
    const items = J.records(props.items);
    if (!items.length) return "";
    const steps = items.map((item, index) => {
      const status = item.status === "done" || item.status === "current" || item.status === "todo" ? item.status : "";
      const markdown = item.details != null && item.details !== "" ? J.markdownBlock(ctx, item.details) : null;
      const details = item.details != null && item.details !== ""
        ? `<div class="janus-openui-step-details">${markdown != null ? markdown : ctx.escape(item.details)}</div>`
        : "";
      return `<li class="janus-openui-step"${status ? ` data-status="${ctx.escape(status)}"` : ""}>` +
        `<span class="janus-openui-step-marker" aria-hidden="true">${index + 1}</span>` +
        `<div class="janus-openui-step-body"><p class="janus-openui-step-title">${ctx.escape(item.title ?? "")}</p>${details}</div></li>`;
    }).join("");
    return `<ol class="janus-openui-steps">${steps}</ol>`;
  });

  // Lucide-style chevron for the carousel controls, with a glyph fallback when the
  // host icon bridge is unavailable.
  function carouselIcon(ctx, name) {
    const html = J.iconHtml(ctx, name);
    if (html) return html;
    const path = name === "chevron-left" ? "M10 3 5 8l5 5" : "M6 3l5 5-5 5";
    return `<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="${path}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }

  janus.openui.register("Carousel", {
    render(props, ctx) {
      const slides = Array.isArray(props.children) ? props.children : [];
      if (!slides.length) return "";
      const variant = props.variant === "sunk" ? "sunk" : "card";
      const track = slides.map(slide =>
        `<div class="janus-openui-carousel-slide">${ctx.renderChildren(slide)}</div>`
      ).join("");
      return `<div class="janus-openui-carousel" data-variant="${ctx.escape(variant)}">` +
        `<div class="janus-openui-carousel-track" tabindex="0" role="region" aria-roledescription="carousel" aria-label="Carousel">${track}</div>` +
        `<button type="button" class="janus-openui-carousel-button" data-carousel-prev hidden aria-label="Previous slide">${carouselIcon(ctx, "chevron-left")}</button>` +
        `<button type="button" class="janus-openui-carousel-button" data-carousel-next hidden aria-label="Next slide">${carouselIcon(ctx, "chevron-right")}</button>` +
        `</div>`;
    },
    mount(container, props, ctx) {
      const track = container.querySelector(".janus-openui-carousel-track");
      const prev = container.querySelector("[data-carousel-prev]");
      const next = container.querySelector("[data-carousel-next]");
      if (!track) return () => {};

      const root = track.parentElement;
      function show(button, visible) {
        if (!button) return;
        button.hidden = !visible;
        if (visible && !button.parentNode) {
          if (button === prev && next && next.parentNode) root.insertBefore(prev, next);
          else root.appendChild(button);
        } else if (!visible && button.parentNode) {
          button.remove();
        }
      }

      function scrollTo(direction) {
        const slides = Array.from(track.children);
        if (!slides.length) return;
        const bounds = track.getBoundingClientRect();
        const visibleIndex = slides.findIndex(slide => slide.getBoundingClientRect().left >= bounds.left - 1);
        const current = visibleIndex === -1 ? slides.length - 1 : visibleIndex;
        const index = direction === "left"
          ? Math.max(0, current - 1)
          : Math.min(slides.length - 1, current + 1);
        const target = slides[index];
        if (!target) return;
        const left = target.getBoundingClientRect().left - bounds.left + track.scrollLeft;
        track.scrollTo({ left, behavior: "smooth" });
      }

      const onPrev = () => scrollTo("left");
      const onNext = () => scrollTo("right");

      function update() {
        const max = track.scrollWidth - track.clientWidth;
        const canLeft = track.scrollLeft > 1;
        const canRight = max > 1 && track.scrollLeft < max - 1;
        show(prev, canLeft);
        show(next, canRight);
        track.classList.toggle("janus-openui-carousel-mask-left", canLeft);
        track.classList.toggle("janus-openui-carousel-mask-right", canRight);
      }

      update();
      if (prev) prev.addEventListener("click", onPrev);
      if (next) next.addEventListener("click", onNext);
      track.addEventListener("scroll", update, { passive: true });
      const resize = typeof ResizeObserver === "function" ? new ResizeObserver(update) : null;
      if (resize) resize.observe(track);
      const mutation = typeof MutationObserver === "function"
        ? new MutationObserver(update)
        : null;
      if (mutation) mutation.observe(track, { childList: true, subtree: true });

      return () => {
        if (prev) prev.removeEventListener("click", onPrev);
        if (next) next.removeEventListener("click", onNext);
        track.removeEventListener("scroll", update);
        if (resize) resize.disconnect();
        if (mutation) mutation.disconnect();
      };
    }
  });

  janus.openui.register("Modal", {
    render(props, ctx) {
      const size = props.size === "sm" || props.size === "lg" ? props.size : "md";
      const title = props.title ?? "";
      const openui = ctx && ctx.openui;
      const field = openui && typeof openui.getStateField === "function"
        ? openui.getStateField("open", props.open)
        : null;
      const isOpen = field
        ? field.value === true || field.value === "true"
        : props.open === true;
      return `<dialog class="janus-openui-modal" data-size="${ctx.escape(size)}" aria-label="${ctx.escape(title)}"${isOpen ? " open" : ""}${J.runtimeMissing(ctx)}>` +
        `<div class="janus-openui-modal-header"><h3 class="janus-openui-modal-title">${ctx.escape(title)}</h3>` +
        `<button type="button" data-modal-close="true" aria-label="Close"><span aria-hidden="true">×</span></button></div>` +
        `<div class="janus-openui-modal-body">${ctx.renderChildren(props.children)}</div></dialog>`;
    },
    mount(container, props, ctx) {
      const dialog = container.tagName === "DIALOG" ? container : container.querySelector("dialog");
      if (!dialog) return () => {};
      const openui = ctx && ctx.openui;
      const field = openui && typeof openui.getStateField === "function"
        ? openui.getStateField("open", props.open)
        : null;
      const isOpen = field
        ? field.value === true || field.value === "true"
        : props.open === true;
      let isModal = false;
      try {
        isModal = typeof dialog.matches === "function" && dialog.matches(":modal");
      } catch (error) {
        // Older DOM implementations do not know :modal; treat it as inline.
      }
      if (isOpen && typeof dialog.showModal === "function" && !isModal) {
        const wasOpen = dialog.hasAttribute("open");
        // The static markup carries `open` so previews stay visible. Remove it
        // before showModal(), otherwise the dialog is already open and cannot
        // be promoted to the top layer.
        if (wasOpen) dialog.removeAttribute("open");
        try {
          dialog.showModal();
        } catch (error) {
          if (wasOpen) dialog.setAttribute("open", "");
        }
      }
      const closeButton = dialog.querySelector("[data-modal-close]");
      const close = () => {
        if (field) field.setValue(false);
        if (dialog.open) dialog.close();
        else dialog.removeAttribute("open");
      };
      const onDialogClose = () => {
        if (field && field.value !== false) field.setValue(false);
      };
      const onBackdropClick = event => {
        if (event.target === dialog) close();
      };
      if (closeButton) closeButton.addEventListener("click", close);
      dialog.addEventListener("close", onDialogClose);
      dialog.addEventListener("click", onBackdropClick);
      return () => {
        if (closeButton) closeButton.removeEventListener("click", close);
        dialog.removeEventListener("close", onDialogClose);
        dialog.removeEventListener("click", onBackdropClick);
        if (dialog.open) dialog.close();
      };
    }
  });
})();
