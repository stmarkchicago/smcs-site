/**
 * Phase 3: the production server (health, compression, caching), the Squarespace redirect
 * map, and the event beacon (no cookie, only the two allowed events).
 */
import { test, expect } from "@playwright/test";

test("the health endpoint answers and the server hides its signature", async ({ request }) => {
  const res = await request.get("/healthz");
  expect(res.status()).toBe(200);
  expect(await res.text()).toBe("ok");
  expect(res.headers()["x-powered-by"]).toBeUndefined();
});

test("pages are compressed and the design-system script is cached", async ({ request }) => {
  const page = await request.get("/", { headers: { "accept-encoding": "gzip" } });
  expect(page.headers()["content-encoding"]).toBe("gzip");
  const js = await request.get("/site.js");
  expect(js.headers()["cache-control"]).toContain("max-age=3600");
});

test("every Squarespace address redirects permanently to its new page", async ({ request }) => {
  const cases: [string, string][] = [
    ["/home-2", "/"],
    ["/about-us", "/about/about-st-marks"],
    ["/why-montessori", "/programs/the-montessori-environment"],
    ["/monthly-highlights/december2024", "/community/news-stories"],
    ["/parent-portal", "https://accounts.renweb.com/Account/Login"],
    ["/statementoffaith/", "/about/statement-of-faith"],
  ];
  for (const [from, to] of cases) {
    const res = await request.get(from, { maxRedirects: 0 });
    expect(res.status(), from).toBe(301);
    expect(res.headers()["location"], from).toBe(to);
    // a page can be moved back in the CMS, so a browser keeps a redirect for a minute, not for good
    expect(res.headers()["cache-control"], from).toBe("public, max-age=60");
  }
});

test("the site sets no cookie on a public page", async ({ page }) => {
  await page.goto("/admissions/inquire");
  await page.waitForLoadState("networkidle");
  expect(await page.context().cookies()).toEqual([]);
});

test("a click on Request a Visit sends the visit-requested event, nothing else", async ({ page }) => {
  const events: string[] = [];
  await page.route("**/api/event", async (route) => {
    events.push(route.request().postData() ?? "");
    await route.fulfill({ status: 204 });
  });
  await page.goto("/admissions/visit");
  await page.getByRole("link", { name: "Request a Visit" }).click();
  await expect.poll(() => events.length).toBe(1);
  expect(JSON.parse(events[0])).toEqual({ name: "visit-requested", page: "/admissions/visit" });
});

test("a click on the FACTS inquiry form sends the inquiry-form-opened event", async ({ page }) => {
  const events: string[] = [];
  await page.route("**/api/event", async (route) => {
    events.push(route.request().postData() ?? "");
    await route.fulfill({ status: 204 });
  });
  // The form opens in a new tab, so the stub is set on the whole browser context.
  await page.context().route("https://sis.factsmgt.com/**", (route) => route.fulfill({ status: 200, body: "stub" }));
  await page.goto("/admissions/inquire");
  const newTab = page.waitForEvent("popup");
  await page.getByRole("link", { name: "Open the form" }).click();
  expect((await newTab).url()).toContain("sis.factsmgt.com/admissions-parent/inquire");
  expect(page.url()).toContain("/admissions/inquire");
  await expect.poll(() => events.length).toBe(1);
  expect(JSON.parse(events[0])).toEqual({ name: "inquiry-form-opened", page: "/admissions/inquire" });
});

test("the beacon endpoint accepts only the two events", async ({ request }) => {
  expect((await request.post("/api/event", { data: { name: "visit-requested", page: "/x" } })).status()).toBe(204);
  expect((await request.post("/api/event", { data: { name: "anything-else" } })).status()).toBe(400);
  expect((await request.post("/api/event", { data: "not json", headers: { "content-type": "application/json" } })).status()).toBe(400);
  expect((await request.get("/api/event")).status()).toBe(405);
});
