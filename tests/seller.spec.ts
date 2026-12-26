import { test, expect, type Page } from "@playwright/test"
import type { State } from "../lib/model"
import { ledger } from "../lib/commerce"
const state = (page: Page) =>
  page.evaluate(() => JSON.parse(sessionStorage.getItem("banikai:sandbox:1")!) as State)
const click = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).first().click({ timeout: 7000 })
const go = async (page: Page, path: string) => {
  await page.goto(path)
  await expect(page.locator(".workspace")).toBeVisible()
}
const fill = (page: Page, name: string, value: string) =>
  page
    .locator('[name="' + name + '"]')
    .first()
    .fill(value, { timeout: 5000 })
const choose = (page: Page, name: string, value: string) =>
  page
    .locator('select[name="' + name + '"]')
    .first()
    .selectOption(value, { timeout: 5000 })
test("variant creation, search, edit and archive", async ({ page }) => {
  await go(page, "/app/inventory")
  await click(page, "New variant")
  for (const [name, value] of Object.entries({
    sku: "S-42",
    name: "Sample scarf",
    category: "Craft",
    color: "Gold",
    size: "M",
    cost: "300",
    price: "450",
    hand: "9",
  }))
    await fill(page, name, value)
  await click(page, "Approve & save variant")
  expect((await state(page)).products.at(-1)?.sku).toBe("S-42")
  await page.getByRole("searchbox").fill("S-42")
  await fill(page, "price", "500")
  await choose(page, "archive", "Yes")
  await click(page, "Approve & save variant")
  expect((await state(page)).products.at(-1)).toMatchObject({ price: 500, archive: true, version: 2 })
})
test("policy preview, stale decision and manual reprice", async ({ page }) => {
  await go(page, "/demo-user")
  await click(page, "Process message")
  await go(page, "/app/policies#DHA")
  await fill(page, "fee", "110")
  await click(page, "Preview quote")
  await click(page, "Approve DHA v2")
  await go(page, "/demo-user")
  await click(page, "Approve draft")
  expect((await state(page)).audit[0].outcome).toContain("Stale")
  await page.getByRole("link", { name: "Edit in inbox" }).click()
  await page.getByText("Edit & reprice", { exact: true }).click()
  await click(page, "Validate draft")
  await click(page, "Approve draft")
  expect((await state(page)).orders[0].quote.total).toBe(2610)
})
test("manual Bangla inbox, partial payment, duplicate and refund", async ({ page }) => {
  await go(page, "/app/inbox")
  await click(page, "New message")
  await fill(page, "customer", "Mila Test")
  await fill(page, "body", "নীল লিনেন ড্রেস এম সাইজ ২টা চাই মিরপুর বিকাশ")
  await click(page, "Add to inbox")
  await click(page, "Process message")
  await click(page, "Approve draft")
  const order = (await state(page)).orders[0]
  expect(order.quote.total).toBe(2580)
  await go(page, "/app/payments#" + order.id)
  await fill(page, "amount", "300")
  await fill(page, "reference", "TST-1")
  await click(page, "Submit for review")
  await click(page, "Approve match")
  let s = await state(page)
  expect(ledger(s, s.orders[0]).due).toBe(2280)
  await fill(page, "reference", "TST-1")
  await click(page, "Submit for review")
  expect((await state(page)).audit[0].outcome).toContain("Duplicate")
  await choose(page, "type", "Refund")
  await fill(page, "amount", "50")
  await fill(page, "reference", "REF-1")
  await click(page, "Submit for review")
  await click(page, "Approve refund")
  s = await state(page)
  expect(ledger(s, s.orders[0]).net).toBe(250)
})
test("live comment to approved order through inbox", async ({ page }) => {
  await go(page, "/app/live")
  await click(page, "Launch session")
  await fill(page, "customer", "Buyer One")
  await click(page, "Add comment")
  await click(page, "Prepare draft")
  await page.getByRole("link", { name: "Complete draft" }).click()
  await fill(page, "area", "Mirpur")
  await choose(page, "zone", "Dhaka")
  await choose(page, "method", "bKash")
  await click(page, "Validate draft")
  await click(page, "Approve draft")
  expect((await state(page)).claims[0].status).toBe("Ordered")
  await go(page, "/app/live")
  await click(page, "Close session")
  expect((await state(page)).session).toBe("")
})
test("marketing templates, privacy and linked service cases", async ({ page }) => {
  await go(page, "/app/marketing")
  await click(page, "Generate draft")
  await choose(page, "stage", "Published in demo")
  await click(page, "Approve & save")
  expect((await state(page)).campaigns[0].stage).toBe("Published in demo")
  await go(page, "/app/customers")
  await fill(page, "notes", "Fictional note")
  await page.locator("input[name=consent]").check()
  await click(page, "Save profile")
  expect((await state(page)).customers[0].consent).toBeTruthy()
  await click(page, "Request deletion")
  page.once("dialog", (d) => d.accept())
  await click(page, "Approve anonymization")
  expect((await state(page)).customers[0].notes).toBe("")
  await go(page, "/app/support")
  await fill(page, "body", "Sample complaint")
  await click(page, "Open case")
  for (const label of ["Review", "Resolve", "Close"]) await click(page, label)
  expect((await state(page)).tickets[0].status).toBe("Closed")
})
test("safety demos use real rejected commands", async ({ page }) => {
  await go(page, "/demo-user")
  await click(page, "Process message")
  await click(page, "Approve draft")
  await click(page, "Safety tests")
  for (const [action, reason] of [
    ["Ambiguous size or address", "SKU"],
    ["Oversell 999 units", "Insufficient"],
    ["Malicious instruction", "Quarantined"],
    ["Replay event", "Duplicate"],
    ["Duplicate confirmation", "Duplicate"],
    ["Claim mismatched amount", "exceeds"],
    ["Try approving excess amount", "exceeds"],
  ]) {
    await click(page, action)
    expect((await state(page)).audit[0].outcome, action).toContain(reason)
  }
  const s = await state(page)
  expect(s.products[0].held).toBe(2)
  expect(ledger(s, s.orders[0]).net).toBe(0)
})
test("mobile menu, localized forms, back and forward and audit search", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await go(page, "/app")
  await click(page, "বাংলা")
  await click(page, "Open navigation")
  await page.locator("aside").getByRole("link", { name: "ইনবক্স" }).click()
  await expect(page.getByText("নতুন বার্তা", { exact: true })).toBeVisible()
  await page.goBack()
  await expect(page.getByText("দোকানের সারসংক্ষেপ", { exact: true })).toBeVisible()
  await page.goForward()
  await expect(page.getByText("নতুন বার্তা", { exact: true })).toBeVisible()
  await go(page, "/audit")
  await page.getByRole("searchbox").fill("IN-2")
  await expect(page.locator("summary").first()).toContainText("IN-2")
})
