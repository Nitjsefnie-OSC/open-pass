import { randomBytes } from "node:crypto";
import { defineConfig } from "@playwright/test";

// The built site in real browsers: npm run build, then npm run test:e2e.

const site = "http://localhost:3100"; // not 3000, where npm run dev may be running
const SCREENS = { wide: { width: 1440, height: 900 }, phone: { width: 360, height: 740 } };

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: "list",
  use: { baseURL: site },
  projects: (["chromium", "firefox", "webkit"] as const).flatMap((browserName) =>
    Object.entries(SCREENS).map(([screen, viewport]) => ({ name: `${browserName}, ${screen}`, use: { browserName, viewport } })),
  ),
  webServer: {
    command: "npm start -- -p 3100",
    url: site,
    // without a token nobody real is looked up, and a page about a stamp needs some key to sign with
    env: { GITHUB_TOKEN: "", UPSTREAM_SIGNING_SEED: randomBytes(32).toString("base64url") },
  },
});
