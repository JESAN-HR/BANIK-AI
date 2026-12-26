import { test, expect, type Page } from "@playwright/test"
import { readFileSync } from "node:fs"
import type { State } from "../lib/model"
const data = (page: Page) =>
  page.evaluate(() => JSON.parse(sessionStorage.getItem("banikai:sandbox:1")!) as State)
const go = async (page: Page, path: string) => {
  await page.goto(path)
  await expect(page.locator(".workspace")).toBeVisible()
}
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).first().click({ timeout: 6000 })
test("judge links, slide navigation, print layout and verbatim download", async ({ page }) => {
  await go(page, "/judge")
  await page.getByRole("link", { name: "Deposit challenge" }).first().click()
  await expect(page.getByRole("heading", { name: "Made-to-order kurta" })).toBeVisible()
  for (const [path, count] of [
    ["/pitchdeck", 8],
    ["/presentation", 6],
  ] as const) {
    await go(page, path)
    await expect(page.locator(".deck:visible")).toHaveCount(1)
    await page.keyboard.press("ArrowRight")
    await expect(page.locator(".deck:visible")).toHaveAttribute("aria-label", "Slide 2")
    for (let i = 2; i < count; i++) await button(page, "Next")
    await button(page, "Restart")
    await page.emulateMedia({ media: "print" })
    await expect(page.locator(".deck:visible")).toHaveCount(count)
    await page.emulateMedia({ media: "screen" })
  }
  await go(page, "/prompt")
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Download .txt" }).click(),
  ])
  expect(readFileSync(await download.path(), "utf8")).toEqual(
    readFileSync("public/master-prompt.txt", "utf8"),
  )
})
test("insights link to evidence, date ranges and synthetic profile export", async ({ page }) => {
  await go(page, "/app/analytics")
  await page.getByLabel("Date range").selectOption("30")
  await page.locator(".bars").first().click()
  await expect(page.locator(".bars").first()).toHaveAttribute("aria-pressed", "true")
  await button(page, "Run query")
  await expect(page.getByRole("heading", { name: /Low stock ·/ })).toBeVisible()
  expect((await data(page)).audit[0].runs.at(-1)?.agent).toBe("Insights")
  await go(page, "/app/customers")
  page.once("dialog", (d) => d.accept())
  const [download] = await Promise.all([page.waitForEvent("download"), button(page, "Approve export")])
  const saved = JSON.parse(readFileSync(await download.path(), "utf8"))
  expect(saved.profile.id).toBe((await data(page)).customers[0].id)
  expect((await data(page)).audit[0].action).toBe("Export")
  await go(page, "/app/resellers")
  await button(page, "Record demo payout")
  expect((await data(page)).orders.find((o) => o.items.referral)?.commissionPaid).toBe(true)
  await page.getByLabel("Preview role").first().selectOption("Reseller")
  await expect(page.getByRole("heading", { name: "Reseller preview" })).toBeVisible()
  await expect(page.locator("main")).not.toContainText("K16-L")
})
test("knowledge edits, session recovery and settings", async ({ page }) => {
  await go(page, "/app/knowledge")
  await page.getByText("Add an entry", { exact: true }).click()
  await page.locator("input[name=tag]").first().fill("Fabric")
  await page.locator("textarea[name=body]").first().fill("Prototype sample")
  await button(page, "Save source")
  await page.getByRole("searchbox").fill("Prototype")
  await page.locator("summary").filter({ hasText: "Fabric" }).click()
  await page.locator("textarea[name=body]").last().fill("Prototype checked")
  await button(page, "Save version")
  expect((await data(page)).articles.at(-1)?.v).toBe(2)
  await go(page, "/app/settings")
  await page.locator("input[name=currency]").fill("USD")
  await button(page, "Approve settings")
  expect((await data(page)).settings.currency).toBe("USD")
  await page.evaluate(() => sessionStorage.setItem("banikai:sandbox:1", "{"))
  await page.reload()
  await expect(page.getByRole("alert").filter({ hasText: "Invalid sandbox" })).toContainText("reset")
  expect((await data(page)).settings.currency).toBe("BDT")
})
