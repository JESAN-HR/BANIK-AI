import { test } from "node:test"
import assert from "node:assert/strict"
import { execute } from "../lib/engine"
import { seed } from "../lib/store"
import { schema, type Command } from "../lib/model"
import { stats } from "../lib/commerce"
const now = Date.UTC(2026, 11, 19, 8)
const base = seed(now)
const id = "QUESTION"
function ask(body: string) {
  let s = structuredClone(base)
  function run(c: Command, ok = true, at = now) {
    const r = execute(s, c, at)
    assert.equal(r.ok, ok, r.event.outcome)
    s = schema.parse(JSON.parse(JSON.stringify(r.state)))
  }
  run({ type: "Message", id, body, customer: "Sample buyer", channel: "WhatsApp" })
  run({ type: "Process", id, rev: 0 })
  return {
    run,
    get s() {
      return s
    },
    get thread() {
      return s.threads[0]
    },
  }
}
test("customer questions use actual stock and price without opening an order", () => {
  for (const [question, match] of [
    ["B07-M er dam koto? stock ache?", /ache/],
    ["নীল লিনেন ড্রেস এম সাইজের দাম কত? স্টক আছে?", /মজুত/],
    ["What is the price of B07-M? Is it available?", /available/],
  ] as const) {
    const a = ask(question)
    assert.equal(a.thread.status, "Reply")
    assert.match(a.thread.reply, /1,250/)
    assert.match(a.thread.reply, match)
    assert.equal(stats(a.s).approvals, stats(base).approvals + 1)
    a.run({ type: "Approve", id, rev: 1 }, false)
    a.run({ type: "Approve reply", id, rev: 1 })
    assert.equal(a.thread.status, "Answered")
    assert.equal(a.thread.messages.at(-1)?.from, "Seller")
    assert.equal(a.s.orders.length, base.orders.length)
    assert.deepEqual(a.s.products, base.products)
    a.run({ type: "Approve reply", id, rev: 2 }, false)
  }
})
test("changes to the catalog invalidate a pending answer", () => {
  const a = ask("Is B07-M available?")
  const p = a.s.products[0]
  a.run({ type: "Product", id: p.sku, value: { ...p, hand: 0, version: p.version + 1 } })
  a.run({ type: "Approve reply", id, rev: 1 }, false)
  a.run({ type: "Process", id, rev: 1 })
  assert.match(a.thread.reply, /out of stock/i)
})
test("delivery and deposit questions use a scoped policy and never promise COD", () => {
  const a = ask("K16-L 1 pc Sylhet delivery fee? COD available?")
  assert.match(a.thread.reply, /120/)
  assert.match(a.thread.reply, /COD is unavailable/)
  assert.match(a.thread.reply, /deposit/i)
  assert.ok(a.s.audit[0].evidence.includes("MTO v1"))
  assert.equal(a.thread.quote, undefined)
  const r = a.s.rules.find((x) => x.id === "MTO")!
  a.run({ type: "Policy", id: r.id, value: { ...r, v: r.v + 1, fee: 200 } })
  a.run({ type: "Approve reply", id, rev: 1 }, false)
})
test("ambiguous options and payment claims never become purchase proposals", () => {
  const a = ask("Blue linen dress price?")
  assert.equal(a.thread.status, "Clarification")
  assert.ok(a.thread.missing.includes("SKU / variant"))
  const b = ask("I already paid with bKash for my order B07-M 1 pc Mirpur")
  assert.equal(b.thread.quote, undefined)
  assert.equal(b.s.payments.length, base.payments.length)
})
test("a confirmed local answer can be followed by a buyer order", () => {
  const a = ask("B07-M price?")
  a.run({ type: "Approve reply", id, rev: 1 })
  a.run({ type: "Buyer reply", id, rev: 2, body: "2 ta lagbe Mirpur bKash" })
  a.run({ type: "Process", id, rev: 3 })
  assert.equal(a.thread.quote?.total, 2580)
  a.run({ type: "Approve", id, rev: 4 })
  assert.equal(a.s.products[0].held, 2)
})
test("memory cleanup protects current and unresolved conversations", () => {
  const a = ask("B07-M price?")
  a.run({ type: "Clear memory", id, rev: 1 }, false, now + 32 * 86400000)
  a.run({ type: "Approve reply", id, rev: 1 })
  a.run({ type: "Clear memory", id, rev: 2 }, false)
  a.run({ type: "Clear memory", id, rev: 2 }, true, now + 32 * 86400000)
  assert.equal(a.thread.messages[0].body, "Removed")
  assert.equal(a.thread.reply, "")
  assert.ok(a.s.audit[0].approval)
  a.run({ type: "Clear memory", id, rev: 3 }, false, now + 100 * 86400000)
})

test("a short buyer answer can clarify an earlier product question", () => {
  const a = ask("Blue linen dress price?")
  a.run({ type: "Buyer reply", id, rev: 1, body: "M" })
  a.run({ type: "Process", id, rev: 2 })
  assert.equal(a.thread.status, "Reply")
  assert.match(a.thread.reply, /B07-M/)
  assert.equal(a.thread.quote, undefined)
})
test("payment details and follow-ups stay separate from new purchase drafts", () => {
  for (const msg of ["Apu bkash korsi", "পেমেন্ট করেছি", "Payment done", "I already paid"]) {
    const a = ask(msg)
    assert.ok(a.thread.missing.includes("Payment review"))
    a.run({ type: "Approve reply", id, rev: 1 })
    a.run({ type: "Buyer reply", id, rev: 2, body: "Order B07-M 1 pc Mirpur bKash" })
    a.run({ type: "Process", id, rev: 3 })
    assert.equal(a.thread.quote, undefined)
    assert.ok(a.thread.missing.includes("Payment review"))
    assert.deepEqual(a.s.payments, base.payments)
  }
})
test("manual approval of a pending reply works while automation is paused, staff cannot erase", () => {
  const a = ask("B07-M price?")
  a.run({ type: "Pause", id: "store" })
  a.run({ type: "Process", id, rev: 1 }, false)
  a.run({ type: "Approve reply", id, rev: 1 })
  a.run({ type: "Role", id: "Staff" })
  a.run({ type: "Clear memory", id, rev: 2 }, false, now + 32 * 86400000)
  assert.equal(a.thread.messages.length, 2)
})
