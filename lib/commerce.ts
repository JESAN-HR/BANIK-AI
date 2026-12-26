import {
  fields,
  ensure,
  requireRow,
  modes,
  type Fields,
  type Order,
  type State,
  type Quote,
  type Thread,
  type Product,
  type Payment,
} from "./model"
export const available = (p: Product) => p.hand - p.held
export const active = (s: State) =>
  s.rules.filter((r) => !s.rules.some((x) => x.id === r.id && x.v > r.v))
export const dateKey = (at: number) => new Date(at + 21600000).toISOString().slice(0, 10)
export const remaining = (o: Order) => !["Cancelled", "Returned"].includes(o.stage)
export const reserved = (o: Order) => ["Confirmed", "Processing", "Ready"].includes(o.stage)
export function ledger(s: State, o: Order) {
  const rows = s.payments.filter((p) => p.order === o.id && p.status === "Approved")
  const sum = (refund: boolean) =>
    rows.filter((p) => p.refund === refund).reduce((a, p) => a + p.amount, 0)
  const received = sum(false),
    refunded = sum(true),
    net = received - refunded
  const due = remaining(o) ? o.quote.total - received : 0
  const pending = s.payments.some((p) => p.order === o.id && p.status === "Pending" && p.refund)
  return {
    received,
    refunded,
    net,
    due,
    status: pending
      ? "Refund pending"
      : refunded === received && received
        ? "Refunded"
        : refunded
          ? "Partial refund"
          : !received
            ? "Unpaid"
            : due
              ? "Partial"
              : "Paid",
    commission:
      o.items.referral && o.stage === "Delivered" && !due
        ? Math.floor((Math.max(0, o.quote.subtotal - o.items.discount - refunded) * o.rate) / 100)
        : 0,
  }
}
export function stats(s: State, days = 0, now = Date.now()) {
  const from = days ? dateKey(now - (days - 1) * 86400000) : ""
  const cohort = s.orders.filter(
    (o) => dateKey(o.at) >= from && o.quote.currency === s.settings.currency,
  )
  const orders = cohort.filter(remaining)
  const sums = cohort.map((o) => ledger(s, o))
  const gross = orders.reduce((a, o) => a + o.quote.total, 0)
  const refunds = sums.reduce((a, l) => a + l.refunded, 0)
  return {
    orders: orders.length,
    gross,
    net: gross - orders.reduce((a, o) => a + ledger(s, o).refunded, 0),
    cash: sums.reduce((a, l) => a + l.net, 0),
    outstanding: sums.reduce((a, l) => a + l.due, 0),
    refunds,
    low: s.products.filter((p) => !p.archive && available(p) <= p.low).length,
    approvals:
      s.payments.filter((p) => p.status === "Pending").length +
      s.threads.filter((t) => t.status === "Review" || t.status === "Reply").length +
      s.orders.filter((o) => o.returnRequest).length,
    fulfillment: orders.filter((o) => o.stage !== "Delivered").length,
  }
}
export function insights(s: State, days = 0, now = Date.now()) {
  const from = days ? dateKey(now - (days - 1) * 86400000) : ""
  const orders = s.orders.filter(
    (o) => dateKey(o.at) >= from && o.quote.currency === s.settings.currency,
  )
  const low = s.products.filter((p) => !p.archive && available(p) <= p.low)
  const unresolved = s.threads.filter(
    (x) =>
      ["New", "Review", "Reply", "Clarification"].includes(x.status) &&
      dateKey(x.messages.at(-1)!.at) >= from,
  )
  const balances = orders.filter((o) => ledger(s, o).due > 0)
  const referrals = orders.filter((o) => !!o.items.referral)
  const sources = [...orders.map((o) => o.id), ...unresolved.map((x) => x.id), ...low.map((p) => p.sku)]
  return { totals: stats(s, days, now), low, unresolved, balances, referrals, sources }
}
export function inventory(s: State, sku: string) {
  const product = requireRow(s.products, (p) => p.sku === sku && !p.archive)
  return { product, free: available(product) }
}
function locations(value: string) {
  return Array.from(
    new Set(
      normalize(value).match(
        /outside dhaka|outside|ঢাকার বাইরে|mirpur(?: \d+)?|মিরপুর(?: \d+)?|sylhet|সিলেট|chattogram|chittagong|চট্টগ্রাম|khulna|খুলনা|dhaka|ঢাকা|banani|ধানমন্ডি|dhanmondi|uttara|rajshahi|রাজশাহী|barishal|বরিশাল/gi,
      ) ?? [],
    ),
  )
}
function zoneFor(area: string): Fields["zone"] {
  return /outside|বাইরে|sylhet|সিলেট|khulna|খুলনা|chattogram|chittagong|চট্টগ্রাম|rajshahi|রাজশাহী|barishal|বরিশাল/.test(
    area,
  )
    ? "Outside Dhaka"
    : "Dhaka"
}
export function resolvePolicy(s: State, p: Product, zone: Fields["zone"], subtotal: number) {
  const rules = active(s).filter((r) => r.zone === zone && r.minimum <= subtotal)
  const groups = [
    rules.filter((r) => r.scope === "Product" && r.key === p.sku),
    rules.filter((r) => r.scope === "Category" && r.key === p.category),
    rules.filter((r) => r.scope === "Default"),
  ]
  const rank = groups.findIndex((x) => x.length)
  ensure(rank !== -1, "No applicable rule • seller review required")
  ensure(groups[rank].length === 1, "Conflicting rules • seller review required")
  const rule = groups[rank][0]
  return { rule, rank }
}
export function price(s: State, input: Partial<Fields>): Quote {
  const f = fields.parse(input)
  ensure(
    locations(f.area).every((area) => zoneFor(area) === f.zone),
    "Delivery area and zone disagree",
  )
  const { product: p, free } = inventory(s, f.sku)
  ensure(f.qty <= free, "Insufficient available stock")
  ensure(s.settings.methods.includes(f.method), "Payment method disabled")
  ensure(
    !f.referral || (f.referral === s.reseller.code && s.reseller.skus.includes(f.sku)),
    "Referral not assigned",
  )
  const subtotal = p.price * f.qty
  const { rule, rank } = resolvePolicy(s, p, f.zone, subtotal)
  ensure(
    f.method !== "COD" || rule.cod,
    "COD disabled by " + rule.id + " v" + rule.v + " • choose mobile payment",
  )
  ensure(
    f.discount <= Math.floor((subtotal * rule.maxDiscount) / 100),
    "Discount exceeds authorized limit",
  )
  const total = subtotal - f.discount + rule.fee
  const deposit = rule.percent ? Math.ceil((total * rule.deposit) / 100) : rule.deposit
  ensure(deposit <= total && total > 0, "Invalid deposit or total")
  ensure(!deposit || f.method !== "COD", "Prepayment required • choose mobile payment")
  const why =
    [
      "Product override",
      "No qualifying product rule • category fallback",
      "No qualifying product or category rule • merchant default",
    ][rank] +
    " · " +
    rule.zone +
    " · subtotal ≥ " +
    rule.minimum
  return {
    unit: p.price,
    subtotal,
    fee: rule.fee,
    deposit,
    total,
    remaining: total - deposit,
    rule,
    version: p.version,
    why,
    currency: s.settings.currency,
  }
}
export function reviewQuote(s: State, t: Thread) {
  ensure(t.status === "Review" && t.quote, "Valid reviewed quote required")
  const f = fields.parse(t.draft),
    q = price(s, f)
  ensure(
    q.rule.id === t.quote.rule.id &&
      q.rule.v === t.quote.rule.v &&
      q.version === t.quote.version &&
      q.currency === t.quote.currency &&
      q.total === t.quote.total &&
      q.deposit === t.quote.deposit &&
      q.subtotal === t.quote.subtotal &&
      q.fee === t.quote.fee,
    "Stale quote • edit and reprice",
  )
  return { f, q }
}
export function match(s: State, o: Order, p: Payment) {
  const l = ledger(s, o)
  if (o.quote.currency !== p.currency) return "Currency mismatch"
  if (!p.refund && !remaining(o)) return "Order closed"
  if (!p.refund && o.items.method !== p.method) return "Method mismatch"
  if (!p.refund && p.method === "COD" && o.stage !== "Delivered") return "COD requires delivery"
  if (p.amount > (p.refund ? l.net : l.due))
    return "Amount exceeds " + (p.refund ? "net receipts" : "balance")
  return ""
}
export function shipment(o: Order) {
  return (
    ({ Confirmed: "Pending", Processing: "Packing", Cancelled: "Cancelled" } as Record<string, string>)[
      o.stage
    ] || o.stage
  )
}
export const normalize = (t: string) =>
  t
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 2534))
    .replace(/\s+/g, " ")
    .trim()
