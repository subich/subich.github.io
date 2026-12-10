// Small interactions for subich.dev. No dependencies.
//
// The motion here follows the principles of animation: anticipation before
// a window closes, pose-to-pose "zoom rectangles" when one opens, overlapping
// action as content arrives, follow-through when a window collapses, and
// secondary actions such as the clock and the dithered portrait.

(function () {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ZOOM_KEY = "zoom-from";

  // -------------------------------------------------------------------------
  // Zoom rectangles: outlines that travel between two boxes.
  // Pose to pose: we key the start and end boxes and let easing fill in.
  // -------------------------------------------------------------------------
  function zoomRects(from, to, { count = 6, duration = 300, stagger = 32 } = {}) {
    if (reduceMotion() || !from || !to || !Element.prototype.animate) {
      return Promise.resolve();
    }
    const box = (r) => ({
      left: r.left + "px",
      top: r.top + "px",
      width: Math.max(r.width, 2) + "px",
      height: Math.max(r.height, 2) + "px",
    });
    const animations = [];
    for (let i = 0; i < count; i++) {
      const rect = document.createElement("div");
      rect.className = "zoom-rect";
      Object.assign(rect.style, box(from));
      document.body.appendChild(rect);
      const anim = rect.animate(
        [
          Object.assign({ opacity: 1 }, box(from)),
          Object.assign({ opacity: 1, offset: 0.85 }, box(to)),
          Object.assign({ opacity: 0 }, box(to)),
        ],
        { duration, delay: i * stagger, easing: "cubic-bezier(.65, 0, .35, 1)", fill: "both" },
      );
      anim.finished.then(
        () => rect.remove(),
        () => rect.remove(),
      );
      animations.push(anim.finished.catch(() => {}));
    }
    return Promise.all(animations);
  }

  function rectOf(el) {
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  }

  // Remember where a click came from, so the next page can zoom out of it
  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[href]");
    if (!link || link.target === "_blank" || event.defaultPrevented) return;
    // A click that opens a new tab doesn't load a page here
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin) return;
    // A jump within this page (the skip link, a tag anchor) loads nothing either
    if (url.pathname === location.pathname && url.hash) return;
    try {
      sessionStorage.setItem(ZOOM_KEY, JSON.stringify(rectOf(link)));
    } catch {
      /* storage may be off */
    }
  });

  // -------------------------------------------------------------------------
  // Opening the main window
  // -------------------------------------------------------------------------
  function openWindow(win, fromRect) {
    win.classList.remove("is-closed", "is-shown");
    const target = rectOf(win);
    const visibleTarget = {
      left: target.left,
      top: Math.max(target.top, 0),
      width: target.width,
      height: Math.min(target.height, window.innerHeight - Math.max(target.top, 0)),
    };
    const from = fromRect || {
      left: window.innerWidth / 2 - 20,
      top: Math.max(target.top + 40, 60),
      width: 40,
      height: 24,
    };
    return zoomRects(from, visibleTarget).then(() => {
      win.classList.add("is-shown");
      if (!reduceMotion()) {
        win.classList.add("is-opening");
        setTimeout(() => win.classList.remove("is-opening"), 1400);
      }
    });
  }

  function initWindow() {
    const win = document.querySelector("[data-window]");
    if (!win) return;

    // Open with zoom rectangles from wherever the visitor clicked
    if (root.classList.contains("motion-ok")) {
      let from = null;
      try {
        from = JSON.parse(sessionStorage.getItem(ZOOM_KEY) || "null");
        sessionStorage.removeItem(ZOOM_KEY);
      } catch {
        /* ignore */
      }
      openWindow(win, from);
    }

    // Collapse box and double-clicking the title bar roll the window up
    const shade = win.querySelector("[data-shade]");
    const titlebar = win.querySelector("[data-titlebar]");
    const toggleShade = () => {
      const shaded = win.classList.toggle("is-shaded");
      shade.setAttribute("aria-expanded", String(!shaded));
      shade.setAttribute("aria-label", shaded ? "Expand window" : "Collapse window");
      if (!reduceMotion()) {
        win.classList.remove("is-settling");
        // Follow-through: settle once the roll finishes
        setTimeout(() => {
          win.classList.add("is-settling");
          setTimeout(() => win.classList.remove("is-settling"), 450);
        }, 300);
      }
    };
    if (shade) shade.addEventListener("click", toggleShade);
    if (titlebar) {
      titlebar.addEventListener("dblclick", (e) => {
        if (!e.target.closest(".window-box")) toggleShade();
      });
    }

    // Close box: the window swells a touch (anticipation), then zooms down
    // into a desktop icon. Clicking the icon zooms it back open.
    const close = win.querySelector("[data-close-window]");
    const reopen = document.querySelector("[data-reopen]");
    const banksy = initBanksy();
    if (close && reopen) {
      close.addEventListener("click", () => {
        const from = rectOf(win);
        const finish = () => {
          win.classList.add("is-closed");
          reopen.hidden = false;
          reopen.focus();
          return zoomRects(from, rectOf(reopen), { duration: 260, stagger: 26 }).then(
            banksy.arrive,
          );
        };
        if (reduceMotion() || !win.animate) {
          finish();
          return;
        }
        // Hold the last frame until the window is hidden, so it doesn't flash back
        const leave = win.animate(
          [
            { transform: "none" },
            { transform: "scale(1.012)", offset: 0.4 },
            { transform: "scale(.97)", opacity: 0 },
          ],
          { duration: 220, easing: "cubic-bezier(.55, 0, .85, .35)", fill: "forwards" },
        );
        const done = () => {
          const zoom = finish();
          leave.cancel();
          return zoom;
        };
        leave.finished.then(done, done);
      });
      reopen.addEventListener("click", () => {
        const from = rectOf(reopen);
        reopen.hidden = true;
        banksy.leave();
        openWindow(win, from).then(() => close.focus());
      });
    }
  }

  // -------------------------------------------------------------------------
  // Easter egg: closing the window lets Banksy, an American Eskimo dog, out
  // onto the desktop. He hops in, wags and blinks, and hops when petted.
  // -------------------------------------------------------------------------
  function initBanksy() {
    const dog = document.querySelector("[data-banksy]");
    if (!dog) return { arrive() {}, leave() {} };

    // Restart a one-shot animation class, even if it's already on
    const timers = {};
    const play = (name, ms) => {
      dog.classList.remove(name);
      void dog.offsetWidth;
      dog.classList.add(name);
      clearTimeout(timers[name]);
      timers[name] = setTimeout(() => dog.classList.remove(name), ms);
    };

    dog.addEventListener("click", () => {
      play("is-hopping", 600);
      play("is-happy", 900);
    });

    return {
      arrive() {
        dog.hidden = false;
        play("is-arriving", 700);
      },
      leave() {
        dog.hidden = true;
        dog.classList.remove("is-arriving", "is-hopping", "is-happy");
      },
    };
  }

  // -------------------------------------------------------------------------
  // Menu bar clock (secondary action: the colon blinks)
  // -------------------------------------------------------------------------
  function initClock() {
    const clock = document.querySelector("[data-clock]");
    if (!clock) return;
    const render = () => {
      const now = new Date();
      const parts = new Intl.DateTimeFormat(undefined, {
        hour: "numeric",
        minute: "2-digit",
      }).formatToParts(now);
      clock.textContent = "";
      parts.forEach((part) => {
        if (part.type === "literal" && part.value.trim() === ":") {
          const colon = document.createElement("span");
          colon.className = "colon";
          colon.textContent = ":";
          clock.appendChild(colon);
        } else {
          clock.appendChild(document.createTextNode(part.value));
        }
      });
      clock.setAttribute("datetime", now.toISOString());
    };
    render();
    setTimeout(
      () => {
        render();
        setInterval(render, 60000);
      },
      (60 - new Date().getSeconds()) * 1000,
    );
  }

  // -------------------------------------------------------------------------
  // Dithered portrait. Atkinson dithering turns the photo into a 1-bit
  // bitmap in the page's ink and paper colors.
  // -------------------------------------------------------------------------
  function initPortrait() {
    const figure = document.querySelector("[data-portrait]");
    if (!figure) return;
    const img = figure.querySelector("img");
    const size = 112; // bitmap resolution; shown at 1.5x for chunky pixels
    let canvas = null;

    const cssColor = (name) => {
      const probe = document.createElement("span");
      probe.style.color = "var(" + name + ")";
      document.body.appendChild(probe);
      const rgb = getComputedStyle(probe).color.match(/\d+/g).map(Number);
      probe.remove();
      return rgb;
    };

    const draw = (scan) => {
      if (!img.complete || !img.naturalWidth) return;
      try {
        canvas = canvas || document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        canvas.setAttribute("aria-hidden", "true");
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        // Cover-crop to a square
        const s = Math.min(img.naturalWidth, img.naturalHeight);
        ctx.drawImage(
          img,
          (img.naturalWidth - s) / 2,
          (img.naturalHeight - s) / 2,
          s,
          s,
          0,
          0,
          size,
          size,
        );
        const data = ctx.getImageData(0, 0, size, size);
        const px = data.data;
        const lum = new Float32Array(size * size);
        for (let i = 0; i < size * size; i++) {
          const l = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2];
          lum[i] = Math.min(255, Math.max(0, (l - 128) * 1.15 + 136)); // a little contrast
        }
        const spread = [
          [1, 0],
          [2, 0],
          [-1, 1],
          [0, 1],
          [1, 1],
          [0, 2],
        ];
        const ink = cssColor("--ink");
        const paper = cssColor("--paper");
        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            const i = y * size + x;
            const value = lum[i] < 128 ? 0 : 255;
            const err = (lum[i] - value) / 8; // Atkinson spreads 6/8 of the error
            spread.forEach(([dx, dy]) => {
              const nx = x + dx,
                ny = y + dy;
              if (nx >= 0 && nx < size && ny < size) lum[ny * size + nx] += err;
            });
            const c = value === 0 ? ink : paper;
            px[i * 4] = c[0];
            px[i * 4 + 1] = c[1];
            px[i * 4 + 2] = c[2];
            px[i * 4 + 3] = 255;
          }
        }
        ctx.putImageData(data, 0, 0);
        if (!canvas.parentNode) figure.appendChild(canvas);
        figure.classList.add("is-dithered");
        if (scan && !reduceMotion()) {
          figure.classList.add("is-scanning");
          setTimeout(() => figure.classList.remove("is-scanning"), 1200);
        }
      } catch {
        // Canvas was blocked (for example by CORS); the grayscale photo stays.
        if (canvas && canvas.parentNode) canvas.remove();
        figure.classList.remove("is-dithered");
      }
    };

    if (img.complete) draw(true);
    else img.addEventListener("load", () => draw(true), { once: true });
    document.addEventListener("themechange", () => draw(false));
  }

  // -------------------------------------------------------------------------
  // The sticky note swings when clicked (arcs + follow-through)
  // -------------------------------------------------------------------------
  function initNote() {
    const note = document.querySelector("[data-note]");
    if (!note) return;
    note.addEventListener("click", () => {
      if (reduceMotion()) return;
      note.classList.remove("is-swinging");
      void note.offsetWidth;
      note.classList.add("is-swinging");
    });
    note.addEventListener("animationend", () => note.classList.remove("is-swinging"));
  }

  // -------------------------------------------------------------------------
  // Blog filters: search and tags narrow the list in place. The chosen tag
  // lives in the address (?tag=…) so a filtered list can be shared.
  // -------------------------------------------------------------------------
  function initBlogFilters() {
    const filters = document.querySelector("[data-blog-filters]");
    const list = document.querySelector("[data-post-list]");
    if (!filters || !list) return;

    const search = filters.querySelector("[data-filter-search]");
    const chips = Array.from(filters.querySelectorAll("[data-filter-tag]"));
    const empty = document.querySelector("[data-filter-empty]");
    const status = document.querySelector("[data-filter-status]");
    const rows = Array.from(list.children).map((li) => {
      const tags = (li.dataset.tags || "").split(" ").filter(Boolean);
      const text = (li.textContent + " " + tags.join(" ").replace(/-/g, " ")).toLowerCase();
      return { li, tags, text };
    });
    const known = new Set(chips.map((chip) => chip.dataset.filterTag));
    let tag = "";

    function apply({ animate = true } = {}) {
      const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
      let shown = 0;
      rows.forEach(({ li, tags, text }) => {
        const match = (!tag || tags.includes(tag)) && words.every((w) => text.includes(w));
        if (match) shown++;
        if (match && li.hidden && animate && !reduceMotion()) {
          li.classList.remove("is-entering");
          void li.offsetWidth;
          li.classList.add("is-entering");
        }
        li.hidden = !match;
      });
      chips.forEach((chip) => {
        chip.setAttribute("aria-pressed", String(chip.dataset.filterTag === tag));
      });
      if (empty) empty.hidden = shown > 0;
      if (status) {
        const total = rows.length;
        const items = (n) => n + (n === 1 ? " item" : " items");
        status.textContent = shown === total ? items(total) : shown + " of " + items(total);
      }
    }

    function setTag(next) {
      tag = known.has(next) ? next : "";
      const url = new URL(window.location.href);
      if (tag) url.searchParams.set("tag", tag);
      else url.searchParams.delete("tag");
      history.replaceState(history.state, "", url);
    }

    chips.forEach((chip) => {
      chip.addEventListener("click", () => {
        const next = chip.dataset.filterTag;
        setTag(next === tag ? "" : next);
        apply();
      });
    });
    search.addEventListener("input", () => apply());
    list.addEventListener("animationend", (event) => {
      event.target.classList.remove("is-entering");
    });

    const fromUrl = new URLSearchParams(window.location.search).get("tag") || "";
    tag = known.has(fromUrl) ? fromUrl : "";
    filters.hidden = false;
    apply({ animate: false });
  }

  // -------------------------------------------------------------------------
  // Tags used to have a page of their own. Old links such as /blog/tags#rust
  // land there, so send them on to the filtered blog list (/blog/?tag=rust).
  // -------------------------------------------------------------------------
  function initTagsRedirect() {
    const link = document.querySelector("[data-tags-redirect]");
    if (!link) return;
    const tag = decodeURIComponent(window.location.hash.slice(1));
    window.location.replace(link.href + (tag ? "?tag=" + encodeURIComponent(tag) : ""));
  }

  function init() {
    initTagsRedirect();
    initWindow();
    initClock();
    initPortrait();
    initNote();
    initBlogFilters();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
