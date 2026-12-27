/**
 * The behaviour the design system's script adds (directive §6.2, §6.11, §6.12):
 * the header turns solid on scroll, one menu opens at a time, the phone drawer,
 * and the programs stepper: five buttons, one stage shown, on a wide screen and on a phone.
 */
import { test, expect } from "@playwright/test";

test("the header is transparent over the hero and solid after 40px of scroll", async ({ page }) => {
  await page.goto("/");
  const header = page.locator("[data-header]");
  await expect(header).not.toHaveClass(/is-solid/);
  await page.mouse.wheel(0, 200);
  await expect(header).toHaveClass(/is-solid/);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(header).not.toHaveClass(/is-solid/);
});

test("one menu is open at a time and Escape closes it", async ({ page }) => {
  await page.goto("/about/about-st-marks");
  const groups = page.locator(".nav-group");
  await groups.nth(0).locator("summary").click();
  await expect(groups.nth(0)).toHaveAttribute("open", "");
  await groups.nth(1).locator("summary").click();
  await expect(groups.nth(1)).toHaveAttribute("open", "");
  await expect(groups.nth(0)).not.toHaveAttribute("open", "");
  await page.keyboard.press("Escape");
  await expect(groups.nth(1)).not.toHaveAttribute("open", "");
  // the current page is marked in its menu
  await expect(page.locator('.nav-menu a[aria-current="page"]')).toHaveText("About St. Mark's");
});

test("the Middle School menu item carries the Forthcoming tag", async ({ page }) => {
  await page.goto("/");
  await page.locator(".nav-group").nth(1).locator("summary").click();
  const item = page.locator(".nav-menu a", { hasText: "Middle School" });
  await expect(item.locator(".menu-tag")).toHaveText("Forthcoming");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("the menu icon opens the drawer and Escape closes it", async ({ page }) => {
    await page.goto("/");
    const toggle = page.locator(".menu-toggle");
    const nav = page.locator("#site-nav");
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(nav).toHaveClass(/is-open/);
    await expect(nav.getByRole("link", { name: "Apply" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  test("the stepper's buttons: a tap shows that stage, and a tap on the selected one stays on the page", async ({ page }) => {
    await page.goto("/");
    const stepper = page.locator("[data-stepper]");
    await expect(stepper).toHaveClass(/is-switch/);
    const tiles = stepper.locator(".stage-btn");
    await expect(tiles.nth(0)).toHaveAttribute("aria-current", "step");
    await tiles.nth(2).click();
    await expect(tiles.nth(2)).toHaveAttribute("aria-current", "step");
    await expect(stepper.locator("#stage-3")).toHaveClass(/is-active/);
    await expect(stepper.locator("#stage-3")).toBeVisible();
    await expect(stepper.locator("#stage-1")).toBeHidden();
    await tiles.nth(2).click();
    await expect(stepper.locator("#stage-3")).toBeVisible();
    expect(new URL(page.url()).pathname).toBe("/");
    // all five are in view at once: nothing to swipe through
    for (let i = 0; i < 5; i++) await expect(tiles.nth(i)).toBeInViewport();
  });

  test("the page never scrolls sideways", async ({ page }) => {
    for (const path of ["/", "/programs/programs-overview", "/admissions/tuition-scholarships", "/community/events-calendar"]) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });
});

test("on a wide screen the five stages are upright buttons: a click shows the stage, and scrolling changes nothing", async ({ page }) => {
  await page.goto("/");
  const stepper = page.locator("[data-stepper]");
  await expect(stepper).toHaveClass(/is-switch/);
  await expect(stepper).not.toHaveClass(/is-pinned/);
  const tiles = stepper.locator(".stage-btn");
  await expect(tiles).toHaveCount(5);
  for (let i = 0; i < 5; i++) {
    const box = (await tiles.nth(i).boundingBox())!;
    expect(box.height, `button ${i + 1} is upright`).toBeGreaterThan(box.width);
    // the name and the ages sit in the middle of the button
    const text = (await tiles.nth(i).locator(".tile-text").boundingBox())!;
    expect(Math.abs(text.x + text.width / 2 - (box.x + box.width / 2))).toBeLessThan(2);
    expect(Math.abs(text.y + text.height / 2 - (box.y + box.height / 2))).toBeLessThan(2);
    await expect(tiles.nth(i).locator(".stage-name")).toBeVisible();
    await expect(tiles.nth(i).locator(".stage-ages")).toBeVisible();
  }
  await tiles.nth(3).click();
  await expect(tiles.nth(3)).toHaveAttribute("aria-current", "step");
  await expect(stepper.locator("#stage-4")).toBeVisible();
  await expect(stepper.locator("#stage-1")).toBeHidden();
  await page.mouse.wheel(0, 900);
  await page.waitForTimeout(300);
  await expect(tiles.nth(3)).toHaveAttribute("aria-current", "step");
  await expect(page.getByText("Scroll to move through each stage")).toHaveCount(0);
});

test("reduced motion: no reveal animation; the stepper's buttons work the same", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("html")).not.toHaveClass(/reveal-ready/);
  await expect(page.locator("[data-stepper]")).toHaveClass(/is-switch/);
  await expect(page.locator(".scroll-progress")).toHaveCount(0);
});

test("the copyright year follows the calendar", async ({ page }) => {
  await page.goto("/privacy-policy");
  await expect(page.locator("[data-year]")).toHaveText(String(new Date().getFullYear()));
});

test("an unknown address shows the not-found page with a 404 status", async ({ page }) => {
  const res = await page.goto("/nowhere");
  expect(res?.status()).toBe(404);
  await expect(page.locator("h1")).toHaveText("Page not found");
  await expect(page.locator(".site-header")).toBeVisible();
});
