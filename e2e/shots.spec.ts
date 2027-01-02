import { test } from "@playwright/test";

const PAGES: [string, string][] = [["home", "/"], ["passport", "/@demo"], ["readme-badges", "/readme-badges"]];

for (const [name, viewport] of [["wide", { width: 1440, height: 900 }], ["phone", { width: 390, height: 844 }]] as const) for (const [what, path] of PAGES) for (const look of ["dark", "light"] as const) {
  test(`${what} ${name} ${look}`, async ({ browser, baseURL }) => {
    const page = await browser.newPage({ viewport, baseURL, colorScheme: look === "dark" ? "light" : "dark", reducedMotion: "reduce" });
    await page.goto(path);
    if (look === "dark") {
      if (name === "phone") await page.getByRole("button", { name: "Open navigation menu" }).click();
      await page.getByRole("button", { name: "Dark mode" }).click();
      await page.waitForTimeout(500);
      if (name === "phone") {
        await page.screenshot({ path: `shots/menu-${what}-${name}-${look}.png` });
        await page.getByRole("button", { name: "Close navigation menu" }).click();
      }
    }
    await page.evaluate(async () => {
      for (const i of document.images) i.loading = "eager";
      for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
      scrollTo(0, 0);
    });
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `shots/${what}-${name}-${look}.png`, fullPage: true });
    if (what !== "passport") return;
    await page.getByRole("button", { name: "Share", exact: false }).first().click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `shots/share-${name}-${look}.png` });
  });
}
