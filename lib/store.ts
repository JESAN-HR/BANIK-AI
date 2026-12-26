import { execute, validate } from "./engine"
import { schema, type Command, type State, type Product, type Rule } from "./model"
import { dateKey } from "./commerce"
export const storeKey = "banikai:sandbox:1"
export function seed(now = Date.now()): State {
  const start = now - 15 * 86400000
  const item = (
    sku: string,
    name: string,
    size: string,
    color: string,
    category: string,
    image: Product["image"],
    price: number,
    hand: number,
  ): Product => ({
    sku,
    name,
    size,
    color,
    category,
    image,
    price,
    hand,
    held: 0,
    cost: Math.round(price * 0.55),
    low: 3,
    archive: false,
    version: 1,
  })
  const rule = (id: string, zone: Rule["zone"], fee: number, custom = false): Rule => ({
    id,
    v: 1,
    scope: custom ? "Category" : "Default",
    key: custom ? "Made to order" : "All",
    zone,
    minimum: 0,
    fee,
    cod: !custom,
    deposit: custom ? 120 : 0,
    percent: false,
    maxDiscount: custom ? 0 : 5,
    days: custom ? 3 : 7,
    terms: custom
      ? "Seller reviews workmanship issues within 3 days."
      : "Request a review within 7 days of delivery. Seller inspects before restock.",
    at: start,
  })
  let s: State = {
    schema: 1,
    merchant_id: "M-BANIK",
    seq: 0,
    settings: {
      currency: "BDT",
      country: "Bangladesh",
      shop: "Nakshi Studio",
      methods: ["COD", "bKash", "Nagad", "Bank"],
      retention: 30,
    },
    role: "Owner",
    bn: false,
    paused: false,
    ai: true,
    products: [
      item("B07-M", "Blue linen dress", "M", "Blue", "Clothing", "dress", 1250, 8),
      item("B07-L", "Blue linen dress", "L", "Blue", "Clothing", "dress", 1250, 4),
      item("K16-L", "Custom kurta", "L", "Olive", "Made to order", "kurta", 1600, 6),
      item("J20-S", "Jute tote", "S", "Natural", "Craft", "bag", 650, 10),
      item("N04-F", "Nakshi scarf", "Free", "Rose", "Craft", "wrap", 950, 7),
    ],
    rules: [
      rule("DHA", "Dhaka", 80),
      rule("OUT", "Outside Dhaka", 120),
      rule("MTO", "Outside Dhaka", 120, true),
    ],
    threads: [],
    orders: [],
    payments: [],
    customers: [],
    audit: [],
    claims: [],
    tickets: [],
    session: "",
    featured: "",
    reseller: { code: "RINA10", skus: ["J20-S", "B07-M"], rate: 10 },
    campaigns: [],
    articles: [
      ["FAQ", "Bangla, English and Banglish messages are welcome."],
      ["Delivery", "Mirpur is in Dhaka. Check zone rates at quote time."],
      ["Payments", "bKash and Nagad references require manual verification."],
      ["Returns", "Use the terms saved at order confirmation."],
      ["Service", "Escalate custom sizing questions to the owner."],
      ["Campaign", "Only advertise approved offers."],
    ].map(([tag, body], i) => ({ id: "KB-" + (i + 1), tag, body, v: 1, at: start })),
  }
  let at = start
  function apply(c: Command) {
    const r = execute(s, c, at++)
    if (!r.ok) throw Error(c.type + " " + r.event.outcome)
    s = r.state
  }
  const buyers = ["Nila A.", "তৃষা রহমান", "Mahi S.", "Saba J.", "Ayesha K.", "Maya D."]
  for (let i = 0; i < 9; i++) {
    at = now - [12, 6, 5, 4, 3, 2, 1, 0, 0][i] * 86400000 - 60000
    const id = "CHAT-" + i,
      sku = i % 2 ? "N04-F" : "J20-S",
      qty = i === 2 || i === 3 ? 2 : 1
    apply({
      type: "Message",
      id,
      customer: buyers[i % 6],
      body: sku + " " + qty + " ta lagbe Mirpur bKash",
      channel: i % 2 ? "WhatsApp" : "Facebook",
    })
    apply({
      type: "Edit",
      id,
      rev: 0,
      draft: {
        sku,
        qty,
        area: "Mirpur",
        zone: "Dhaka",
        method: "bKash",
        referral: i === 2 ? "RINA10" : "",
        discount: 0,
      },
    })
    apply({ type: "Approve", id, rev: 1 })
    const o = s.orders[0]
    if (i !== 6) {
      apply({
        type: "Claim payment",
        id: o.id,
        amount: i === 7 ? 300 : o.quote.total,
        currency: "BDT",
        date: dateKey(at - 1),
        reference: "SAMPLE-" + i,
        method: "bKash",
        rev: 0,
      })
      if (i !== 8) apply({ type: "Verify", id: s.payments[0].id, rev: 0 })
    }
    for (const type of (["Pack", "Ready", "Dispatch", "Deliver"] as const).slice(
      0,
      [4, 4, 4, 4, 4, 3, 2, 1, 0][i],
    ))
      apply({ type, id: o.id, rev: s.orders[0].rev, courier: "Dhaka Express" })
  }
  apply({
    type: "Message",
    id: "IN-1",
    body: "আপু নীল লিনেন ড্রেস ১টা চাই",
    customer: "তৃষা রহমান",
    channel: "Facebook",
  })
  apply({
    type: "Message",
    id: "IN-2",
    body: "I want K16-L 1 pc Sylhet delivery, Nagad",
    customer: "Riya N.",
    channel: "WhatsApp",
  })
  apply({ type: "Process", id: "IN-2", rev: 0 })
  apply({
    type: "Message",
    id: "IN-3",
    body: "Apu B07 M 2 ta lagbe. Mirpur delivery, bKash.",
    customer: "Mahi S.",
    channel: "Live comment",
  })
  return validate(schema.parse(s))
}
export function loadStore(storage: Pick<Storage, "getItem" | "setItem">) {
  const raw = storage.getItem(storeKey)
  if (raw) {
    try {
      const data = validate(schema.parse(JSON.parse(raw)))
      if (
        !data.audit.length ||
        !data.orders.length ||
        !data.products.some((p) => p.sku === "B07-M") ||
        !data.products.some((p) => p.sku === "K16-L") ||
        data.seq !== data.audit.length
      )
        throw Error("Incomplete sandbox")
      return { state: data, warning: "" }
    } catch {
      const state = seed()
      storage.setItem(storeKey, JSON.stringify(state))
      return { state, warning: "Invalid sandbox reset to synthetic records." }
    }
  }
  const state = seed()
  storage.setItem(storeKey, JSON.stringify(state))
  return { state, warning: "" }
}
