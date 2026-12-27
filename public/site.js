/* St. Mark Christian School - V6 site script. Small, dependency-free, progressive:
   every page reads fully without it and with reduced motion set. It only adds behaviour:
   header solid on scroll, one menu open at a time, the phone drawer, the scroll-in reveal,
   the programs stepper (pinned or switched, one stage at a time), and the footer year. */
(function () {
  "use strict";
  var d = document, html = d.documentElement, w = window;
  var reduce = w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var raf = w.requestAnimationFrame || function (f) { return setTimeout(f, 16); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };

  /* 1. Header: transparent over a dark hero, solid after 40px (bar style only). */
  var header = d.querySelector("[data-header]");
  function headerState() { if (header) header.classList.toggle("is-solid", w.scrollY > 40); }

  /* 2. Menus are <details>: they work without the script; the script keeps one open at a
        time and closes them on Escape or a click elsewhere. */
  var groups = $$(".nav-group");
  groups.forEach(function (g) {
    g.addEventListener("toggle", function () {
      if (g.open) groups.forEach(function (o) { if (o !== g) o.open = false; });
    });
  });
  d.addEventListener("click", function (e) {
    groups.forEach(function (g) { if (g.open && !g.contains(e.target)) g.open = false; });
  });

  /* 3. Phone drawer. Without the script the menu icon is a link to #site-nav (CSS :target). */
  var toggle = d.querySelector(".menu-toggle"), nav = d.getElementById("site-nav");
  function setDrawer(open) {
    if (!toggle || !nav) return;
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    nav.classList.toggle("is-open", open);
    if (header) header.classList.toggle("drawer-open", open);
    html.classList.toggle("drawer-lock", open);
  }
  if (toggle) toggle.addEventListener("click", function (e) {
    e.preventDefault();
    setDrawer(toggle.getAttribute("aria-expanded") !== "true");
  });
  d.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    groups.forEach(function (g) { if (g.open) { g.open = false; g.querySelector("summary").focus(); } });
    if (toggle && toggle.getAttribute("aria-expanded") === "true") { setDrawer(false); toggle.focus(); }
  });
  w.addEventListener("resize", function () { if (w.innerWidth > 980) setDrawer(false); });

  /* 4. Scroll-in reveal: rise and fade, 90ms stagger. Off under reduced motion. */
  var reveal = $$("[data-reveal]");
  if (!reduce && "IntersectionObserver" in w && reveal.length) {
    html.classList.add("reveal-ready");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.08 });
    reveal.forEach(function (el) { io.observe(el); });
    setTimeout(function () {             /* safety: anything already on screen shows */
      reveal.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < w.innerHeight && r.bottom > 0) el.classList.add("is-in");
      });
    }, 2500);
  }

  /* 5. Programs stepper: one stage at a time on every screen; the five panels are never stacked (Fr. Theo, 4 October 2026).
        Each tile is a link to its program page. With the script the block is in one of two states.
        Pinned (the classical theme only, motion allowed, wider than 640px): the frame stays in view while the page scroll
        moves through the stages. The vendor theme never pins: its tiles are five buttons (the Fathers, 27 December 2026).
        The script tries the full tiles, then the compact thumbnails, then the thumbnails with a tighter panel, measures
        whether every stage fits the frame, and keeps the first form that fits.
        Switched (the vendor theme always; phones, reduced motion, or a screen too short for the tightest pinned form): only the selected stage's
        panel is in the page and the tiles are the switch; on phones they are one strip that scrolls sideways.
        In both states a tile selects its stage and the selected tile opens its page. Without the script the panels
        sit side by side in a strip (CSS). */
  var st = d.querySelector("[data-stepper]");
  if (st) {
    var track = st.querySelector(".stepper-track");
    var rail = st.querySelector(".stepper-rail"), box = st.querySelector(".stage-panels");
    var dots = $$(".stage-btn", st), panels = $$(".stage-panel", st), hint = st.querySelector(".journey-hint");
    var n = panels.length, current = -1, pinned = false;
    var phone = w.matchMedia("(max-width: 640px)"), wide = w.matchMedia("(min-width: 1000px)");
    var buttons = html.getAttribute("data-theme") === "vendor";   /* the vendor theme never pins: its five tiles are buttons, one stage shown (the Fathers, 27 December 2026) */
    var FORMS = ["", "is-compact", "is-compact is-tight"];   /* full tiles, thumbnails, thumbnails with a tighter panel */
    var form = function (f) {
      st.classList.remove("is-compact", "is-tight");
      f.split(" ").forEach(function (c) { if (c) st.classList.add(c); });
    };
    var fill = function (v) { rail.style.setProperty("--fill", Math.min(1, Math.max(0, v)).toFixed(3)); };
    var select = function (i) {
      if (i === current) return;
      current = i;
      dots.forEach(function (b, k) {
        if (k === i) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
        b.classList.toggle("is-done", k < i);
      });
      panels.forEach(function (p, k) {
        p.classList.toggle("is-active", k === i);
        if (k === i && pinned && !reduce) { p.classList.remove("is-entering"); void p.offsetWidth; p.classList.add("is-entering"); }
      });
      if (!pinned) fill(n > 1 ? i / (n - 1) : 1);
    };
    var update = function () {                  /* pinned: the scroll position chooses the stage */
      if (!pinned) return;
      var len = track.offsetHeight - w.innerHeight;
      var p = Math.min(1, Math.max(0, -track.getBoundingClientRect().top / len));
      select(Math.min(n - 1, Math.floor(p * n)));
      fill((p * n - 0.5) / (n - 1));
      if (hint) hint.style.setProperty("--fill", p.toFixed(3));
    };
    var fits = function () {                    /* every stage must fit the room under the tiles in the pinned frame */
      var room = box.getBoundingClientRect().height + 1;
      return panels.every(function (pn) { return pn.getBoundingClientRect().height <= room; });
    };
    var layout = function () {
      var keep = Math.max(0, current);
      st.classList.remove("is-pinned", "is-switch");
      form("");
      pinned = false;
      if (!buttons && !phone.matches && !reduce) {
        st.classList.add("is-pinned");
        var forms = wide.matches ? FORMS : FORMS.slice(1);   /* below 1000px the tiles are thumbnails already */
        for (var k = 0; k < forms.length && !pinned; k++) { form(forms[k]); pinned = fits(); }
        if (!pinned) { st.classList.remove("is-pinned"); form(""); }
      }
      st.classList.toggle("is-switch", !pinned);
      current = -1;
      if (pinned) update(); else select(keep);
    };
    dots.forEach(function (b, k) {
      b.addEventListener("click", function (e) {
        if (k === current) { if (buttons) e.preventDefault(); return; }   /* the selected tile opens its program page; a selected button stays put (the panel carries the link) */
        e.preventDefault();
        if (pinned) {
          var top = track.getBoundingClientRect().top + w.scrollY;
          w.scrollTo({ top: top + ((k + 0.5) / n) * (track.offsetHeight - w.innerHeight), behavior: reduce ? "auto" : "smooth" });
          return;
        }
        select(k);
        var r = rail.getBoundingClientRect(), t = b.getBoundingClientRect();   /* keep the chosen tile in view in the phone strip */
        if (t.left < r.left || t.right > r.right) rail.scrollBy({ left: (t.left + t.right - r.left - r.right) / 2, behavior: reduce ? "auto" : "smooth" });
      });
    });
    /* a link that takes keyboard focus inside a stage not shown brings that stage forward */
    panels.forEach(function (pn, k) {
      pn.addEventListener("focusin", function () {
        if (pinned && k !== current) dots[k].click();
      });
    });
    var ticking = false;
    w.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      raf(function () { ticking = false; headerState(); update(); });
    }, { passive: true });
    var rt;
    w.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(layout, 150); });
    w.addEventListener("load", layout);
    if (d.fonts) {                              /* measure again once the web fonts have replaced the fallback */
      if (d.fonts.ready) d.fonts.ready.then(layout);
      if (d.fonts.addEventListener) d.fonts.addEventListener("loadingdone", function () { clearTimeout(rt); rt = setTimeout(layout, 50); });
    }
    layout();
  } else {
    w.addEventListener("scroll", function () { raf(headerState); }, { passive: true });
  }
  headerState();

  /* 6. The copyright year follows the calendar (V5 Part 8, element 14). */
  $$("[data-year]").forEach(function (el) { el.textContent = String(new Date().getFullYear()); });
})();
