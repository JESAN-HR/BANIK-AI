import { test, expect, type Page } from "@playwright/test"
import type { State } from "../lib/model"
const state = (page: Page) =>
  page.evaluate(() => JSON.parse(sessionStorage.getItem("banikai:sandbox:1")!) as State)
const click = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).first().click({ timeout: 7000 })
const visit = async (page: Page, path: string) => {
  await page.goto(path)
  await expect(page.locator(".workspace")).toBeVisible()
}
test("mobile question, admin answer and follow-up order in Bangla mode", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 820 })
  await visit(page, "/app/inbox")
  const initial = await state(page)
  await click(page, "বাংলা")
  await click(page, "নতুন বার্তা")
  await page.locator('input[name="customer"]').fill("Demo buyer")
  await click(page, "দামের প্রশ্ন দেখুন")
  await click(page, "ইনবক্সে যোগ করুন")
  await click(page, "বিশ্লেষণ করুন")
  const pending = (await state(page)).threads[0]
  expect(pending.status).toBe("Reply")
  expect(pending.reply).toContain("1,250")
  await expect(page.getByRole("button", { name: "উত্তর অনুমোদন" })).toBeVisible()
  await expect(page.getByRole("button", { name: "অনুমোদন করুন", exact: true })).toHaveCount(0)
  await visit(page, "/admin")
  await expect(page.getByText(pending.reply, { exact: true })).toBeVisible()
  await click(page, "উত্তর অনুমোদন")
  const answered = await state(page)
  expect(answered.orders.length).toBe(initial.orders.length)
  expect(answered.threads[0].status).toBe("Answered")
  expect(answered.audit[0].approval).toBeTruthy()
  await visit(page, "/app/inbox#" + pending.id)
  await page.getByText("ক্রেতার উত্তর যোগ করুন", { exact: true }).click()
  await page.locator('textarea[name="body"]:visible').fill("২টা লাগবে মিরপুর বিকাশ")
  await click(page, "উত্তর যোগ করুন")
  await click(page, "বিশ্লেষণ করুন")
  await click(page, "অনুমোদন করুন")
  const final = await state(page)
  expect(final.orders.length).toBe(initial.orders.length + 1)
  expect(final.orders[0].quote.total).toBe(2580)
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(1)
})
test("seller can review old conversations and clear one while retaining order history", async ({
  page,
}) => {
  await visit(page, "/app/settings")
  const initial = await state(page)
  await page.locator('[name="retention"]').fill("7")
  await click(page, "Approve settings")
  await visit(page, "/app/knowledge")
  await expect(page.getByRole("button", { name: "Clear memory" })).toHaveCount(1)
  page.once("dialog", (d) => d.dismiss())
  await click(page, "Clear memory")
  expect((await state(page)).threads).toEqual(initial.threads)
  page.once("dialog", (d) => d.accept())
  await click(page, "Clear memory")
  await page.reload()
  await expect(page.getByText("No conversations due for review")).toBeVisible()
  const after = await state(page)
  expect(after.orders).toEqual(initial.orders)
  expect(after.threads.find((t) => t.id === "CHAT-0")?.messages[0].body).toBe("Removed")
  expect(after.audit[0].action).toBe("Clear memory")
})
