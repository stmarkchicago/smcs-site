/* St. Mark Christian School - the homepage hero's optional clip. The photograph is the poster and the
   fallback; the clip loads only when the visitor allows motion, is not saving data and is not on a
   phone, and fades in once it can play. Nothing here is needed for the page to read. */
(function () {
  "use strict";
  var videos = document.querySelectorAll("video.bg-video[data-src]");
  if (!videos.length) return;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var saveData = navigator.connection && navigator.connection.saveData;
  if (reduce || saveData) return;
  videos.forEach(function (v) {
    if (v.hasAttribute("data-phone-off") && window.innerWidth < 900) return;
    v.addEventListener("playing", function () { v.classList.add("is-ready"); }, { once: true });
    v.src = v.getAttribute("data-src");
    v.load();
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  });
})();
