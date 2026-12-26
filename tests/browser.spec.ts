import { test, expect, type Page } from "@playwright/test"
import { routes } from "../lib/routes"
import { readFileSync, mkdirSync } from "node:fs"
import type { State } from "../lib/model"
const state = (page: Page) =>
  page.evaluate(() => JSON.parse(sessionStorage.getItem("banikai:sandbox:1")!) as State)
const click = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).first().click({ timeout: 6000 })
const go = async (page: Page, path: string) => {
  const response = await page.goto(path)
  expect(response?.status(), path).toBe(200)
  await expect(page.locator("main").first()).toBeVisible()
  await expect(page.getByText("Opening synthetic workspace…")).toHaveCount(0)
  await page.evaluate(() => document.fonts.ready)
}
for (const width of [1400, 390]) {
  test("direct routes, refresh and overflow at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    const errors: string[] = []
    page.on("pageerror", (e) => errors.push(e.message))
    mkdirSync(".local", { recursive: true })
    for (const route of routes) {
      await go(page, "/" + route)
      await expect(page.locator("main").first()).not.toBeEmpty()
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect.soft(extra, "Overflow at " + route).toBeLessThanOrEqual(1)
      if (["", "app", "app/inbox", "demo-user", "judge", "pitchdeck"].includes(route))
        await page.screenshot({
          path: ".local/" + (route.replace("/", "-") || "landing") + width + ".png",
          fullPage: true,
        })
      if (route === "prompt")
        await expect
          .poll(() => page.locator("pre").innerText(), { timeout: 15000 })
          .toBe(readFileSync("public/master-prompt.txt", "utf8"))
      if (route === "demo-user") {
        await page.reload()
        await expect(page.getByRole("button", { name: "Process message" })).toBeVisible()
      }
    }
    expect(errors).toEqual([])
    const res = await page.goto("/not-a-page")
    expect(res?.status()).toBe(404)
  })
  test("golden, refresh, isolated tab and reset at " + width, async ({ page, context }) => {
    await page.setViewportSize({ width, height: 900 })
    await go(page, "/demo-user")
    await click(page, "Process message")
    await expect(page.getByText("৳2,580", { exact: true }).first()).toBeVisible()
    await page.reload()
    await click(page, "Approve draft")
    const held = await state(page)
    expect(held.products[0].held).toBe(2)
    expect(held.products[0].hand).toBe(8)
    await click(page, "Record synthetic payment")
    await click(page, "Approve match")
    await click(page, "Pack & dispatch")
    await click(page, "Mark delivered")
    const done = await state(page)
    expect(done.orders[0].stage).toBe("Delivered")
    expect(done.products[0].held).toBe(0)
    expect(done.products[0].hand).toBe(6)
    expect(done.payments[0].status).toBe("Approved")
    const fresh = await context.newPage()
    await go(fresh, "/app")
    expect((await state(fresh)).products[0].hand).toBe(8)
    await fresh.close()
    page.once("dialog", (d) => d.accept())
    await click(page, "Reset demo")
    expect((await state(page)).products[0].hand).toBe(8)
    await click(page, "বাংলা")
    await expect(page.getByRole("button", { name: "বার্তা বিশ্লেষণ করুন" })).toBeVisible()
  })
}
test("deposit challenge blocks COD and early dispatch", async ({ page }) => {
  await go(page, "/demo-user")
  for (const action of [
    "Deposit challenge",
    "Process message",
    "Choose bKash",
    "Approve draft",
    "Test dispatch before deposit",
  ])
    await click(page, action)
  expect((await state(page)).audit[0].outcome).toContain("Verified deposit")
  for (const action of [
    "Record synthetic deposit",
    "Approve match",
    "Pack & dispatch",
    "Mark delivered",
  ])
    await click(page, action)
  const s = await state(page)
  expect(s.orders[0].quote.total).toBe(1720)
  expect(s.payments[0].amount).toBe(120)
  expect(s.orders[0].stage).toBe("Delivered")
  await expect(page.getByText("৳1,600", { exact: true }).last()).toBeVisible()
})
test("admin approval, seller effect, pause and manual work", async ({ page }) => {
  await go(page, "/demo-admin")
  await click(page, "Approve draft")
  await click(page, "Pause proposals")
  await go(page, "/app/inbox")
  expect((await state(page)).products.find((p) => p.sku === "K16-L")?.held).toBe(1)
  await click(page, "Process message")
  expect((await state(page)).audit[0].outcome).toContain("paused")
  await page.locator('select[name="sku"]').selectOption("B07-M")
  await page.locator('input[name="qty"]').fill("1")
  await page.locator('input[name="area"]').fill("Mirpur")
  await page.locator('select[name="zone"]').selectOption("Dhaka")
  await page.locator('select[name="method"]').selectOption("bKash")
  await click(page, "Validate draft")
  await click(page, "Approve draft")
  expect((await state(page)).products[0].held).toBe(1)
  await go(page, "/app/orders")
  await click(page, "Cancel order")
  expect((await state(page)).products[0].held).toBe(0)
})
