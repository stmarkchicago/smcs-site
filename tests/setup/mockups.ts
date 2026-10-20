/**
 * Builds the effective mockup folder once before the browser tests: the package's mockups folder
 * (assets and images included) with the addendum's pages and image laid over it, since the
 * addendum pages use the package's assets and images.
 */
import { cpSync, readdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "../..");
const PKG = resolve(ROOT, "Documentation/261005-SMCS-V6-Design-Package/SMCS-V6-Design-Package/mockups");
const ADD = resolve(ROOT, "Documentation/261009-SMCS-V6-Package-Addendum-1/SMCS-V6-Package-Addendum-1");
export const MOCKUPS = resolve(ROOT, "tools/out/mockups");

export default function globalSetup() {
  // A fresh CMS for the test server (the same directories playwright.config.ts gives it).
  const cms = resolve(ROOT, "tools/out/cms-test");
  rmSync(cms, { recursive: true, force: true });
  execFileSync(process.platform === "win32" ? "npx.cmd" : "npx", ["tsx", "tools/seed-cms.ts"], {
    cwd: ROOT,
    stdio: "inherit",
    env: { ...process.env, CMS_DATA_DIR: cms, CMS_MEDIA_DIR: resolve(cms, "media") },
    shell: process.platform === "win32",
  });
  rmSync(MOCKUPS, { recursive: true, force: true });
  cpSync(PKG, MOCKUPS, { recursive: true });
  for (const f of readdirSync(join(ADD, "mockups"))) if (f.endsWith(".html")) cpSync(join(ADD, "mockups", f), join(MOCKUPS, f));
  cpSync(join(ADD, "images"), join(MOCKUPS, "images"), { recursive: true });
}
