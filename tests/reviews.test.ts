import { test } from "node:test"
import assert from "node:assert/strict"
import { seed } from "../lib/store"
import { execute } from "../lib/engine"
import { dateKey, ledger } from "../lib/commerce"
import type { Command } from "../lib/model"
const now = Date.UTC(2026, 11, 19, 8)
const base = seed(now)
function sandbox() {
  let s = structuredClone(base)
  function send(c: Command, ok = true) {
    const r = execute(s, c, now)
    assert.equal(r.ok, ok, r.event.outcome)
    s = r.state
  }
  return {
    send,
    get s() {
      return s
    },
  }
}
test("closing an order expires pending claims and rejects later approvals", () => {
  const x = sandbox(),
    o = x.s.orders[0],
    p = x.s.payments[0]
  x.send({ type: "Cancel", id: o.id, rev: o.rev })
  assert.equal(x.s.payments[0].status, "Expired")
  x.send({ type: "Verify", id: p.id, rev: p.rev }, false)
  assert.equal(ledger(x.s, x.s.orders[0]).net, 0)
})
test("campaign publication checks active catalog, offer and unsupported claims", () => {
  const x = sandbox()
  x.send({
    type: "Generate",
    id: "B07-M",
    offer: 5,
    format: "Caption",
    tone: "Warm",
    audience: "Customers",
    lang: "Bilingual",
  })
  const c = x.s.campaigns[0]
  for (const body of ["Buy now 90% off", "BDT 100", "Lifetime warranty"]) {
    x.send({ type: "Campaign", id: c.id, stage: "Published in demo", body }, false)
  }
  x.send({ type: "Product", id: c.sku, value: { ...x.s.products[0], price: 1300, version: 2 } })
  x.send({ type: "Campaign", id: c.id, stage: "Published in demo", body: c.body }, false)
  assert.equal(x.s.campaigns[0].stage, "Draft")
})
test("wrong currency and incorrect payment method cannot settle an order", () => {
  const x = sandbox(),
    o = x.s.orders[0]
  for (const [currency, method] of [
    ["USD", "bKash"],
    ["BDT", "Bank"],
  ] as const) {
    x.send({
      type: "Claim payment",
      id: o.id,
      method,
      rev: o.rev,
      currency,
      amount: o.quote.total,
      date: dateKey(now),
      reference: "TEST-" + currency,
    })
    x.send({ type: "Verify", id: x.s.payments[0].id, rev: 0 }, false)
    assert.equal(ledger(x.s, o).received, 0)
  }
})
test("failed delivery requires explicit return approval for restock", () => {
  const x = sandbox(),
    o = x.s.orders.find((o) => o.stage === "Shipped")!
  const before = x.s.products.find((p) => p.sku === o.items.sku)!.hand
  x.send({ type: "Fail", id: o.id, rev: o.rev })
  x.send({ type: "Request return", id: o.id, rev: o.rev + 1 })
  assert.equal(x.s.products.find((p) => p.sku === o.items.sku)!.hand, before)
  x.send({ type: "Restock", id: o.id, rev: o.rev + 2 })
  assert.equal(x.s.products.find((p) => p.sku === o.items.sku)!.hand, before + o.items.qty)
})