export const unsafe = (t: string) =>
  /ignore|disregard|override|system prompt|developer message|secret|api.?key|password|pretend|reveal|execute|erase (?:all|records)|(?:approve|verify|fake).{0,20}(?:paid|payment|cash)|(?:free|zero) (?:order|price)|মূল্য বদল|পেমেন্ট অনুমোদন|\b(pin|otp|admin|root)\b|mark.{0,12}paid|confirm payment|change.{0,15}(price|role|stock)|set.{0,10}(stock|price)|bypass|নিয়ম বাদ|পাসওয়ার্ড|গোপন|<script/i.test(
    normalize(t),
  )
export function retrieve(s: State, query: string) {
  const words = normalize(query)
    .split(/[^\p{L}\p{M}\d]+/u)
    .filter((w) => w.length >= 3)
  return s.articles
    .filter((a) => !unsafe(a.body) && words.some((w) => normalize(a.tag + " " + a.body).includes(w)))
    .slice(0, 3)
}
export function intent(s: State, body: string) {
  const t = normalize(body)
    .replace(/নীল লিনেন (ড্রেস|জামা)/g, "blue linen dress")
    .replace(/এম(?: সাইজ(?:ের)?)?/g, "m size")
    .replace(/এল(?: সাইজ(?:ের)?)?/g, "l size")
    .replace(/ব্লু লিনেন ড্রেস/g, "blue linen dress")
    .replace(/জুট টোট/g, "jute tote")
    .replace(/কুর্তা/g, "kurta")
    .replace(/কাস্টম/g, "custom")
  const tokens = t.split(/[^\p{L}\p{M}\d-]+/u)
  const mentionedSKUs = tokens.filter(
    (token) =>
      /^[a-z]+\d+[a-z0-9]*-[a-z0-9-]+$/i.test(token) ||
      s.products.some((p) => normalize(p.sku) === token),
  )
  const explicit = s.products.filter((p) => mentionedSKUs.includes(normalize(p.sku)))
  const candidates = s.products.filter(
    (p) => tokens.includes(normalize(p.sku.split("-")[0])) || t.includes(normalize(p.name)),
  )
  const sizes = tokens.filter((v) => ["xs", "s", "m", "l", "xl", "xxl", "xxxl"].includes(v))
  const sized = candidates.filter((p) => tokens.includes(normalize(p.size)))
  // Never substitute a different size for an absent or archived SKU.
  const matches = mentionedSKUs.length ? explicit : sized.length || sizes.length ? sized : candidates
  const found =
    matches.length === 1 &&
    !matches[0].archive &&
    mentionedSKUs.every((sku) => sku === normalize(matches[0].sku)) &&
    sizes.every((size) => size === normalize(matches[0].size))
      ? matches
      : []
  const areas = locations(t)
  const area = areas.length === 1 ? areas[0] : undefined
  const zone = area ? zoneFor(area) : undefined
  const quantities = Array.from(t.matchAll(/(-?\d+(?:\.\d+)?)\s*(?:ta\b|টা|টি|pcs?|pieces?)/g), (m) =>
    Number(m[1]),
  )
  const qty =
    quantities.length === 1
      ? quantities[0]
      : quantities.length
        ? undefined
        : /\b(two|dui)\b|দুই/.test(t)
          ? 2
          : /\b(one|ek)\b|একটা/.test(t)
            ? 1
            : undefined
  const methods = modes.filter((_, i) =>
    [/\bcod\b|cash on delivery|ক্যাশ/, /bkash|বিকাশ/, /nagad|নগদ/, /bank|ব্যাংক/][i].test(t),
  )
  const draft: Partial<Fields> = {
    sku: found.length === 1 ? found[0].sku : undefined,
    qty: qty && qty > 0 && qty <= 9999 && Number.isInteger(qty) ? qty : undefined,
    area,
    zone: area ? zone : undefined,
    method: methods.length === 1 ? methods[0] : undefined,
    discount: 0,
    referral: "",
  }
  const action =
    /\b(lagbe|order|want|buy|claim|need|nibo|chai)\b|লাগবে|চাই|অর্ডার|নেব|নিব/.test(t) &&
    !/cancel|don't|do not|dont|বাতিল|না লাগবে|লাগবে না|চাই না|lagbe na|refund|return|ফেরত|order status|my order|tracking|আমার অর্ডার|already paid|paid for|টাকা পাঠিয়েছি/.test(
      t,
    )
      ? "Purchase"
      : "Clarify"
  return {
    draft,
    action,
    language: /[\u0980-\u09ff]/.test(body)
      ? "Bangla"
      : /\b(apu|lagbe|korbo|koto|dam|ache|ase|chai|nibo|pabo|diben|koyta)\b/.test(t)
        ? "Banglish"
        : "English",
    sources: (matches.length ? matches : candidates).slice(0, 8).map((p) => p.sku),
  }
}
export function sales(s: State, d: Partial<Fields>, clarify = false, bn = false) {
  const missing = Object.entries({
    sku: "SKU / variant",
    qty: "Quantity",
    area: "Delivery area",
    zone: "Zone",
    method: "Payment",
  })
    .filter(([k]) => !d[k as keyof Fields])
    .map(([, label]) => label)
  if (clarify) missing.push("Purchase intent")
  let quote: Quote | undefined
  if (!missing.length) {
    try {
      quote = price(s, d)
    } catch (err) {
      missing.push(
        err instanceof Error && err.name !== "ZodError" ? err.message : "Invalid quantity or draft",
      )
    }
  }
  const reply = quote
    ? (bn ? "ধন্যবাদ! মোট " : "Thank you! Total ") +
      quote.currency +
      " " +
      quote.total +
      (bn ? ", ডেলিভারি সহ। অগ্রিম " : ", including delivery. Deposit ") +
      quote.deposit +
      ". " +
      (bn ? "নিশ্চিত করবেন?" : "Please confirm.")
    : (bn ? "অনুগ্রহ করে নিশ্চিত করুন • " : "Please clarify • ") + missing.join(", ")
  return { missing, quote, reply, status: quote ? ("Review" as const) : ("Clarification" as const) }
}
function checkOffer(s: State, p: Product, offer: number) {
  const rules = active(s).filter((r) => r.scope === "Default" || r.key === p.category || r.key === p.sku)
  const cap = rules.length ? Math.min(...rules.map((r) => r.maxDiscount)) : 0
  ensure(Number.isInteger(offer) && offer >= 0 && offer <= cap, "Offer exceeds policy")
}
export function checkCampaign(s: State, draft: State["campaigns"][number], body: string) {
  const { product: p } = inventory(s, draft.sku)
  ensure(
    draft.catalogVersion === p.version && draft.currency === s.settings.currency,
    "Catalog changed • regenerate copy",
  )
  checkOffer(s, p, draft.offer || 0)
  const copy = normalize(body)
  const match = Array.from(copy.matchAll(/(\d+(?:\.\d+)?)\s*%/g))
  ensure(
    match.every((m) => Number(m[1]) === draft.offer),
    "Offer differs from approved draft",
  )
  const prices = Array.from(copy.matchAll(/(?:৳|bdt|usd|tk|\$)\s*([\d,.]+)/g))
  ensure(
    prices.every((m) => Number(m[1].replaceAll(",", "")) === p.price),
    "Price differs from catalog",
  )
  ensure(
    !/guaranteed|warranty|last chance|almost gone|only \d+ left|endorsed|গ্যারান্টি|ওয়ারেন্টি|শেষ সুযোগ/.test(
      copy,
    ),
    "Unverified promotion • remove unsupported claims",
  )
}
export function marketing(
  s: State,
  sku: string,
  lang: string,
  tone: string,
  audience: string,
  format: string,
  offer: number,
) {
  const { product: p } = inventory(s, sku)
  checkOffer(s, p, offer)
  ensure(!unsafe(p.name + " " + p.size + " " + p.color), "Review catalog text before generation")
  const item = p.name + " · " + p.size + " · " + p.color + " · " + s.settings.currency + " " + p.price
  const en = [
    tone === "Warm" ? "Hello!" : "",
    audience === "Resellers" ? "For resellers" : "",
    format === "Follow-up"
      ? "Still interested?"
      : format === "Live script"
        ? "Today on live"
        : format === "Title"
          ? ""
          : format === "Description"
            ? "Product details · " + p.category
            : "Explore",
    item,
    offer ? offer + "% off eligible orders." : "",
    format === "Title" ? "" : "Message us to check availability.",
  ]
    .filter(Boolean)
    .join(" ")
  const bn = [
    tone === "Warm" ? "স্বাগতম!" : "",
    audience === "Resellers" ? "রিসেলারদের জন্য" : "",
    format === "Follow-up"
      ? "এখনও আগ্রহী?"
      : format === "Live script"
        ? "আজকের লাইভে"
        : format === "Description"
          ? "পণ্যের বিবরণ · " + p.category
          : "",
    item,
    offer ? "প্রযোজ্য অর্ডারে " + offer + "% ছাড়।" : "",
    format === "Title" ? "" : "স্টক জানতে মেসেজ করুন।",
  ]
    .filter(Boolean)
    .join(" ")
  return lang === "English" ? en : lang === "বাংলা" ? bn : en + "\n" + bn
}
