/* St. Mark Christian School - the two events the school counts (punch list §3). No cookie, no
   identifier: a click on the FACTS inquiry form, or on Request a Visit, sends the event's name and
   the page it came from. Everything else is a page view, counted by the server. */
(function () {
  "use strict";
  if (!navigator.sendBeacon) return;
  function send(name) {
    try {
      navigator.sendBeacon("/api/event", new Blob([JSON.stringify({ name: name, page: location.pathname })], { type: "application/json" }));
    } catch (e) {}
  }
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!a) return;
    var href = a.getAttribute("href") || "";
    if (href.indexOf("sis.factsmgt.com/admissions-parent/inquire") !== -1) send("inquiry-form-opened");
    else if (/#inquiry-form$/.test(href) && /request a visit/i.test(a.textContent || "")) send("visit-requested");
  });
})();
