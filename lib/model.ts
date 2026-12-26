import { z } from "zod"
const text = z.string().trim().min(1).max(1000),
  n = z.number().int().min(0).max(1000000000),
  qty = z.number().int().positive().max(9999),
  time = z.number().int().positive()
export const modes = ["COD", "bKash", "Nagad", "Bank"] as const
export const zones = ["Dhaka", "Outside Dhaka"] as const
export const channels = ["Facebook", "WhatsApp", "Live comment", "Manual"] as const
export const roles = ["Owner", "Staff", "Reseller", "Admin"] as const
export const agents = [
  "Intent",
  "Inventory",
  "Sales",
  "Finance",
  "Fulfillment",
  "Marketing",
  "Insights",
  "Governance",
] as const
export const product = z.object({
  sku: z.string().regex(/^[A-Z0-9][A-Z0-9-]{1,24}$/),
  name: text,
  category: text,
  size: text,
  color: text,
  image: z.enum(["dress", "bag", "wrap", "kurta"]),
  cost: n,
  price: n.positive().max(1000000),
  hand: n.max(99999),
  held: n,
  low: n,
  archive: z.boolean(),
  version: qty,
})
export const policy = z.object({
  id: text,
  v: qty,
  scope: z.enum(["Default", "Category", "Product"]),
  key: text,
  zone: z.enum(zones),
  minimum: n,
  fee: n,
  cod: z.boolean(),
  deposit: n,
  percent: z.boolean(),
  maxDiscount: n.max(100),
  days: n.max(365),
  terms: text,
  at: time,
})
export const fields = z.object({
  sku: text,
  qty,
  area: text,
  zone: z.enum(zones),
  method: z.enum(modes),
  discount: n,
  referral: z.string().max(24),
})
const quote = z.object({
  subtotal: n,
  fee: n,
  total: n,
  deposit: n,
  remaining: n,
  rule: policy,
  why: text,
  unit: n,
  version: qty,
  currency: text,
})
const conversation = z.object({
  id: text,
  customer: text,
  channel: z.enum(channels),
  messages: z.array(z.object({ body: text, at: time, from: z.enum(["Buyer", "Seller"]) })).nonempty(),
  unread: z.boolean(),
  draft: fields.partial(),
  missing: z.array(text),
  status: z.enum([
    "New",
    "Reply",
    "Answered",
    "Review",
    "Clarification",
    "Rejected",
    "Approved",
    "Blocked",
  ]),
  quote: quote.optional(),
  reply: z.string(),
  run: z.string(),
  rev: n,
})
const order = z.object({
  id: text,
  thread: text,
  customer: text,
  at: time,
  items: fields,
  quote,
  stage: z.enum([
    "Confirmed",
    "Processing",
    "Ready",
    "Shipped",
    "Delivered",
    "Failed",
    "Cancelled",
    "Returned",
  ]),
  courier: z.string(),
  delivered: time.optional(),
  returnRequest: z.boolean(),
  commissionPaid: z.boolean(),
  rate: n,
  rev: n,
})
const payment = z.object({
  id: text,
  order: text,
  method: z.enum(modes),
  currency: z.string().regex(/^[A-Z]{3}$/),
  amount: n.positive(),
  reference: text,
  date: text,
  refund: z.boolean(),
  status: z.enum(["Pending", "Approved", "Rejected", "Expired"]),
  rev: n,
})
const customer = z.object({
  id: text,
  name: text,
  consent: z.boolean(),
  notes: z.string().max(500),
  deletion: z.boolean(),
})
const article = z.object({ id: text, tag: text, body: text, v: qty, at: time })
const run = z.object({
  id: text,
  correlationId: text,
  agent: z.enum(agents),
  intent: text,
  payload: z.string(),
  sources: z.array(text),
  missing: z.array(text),
  uncertainty: text,
  risk: text,
  approval: text,
  mode: text,
  outcome: text,
})
const event = z.object({
  id: text,
  at: time,
  actor: z.enum(roles),
  merchant_id: text,
  action: text,
  resource: text,
  outcome: text,
  before: z.string(),
  after: z.string(),
  evidence: z.array(text),
  approval: z.string(),
  mode: text,
  runs: z.array(run),
})
const claim = z.object({
  id: text,
  session: text,
  sku: text,
  customer: text,
  until: time,
  status: z.enum(["Queued", "Waitlist", "Expired", "Ordered"]),
})
const campaign = z.object({
  catalogVersion: qty.optional(),
  currency: text.optional(),
  offer: n.max(100).optional(),
  id: text,
  sku: text,
  body: text,
  stage: z.enum(["Draft", "Scheduled", "Published in demo"]),
})
const ticket = z.object({
  id: text,
  order: text,
  body: text,
  status: z.enum(["Open", "Reviewing", "Resolved", "Closed"]),
})
export const settings = z.object({
  country: text,
  currency: z.string().regex(/^[A-Z]{3}$/),
  methods: z.array(z.enum(modes)).nonempty(),
  retention: qty,
  shop: text,
})
export const schema = z.object({
  schema: z.literal(1),
  merchant_id: z.literal("M-BANIK"),
  seq: n,
  settings,
  role: z.enum(roles),
  paused: z.boolean(),
  ai: z.boolean(),
  bn: z.boolean(),
  products: z.array(product),
  rules: z.array(policy),
  threads: z.array(conversation),
  orders: z.array(order),
  payments: z.array(payment),
  customers: z.array(customer),
  articles: z.array(article),
  audit: z.array(event),
  session: z.string(),
  featured: z.string(),
  claims: z.array(claim),
  campaigns: z.array(campaign),
  tickets: z.array(ticket),
  reseller: z.object({ code: text, skus: z.array(text), rate: n.max(100) }),
})
export type State = z.infer<typeof schema>
export type Product = z.infer<typeof product>
export type Rule = z.infer<typeof policy>
export type Fields = z.infer<typeof fields>
export type Order = z.infer<typeof order>
export type Payment = z.infer<typeof payment>
export type Thread = z.infer<typeof conversation>
export type Quote = z.infer<typeof quote>
export type Agent = (typeof agents)[number]
export type Run = z.infer<typeof run>
export const golden =
  "Apu, blue linen dress M size 2 ta lagbe. Mirpur 10 delivery. bKash e payment korbo."
