/* St. Mark Christian School - the vendor theme's polish (template 1's "polish layer"): a thin gold
   scroll-progress bar, and photographs that settle in from a slight zoom as their section reveals.
   Nothing here is needed for the page to read; under reduced motion it does nothing. */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return;
  document.querySelectorAll("[data-reveal]").forEach(function (el) {
    el.querySelectorAll(":scope > img, :scope > figure > img, :scope .photo > img, :scope .arch > img").forEach(function (img) {
      img.classList.add("reveal-media");
    });
  });
  var bar = document.createElement("div");
  bar.className = "scroll-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  var ticking = false;
  function update() {
    ticking = false;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = "scaleX(" + (h > 0 ? Math.min(1, window.scrollY / h) : 0) + ")";
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener("resize", update);
  update();
})();
