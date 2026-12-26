import { chromium } from "@playwright/test"
const browser = await chromium.launch({ channel: "chrome" })
try {
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } })
  page.on("pageerror", (e) => console.log("page error", e.message))
  for (const route of ["/", "/demo-user"]) {
    const r = await page.goto((process.env.BASE_URL || "https://banikai.vercel.app") + route, {
      waitUntil: "networkidle",
    })
    console.log(r.status(), page.url(), (await page.locator("body").innerText()).slice(0, 300))
    await page.screenshot({
      path: ".local/" + (route === "/" ? "home" : "demo") + ".png",
      fullPage: true,
    })
  }
} finally {
  await browser.close()
}