export const stress = "Custom kurta K16-L 1 ta lagbe. Sylhet delivery COD."
export type Command =
  | { type: "Message"; id: string; body: string; customer: string; channel: Thread["channel"] }
  | {
      type: "Process" | "Approve" | "Approve reply" | "Clear memory" | "Reject"
      id: string
      rev: number
    }
  | { type: "Edit"; id: string; rev: number; draft: Partial<Fields> }
  | { type: "Clarify" | "Buyer reply"; id: string; rev: number; body: string }
  | { type: "Product"; id: string; value: Product }
  | { type: "Policy"; id: string; value: Rule }
  | {
      type: "Claim payment" | "Refund"
      id: string
      method: Payment["method"]
      amount: number
      currency: string
      reference: string
      date: string
      rev: number
    }
  | { type: "Verify" | "Decline"; id: string; rev: number }
  | {
      type:
        | "Pack"
        | "Ready"
        | "Dispatch"
        | "Deliver"
        | "Fail"
        | "Cancel"
        | "Request return"
        | "Restock"
        | "Deny return"
        | "Payout"
      id: string
      rev: number
      courier?: string
    }
  | { type: "Role"; id: State["role"] }
  | {
      type:
        | "AI"
        | "Pause"
        | "Language"
        | "Close live"
        | "Export"
        | "Forget"
        | "Erase"
        | "Delete request"
        | "Insights"
      id: string
      days?: number
    }
  | { type: "Settings"; id: string; value: State["settings"] }
  | { type: "Profile"; id: string; notes: string; consent: boolean }
  | { type: "Article"; id: string; tag: string; body: string; v: number }
  | { type: "Launch"; id: string }
  | { type: "Comment"; id: string; customer: string; body: string }
  | { type: "Queue draft"; id: string }
  | {
      type: "Generate"
      id: string
      lang: string
      tone: string
      audience: string
      format: string
      offer: number
    }
  | { type: "Campaign"; id: string; stage: State["campaigns"][number]["stage"]; body: string }
  | { type: "Ticket"; id: string; body: string }
  | { type: "Case"; id: string }
  | { type: "Referral"; id: string; skus: string[]; rate: number }
export function ensure(value: unknown, reason: string): asserts value {
  if (!value) throw new Error(reason)
}
export function requireRow<T>(rows: T[], fn: (row: T) => boolean): T {
  const row = rows.find(fn)
  ensure(row, "Record missing")
  return row
}
