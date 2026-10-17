import { describe, expect, it } from "vitest";
import { matchRedirect } from "~/lib/site.server";
import { isEventName, trackEvent, trackPageView, analyticsEnabled } from "~/analytics.server";
import squarespace from "../../tools/seed/redirects-squarespace.json" with { type: "json" };
import seed from "../../data/seed/site.json" with { type: "json" };

describe("redirects", () => {
  const rules = [
    { from: "/old", to: "/new" },
    { from: "/monthly-highlights/*", to: "/community/news-stories" },
  ];
  it("matches exact addresses, with or without a trailing slash", () => {
    expect(matchRedirect(rules, "/old")).toBe("/new");
    expect(matchRedirect(rules, "/old/")).toBe("/new");
    expect(matchRedirect(rules, "/older")).toBeUndefined();
  });
  it("matches everything beneath a /* rule", () => {
    expect(matchRedirect(rules, "/monthly-highlights")).toBe("/community/news-stories");
    expect(matchRedirect(rules, "/monthly-highlights/december2024")).toBe("/community/news-stories");
    expect(matchRedirect(rules, "/monthly-highlightsx")).toBeUndefined();
  });
  it("sends every Squarespace address to a page of the new site or to FACTS", () => {
    const paths = new Set(seed.pages.map((p) => p.path));
    for (const r of squarespace.redirects) {
      const target = r.to.split("#")[0];
      expect(paths.has(target) || target.startsWith("https://"), `${r.from} → ${r.to}`).toBe(true);
    }
    expect(seed.settings.redirects.length).toBe(2 + squarespace.redirects.length);
  });
});

describe("analytics", () => {
  it("knows only the two events and records nothing without a connection string", () => {
    expect(isEventName("visit-requested")).toBe(true);
    expect(isEventName("inquiry-form-opened")).toBe(true);
    expect(isEventName("pageview")).toBe(false);
    expect(analyticsEnabled()).toBe(false);
    expect(() => trackEvent("visit-requested", "/x")).not.toThrow();
    expect(() => trackPageView("/x")).not.toThrow();
  });
});
