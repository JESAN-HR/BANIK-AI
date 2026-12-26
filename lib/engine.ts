import { inquiry, revalidateReply, canClear, removeMemory, buyerContext } from "./replies"
import { z } from "zod"
import {
  ensure,
  fields,
  requireRow,
  schema,
  product,
  policy,
  settings,
  type State,
  type Command,
  type Thread,
  type Run,
  type Agent,
} from "./model"
import {
  active,
  available,
  dateKey,
  intent,
  inventory,
  insights,
  reviewQuote,
  ledger,
  marketing,
  checkCampaign,
  match,
  normalize,
  reserved,
  retrieve,
  sales,
  unsafe,
} from "./commerce"

const manual = new Set([
  "Message",
  "Buyer reply",
  "Edit",
  "Clarify",
  "Reject",
  "Approve",
  "Approve reply",
  "Pack",
  "Ready",
  "Dispatch",
  "Deliver",
  "Fail",
  "Ticket",
  "Case",
  "Request return",
  "Claim payment",
  "Launch",
  "Close live",
  "Comment",
  "Queue draft",
  "Language",
  "Role",
  "Process",
  "Insights",
])
export function governance(s: State, c: Command) {
  ensure(
    s.role === "Owner" ||
      s.role === "Admin" ||
      (s.role === "Staff" && manual.has(c.type)) ||
      ["Role", "Language"].includes(c.type),
    "Role requires owner or admin approval",
  )
  if (["Process", "Generate", "Insights"].includes(c.type))
    ensure(s.ai && !s.paused, "Automated proposals paused • use manual controls")
}
function checkRev(r: { rev: number }, rev: number) {
  ensure(r.rev === rev, "Stale request • reload and review")
}
function reconcileQueue(s: State, now: number) {
  for (const p of s.products) {
    let slots = available(p)
    for (const claim of s.claims.filter(
      (x) => x.sku === p.sku && ["Queued", "Waitlist"].includes(x.status),
    )) {
      if (now >= claim.until || claim.session !== s.session || p.archive) {
        claim.status = "Expired"
        continue
      }
      claim.status = slots-- > 0 ? "Queued" : "Waitlist"
    }
  }
}
function summary(s: State, id: string, action: Command["type"]) {
  if (action === "Role") return s.role + " preview"
  if (action === "Language") return s.bn ? "বাংলা" : "English"
  if (action === "Referral")
    return s.reseller.code + " · " + s.reseller.rate + "% · " + s.reseller.skus.join(", ")
  if (action === "Launch" || action === "Close live")
    return s.session ? s.session + " · " + s.featured : "Closed"
  if (action === "Settings")
    return [s.settings.currency, s.settings.methods.join(", "), s.settings.retention + " days"].join(
      " · ",
    )
  const t = s.threads.find((t) => t.id === id)
  const pay = s.payments.find((p) => p.id === id)
  const o = s.orders.find((o) => o.id === id || o.thread === id || o.id === pay?.order)
  const p = s.products.find((p) => p.sku === (o?.items.sku || t?.draft.sku || id))
  const r = active(s).find((r) => r.id === id)
  const customer = s.customers.find((x) => x.id === id)
  const a = s.articles.find((x) => x.id === id)
  const bill = o && ledger(s, o)
  return (
    [
      t &&
        t.status +
          " · " +
          t.messages.length +
          " messages" +
          (t.quote ? " · quoted " + t.quote.total : ""),
      s.claims.find((x) => x.id === id)?.status,
      o && o.returnRequest && "Return pending",
      o && o.commissionPaid && "Payout recorded",
      o &&
        s.payments.filter((x) => x.order === o.id && x.status === "Pending").length + " claims pending",
      o && o.id + " " + o.stage,
      o && "total " + o.quote.total,
      bill &&
        bill.status + " · net " + bill.net + " · due " + bill.due + " · commission " + bill.commission,
      pay && pay.status + " " + pay.amount,
      p &&
        p.sku +
          " · hand " +
          p.hand +
          " · held " +
          p.held +
          " · free " +
          available(p) +
          " · v" +
          p.version,
      r &&
        r.id +
          " v" +
          r.v +
          " · " +
          r.zone +
          " · fee " +
          r.fee +
          " · advance " +
          r.deposit +
          (r.percent ? "%" : ""),
      customer && "consent " + customer.consent + " · deletion " + customer.deletion,
      a && "v" + a.v,
      s.campaigns.find((x) => x.id === id)?.stage,
      s.tickets.find((x) => x.id === id)?.status,
      id === "store" &&
        [s.role, s.settings.currency, s.ai ? "AI on" : "AI off", s.paused ? "paused" : "running"].join(
          " · ",
        ),
    ]
      .filter(Boolean)
      .join(" / ") || "—"
  )
}
export function validate(s: State) {
  for (const p of s.payments)
    ensure(
      s.orders.some((o) => o.id === p.order),
      "Orphan payment",
    )
  for (const x of s.tickets)
    ensure(
      s.orders.some((o) => o.id === x.order),
      "Orphan case",
    )
  for (const t of s.threads) {
    ensure(
      s.customers.some((x) => x.id === t.customer),
      "Orphan conversation",
    )
    if (t.status === "Reply") ensure(t.run && t.reply && !t.quote, "Invalid reply")
    if (t.status === "Review") ensure(t.quote && fields.safeParse(t.draft).success, "Invalid review")
    if (t.status === "Approved")
      ensure(
        s.orders.some((x) => x.thread === t.id),
        "Orphan approval",
      )
  }
  for (const e of s.audit) ensure(e.merchant_id === s.merchant_id, "Wrong merchant")
  for (const p of s.products) {
    ensure(
      available(p) >= 0 &&
        s.orders
          .filter((o) => o.items.sku === p.sku && reserved(o))
          .reduce((a, o) => a + o.items.qty, 0) === p.held,
      "Stock invariant failed",
    )
  }
  for (const o of s.orders) {
    const l = ledger(s, o)
    ensure(
      o.quote.unit * o.items.qty === o.quote.subtotal &&
        o.quote.total === o.quote.subtotal - o.items.discount + o.quote.fee &&
        o.quote.remaining === o.quote.total - o.quote.deposit &&
        l.net >= 0 &&
        l.received <= o.quote.total &&
        s.products.some((p) => p.sku === o.items.sku) &&
        s.customers.some((c) => c.id === o.customer) &&
        s.threads.some((t) => t.id === o.thread && t.status === "Approved"),
      "Order invariant failed",
    )
  }
  for (const keys of [
    s.products.map((p) => p.sku),
    s.rules.map((r) => r.id + "#" + r.v),
    s.claims.map((x) => x.id),
    s.customers.map((x) => x.id),
    s.payments.map((p) => p.id),
    s.orders.map((o) => o.thread),
    s.threads.map((t) => t.id),
    s.payments.map((p) => p.reference),
    s.orders.map((o) => o.id),
    s.audit.map((e) => e.id),
  ])
    ensure(new Set(keys).size === keys.length, "Duplicate record")
  return s
}
export function execute(input: State, c: Command, now = Date.now()) {
  const s = structuredClone(input)
  const id = c.id,
    seq = input.seq + 1,
    eid = "EV-" + seq
  const safeId = /^[\w-]{1,60}$/.test(id) ? id : "invalid-input"
  const evidence = new Set<string>([safeId])
  const runs: Run[] = []
  let result = "",
    approval = "",
    resource = safeId
  function record(agent: Agent, payload: string, missing: string[] = [], intent: string = c.type) {
    runs.push({
      agent,
      id: eid + "-" + runs.length,
      correlationId: eid,
      payload,
      intent,
      sources: [...evidence],
      missing,
      uncertainty: missing.length ? "Needs clarification" : "Rule match",
      risk: missing.length ? "Review" : "Guarded",
      approval: approval || "No execution authority",
      mode: "Rule-based demo",
      outcome: "Complete",
    })
  }
  function finish(error?: string) {
    const state = error ? structuredClone(input) : s
    state.seq = seq
    const event = {
      id: eid,
      at: now,
      merchant_id: state.merchant_id,
      action: c.type,
      actor: input.role,
      resource,
      before: summary(input, resource, c.type),
      after: summary(state, resource, c.type),
      outcome: error ? "Blocked • " + error : result || "Completed",
      approval: error ? "Denied" : approval,
      mode: "Rule-based demo",
      evidence: [...evidence],
      runs,
    }
    if (error)
      runs.push({
        agent: "Governance",
        id: eid + "-deny",
        correlationId: eid,
        payload: error,
        intent: c.type,
        sources: [...evidence],
        missing: [],
        uncertainty: "Check failed",
        risk: "Blocked",
        approval: "Denied",
        mode: event.mode,
        outcome: "Blocked",
      })
    state.audit.unshift(event)
    return { state, ok: !error, event }
  }
  try {
    governance(s, c)
    record("Governance", s.role + " permission checked")
    ensure(id.trim() && id.length <= 60 && /^[\w-]+$/.test(id), "Invalid resource ID")
    reconcileQueue(s, now)
    function human(label = "Approved") {
      approval = "AP-" + seq + " · " + label + " by " + s.role
    }
    function addThread(customer: string, body: string, channel: Thread["channel"], key: string) {
      ensure(!s.threads.some((t) => t.id === key), "Duplicate event")
      ensure(
        body.trim() && body.length <= 700 && customer.trim() && customer.length < 60,
        "Check buyer and message",
      )
      let buyer = s.customers.find((x) => x.id === customer || normalize(x.name) === normalize(customer))
      if (!buyer) {
        buyer = { id: "C-" + seq, name: customer.trim(), notes: "", consent: false, deletion: false }
        s.customers.push(buyer)
      }
      const blocked = unsafe(body)
      const t: Thread = {
        id: key,
        customer: buyer.id,
        channel,
        messages: [{ body: body.trim(), at: now, from: "Buyer" }],
        unread: true,
        draft: { discount: 0, referral: "" },
        missing: [],
        status: blocked ? "Blocked" : "New",
        reply: "",
        run: "",
        rev: 0,
      }
      if (blocked) {
        t.missing = ["Untrusted instruction quarantined"]
        result = "Quarantined • no proposal"
        record("Governance", result, t.missing)
      }
      s.threads.unshift(t)
      return t
    }
    switch (c.type) {
      case "Role":
        s.role = id as State["role"]
        result = "Preview • " + s.role
        break
      case "AI":
        s.ai = !s.ai
        human()
        break
      case "Pause":
        s.paused = !s.paused
        human()
        break
      case "Language":
        s.bn = !s.bn
        break
      case "Settings":
        ensure(
          !s.orders.some((o) => reserved(o) && !c.value.methods.includes(o.items.method)),
          "Keep methods used by open orders",
        )
        s.settings = settings.parse(c.value)
        human()
        break
      case "Product": {
        const v = product.parse(c.value),
          prior = s.products.find((p) => p.sku === id)
        ensure(
          id === v.sku && v.held === (prior?.held || 0) && v.hand >= v.held && (!v.archive || !v.held),
          "Invalid stock or SKU",
        )
        ensure(v.version === (prior?.version || 0) + 1, "Duplicate SKU or stale edit")
        ensure(!unsafe([v.name, v.color, v.size, v.category].join(" ")), "Check catalog text")
        if (prior) Object.assign(prior, v)
        else s.products.push(v)
        human()
        record("Inventory", available(v) + " available")
        break
      }
      case "Policy": {
        const v = policy.parse({ ...c.value, at: now }),
          prior = active(s).find((r) => r.id === id)
        ensure(v.id === id && v.v === (prior?.v || 0) + 1, "Stale policy or duplicate ID")
        ensure(!v.percent || v.deposit <= 100, "Deposit above 100%")
        ensure(
          v.scope === "Default" ||
            s.products.some((p) => (v.scope === "Product" ? p.sku === v.key : p.category === v.key)),
          "Select a known SKU or category",
        )
        ensure(!unsafe(v.terms), "Unsafe service terms")
        s.rules.push(v)
        human()
        result = "Published " + id + " v" + v.v
        break
      }
      case "Clear memory": {
        const t = requireRow(s.threads, (x) => x.id === id)
        checkRev(t, c.rev)
        ensure(canClear(s, t, now), "Closed conversation outside retention required")
        removeMemory(t, now)
        human()
        result = "Conversation memory cleared"
        break
      }
      case "Message":
        addThread(c.customer, c.body, c.channel, id)
        break
      case "Approve reply":
      case "Process":
      case "Buyer reply":
      case "Edit":
      case "Clarify":
      case "Reject":
      case "Approve": {
        const t = requireRow(s.threads, (t) => t.id === id)
        checkRev(t, c.rev)
        ensure(
          !["Approved", "Rejected"].includes(t.status) &&
            (t.status !== "Answered" || c.type === "Buyer reply"),
          "Duplicate or closed draft",
        )
        t.rev++
        t.unread = false
        if (c.type === "Approve reply") {
          const fresh = revalidateReply(s, t)
          fresh.sources.forEach((x) => evidence.add(x))
          evidence.add(t.run)
          t.messages.push({ body: t.reply, at: now, from: "Seller" })
          t.status = "Answered"
          t.missing = []
          human()
          result = "Reply saved locally"
          break
        }
        if (c.type === "Reject") {
          const claim = s.claims.find((x) => x.id === id)
          if (claim) claim.status = "Expired"
          t.status = "Rejected"
          human("Rejected")
          break
        }
        ensure(t.status !== "Blocked", "Quarantined message • no actions allowed")
        if (c.type === "Buyer reply") {
          const value = c.body.trim()
          ensure(value && value.length <= 700, "Message required")
          const last = t.messages.at(-1)
          ensure(
            last?.from !== "Buyer" || normalize(last.body) !== normalize(value),
            "Duplicate buyer message",
          )
          t.messages.push({ body: value, at: now, from: "Buyer" })
          t.status = unsafe(value) ? "Blocked" : "New"
          t.unread = true
          delete t.quote
          t.run = ""
          t.draft = { discount: 0, referral: "" }
          t.reply = ""
          t.missing = t.status === "Blocked" ? ["Untrusted instruction quarantined"] : []
          if (t.status === "Blocked") {
            result = "Quarantined • no proposal"
            record("Governance", result, t.missing)
          }
          break
        }
        if (c.type === "Clarify") {
          ensure(c.body.trim() && !unsafe(c.body), "Invalid clarification")
          t.messages.push({ body: c.body, at: now, from: "Seller" })
          t.status = "Clarification"
          delete t.quote
          result = "Clarification saved locally"
          break
        }
        if (c.type === "Approve") {
          ensure(t.status === "Review" && t.quote, "Valid reviewed quote required")
          if (t.run) evidence.add(t.run)
          const { f, q } = reviewQuote(s, t)
          const p = inventory(s, f.sku).product
          const claim = s.claims.find((x) => x.id === id)
          if (claim) {
            ensure(
              claim.status === "Queued" &&
                claim.sku === f.sku &&
                f.qty === 1 &&
                !s.claims.some(
                  (x) =>
                    x.sku === f.sku &&
                    x.status === "Queued" &&
                    x.id !== id &&
                    s.claims.indexOf(x) < s.claims.indexOf(claim),
                ),
              "Expired or earlier live claim first",
            )
            claim.status = "Ordered"
          }
          const oid = "BN-" + (1000 + seq)
          p.held += f.qty
          t.status = "Approved"
          s.orders.unshift({
            id: oid,
            at: now,
            thread: id,
            customer: t.customer,
            items: f,
            quote: q,
            courier: "",
            stage: "Confirmed",
            returnRequest: false,
            commissionPaid: false,
            rate: s.reseller.rate,
            rev: 0,
          })
          evidence.add(oid)
          evidence.add(p.sku)
          evidence.add(q.rule.id + " v" + q.rule.v)
          human()
          record("Inventory", "Reserved " + f.qty)
          result = "Confirmed " + oid
          break
        }
        let bangla = s.bn
        let clarify = false
        if (c.type === "Process") {
          const { body } = buyerContext(t)
          ensure(!unsafe(body), "Untrusted instruction")
          const answer = inquiry(s, t)
          if (answer) {
            t.draft = answer.draft
            delete t.quote
            t.reply = answer.reply
            t.run = eid
            t.missing = answer.missing
            t.status = answer.missing.some((x) => !["Payment review", "Order review"].includes(x))
              ? "Clarification"
              : "Reply"
            answer.sources.forEach((x) => evidence.add(x))
            record("Intent", answer.language + " · " + answer.kind, [], answer.kind)
            if (answer.stock !== undefined) record("Inventory", answer.stock + " available")
            approval = t.status === "Reply" ? "Pending seller approval" : "Needs clarification"
            record("Sales", "Reply draft", answer.missing, answer.kind)
            result = t.status === "Reply" ? "Reply ready for review" : t.missing.join(" · ")
            break
          }
          const data = intent(s, body)
          bangla ||= data.language === "Bangla"
          data.sources.forEach((x) => evidence.add(x))
          retrieve(s, body).forEach((x) => evidence.add(x.id + " v" + x.v))
          record("Intent", data.language + " · " + data.action, [], data.action)
          t.draft = data.draft
          clarify = data.action !== "Purchase"
        } else if (c.type === "Edit") {
          t.draft = fields.partial().parse(c.draft)
        }
        if (t.draft.sku) {
          const inv = inventory(s, t.draft.sku)
          evidence.add(t.draft.sku)
          record("Inventory", inv.free + " available")
        }
        Object.assign(t, sales(s, t.draft, clarify, bangla))
        t.run = eid
        if (t.quote) evidence.add(t.quote.rule.id + " v" + t.quote.rule.v)
        result = t.status === "Review" ? "Review required" : t.missing.join(" · ")
        if (c.type === "Process")
          record("Sales", t.quote ? "Quoted " + t.quote.total : "Clarify", t.missing)
        else record("Governance", "Manual quote validation", t.missing)
        approval = t.quote ? "Pending seller approval" : "Needs clarification"
        break
      }
      case "Claim payment":
      case "Refund": {
        const o = requireRow(s.orders, (o) => o.id === id)
        checkRev(o, c.rev)
        const ref = c.reference.trim().toUpperCase()
        ensure(
          /^[A-Z0-9-]{3,40}$/.test(ref) && !s.payments.some((x) => x.reference === ref),
          "Duplicate or invalid reference",
        )
        ensure(
          /^\d{4}-\d{2}-\d{2}$/.test(c.date) &&
            !isNaN(Date.parse(c.date)) &&
            new Date(c.date).toISOString().startsWith(c.date) &&
            c.date <= dateKey(now) &&
            c.date >= dateKey(o.at),
          "Invalid payment date",
        )
        ensure(Number.isSafeInteger(c.amount) && c.amount > 0, "Amount must be positive")
        const p = {
          id: "PM-" + seq,
          reference: ref,
          order: id,
          method: c.method,
          currency: c.currency,
          date: c.date,
          amount: c.amount,
          refund: c.type === "Refund",
          status: "Pending" as const,
          rev: 0,
        }
        ensure(p.refund || !["Cancelled", "Returned"].includes(o.stage), "Order closed")
        if (p.refund)
          ensure(
            !match(s, o, p) && p.method === o.items.method,
            "Refund exceeds receipts or method mismatch",
          )
        s.payments.unshift(p)
        approval = "Pending finance review"
        evidence.add(p.id)
        result = match(s, o, p) || "Pending human verification"
        record("Finance", result + " · " + p.currency + " " + p.amount)
        break
      }
      case "Verify":
      case "Decline": {
        const p = requireRow(s.payments, (p) => p.id === id)
        checkRev(p, c.rev)
        ensure(p.status === "Pending", "Already reviewed")
        const o = requireRow(s.orders, (o) => o.id === p.order)
        evidence.add(o.id)
        evidence.add(o.items.sku)
        if (c.type === "Verify") {
          const reason = match(s, o, p)
          if (reason) record("Finance", reason, [reason])
          ensure(!reason, reason)
          p.status = "Approved"
          o.rev++
          human()
        } else {
          p.status = "Rejected"
          human("Rejected")
        }
        p.rev++
        record("Finance", p.status + " · " + p.amount + " · net " + ledger(s, o).net)
        break
      }
      case "Pack":
      case "Ready":
      case "Dispatch":
      case "Deliver":
      case "Fail":
      case "Cancel":
      case "Request return":
      case "Restock":
      case "Deny return":
      case "Payout": {
        const o = requireRow(s.orders, (o) => o.id === id)
        checkRev(o, c.rev)
        const p = requireRow(s.products, (p) => p.sku === o.items.sku)
        evidence.add(p.sku)
        evidence.add(o.quote.rule.id + " v" + o.quote.rule.v)
        const stage = o.stage,
          l = ledger(s, o)
        function only(...from: string[]) {
          ensure(from.includes(stage), "Invalid transition from " + stage)
        }
        switch (c.type) {
          case "Pack":
            only("Confirmed")
            o.stage = "Processing"
            break
          case "Ready":
            only("Processing")
            o.stage = "Ready"
            break
          case "Dispatch":
            only("Ready")
            ensure(l.net >= o.quote.deposit, "Verified deposit required before dispatch")
            ensure(c.courier && c.courier.trim(), "Courier required")
            o.courier = c.courier
            o.stage = "Shipped"
            p.hand -= o.items.qty
            p.held -= o.items.qty
            break
          case "Deliver":
            only("Shipped")
            o.stage = "Delivered"
            o.delivered = now
            break
          case "Fail":
            only("Shipped")
            o.stage = "Failed"
            break
          case "Cancel":
            only("Confirmed", "Processing", "Ready")
            o.stage = "Cancelled"
            p.held -= o.items.qty
            break
          case "Request return":
            only("Failed", "Delivered")
            ensure(
              !o.returnRequest &&
                (!o.delivered ||
                  (o.quote.rule.days > 0 && now - o.delivered <= o.quote.rule.days * 86400000)),
              "Duplicate or outside return window",
            )
            o.returnRequest = true
            break
          case "Deny return":
          case "Restock":
            only("Failed", "Delivered")
            ensure(o.returnRequest, "Return review required")
            o.returnRequest = false
            if (c.type === "Restock") {
              o.stage = "Returned"
              p.hand += o.items.qty
            }
            break
          case "Payout":
            ensure(
              l.commission > 0 && !o.commissionPaid && !o.returnRequest,
              "No eligible unpaid commission",
            )
            o.commissionPaid = true
            result = "Payout recorded • simulated"
            break
        }
        if (c.type === "Cancel" || c.type === "Restock") {
          for (const payment of s.payments.filter(
            (p) => p.order === id && !p.refund && p.status === "Pending",
          )) {
            payment.status = "Expired"
            payment.rev++
            evidence.add(payment.id)
          }
        }
        if (c.type === "Request return") approval = "Pending return review"
        o.rev++
        if (c.type !== "Request return") human(c.type === "Deny return" ? "Rejected" : "Approved")
        record(c.type === "Payout" ? "Finance" : "Fulfillment", o.stage + " · held " + p.held)
        break
      }

      case "Launch":
        ensure(!s.session, "Close current session first")
        inventory(s, id)
        s.session = "LS-" + seq
        s.featured = id
        break
      case "Close live":
        ensure(s.session, "No open session")
        s.session = ""
        break
      case "Comment": {
        ensure(
          s.session && c.customer.trim() && c.customer.length <= 60,
          "Live session and customer required",
        )
        const p = inventory(s, s.featured).product
        ensure(
          normalize(c.body) === normalize("Claim " + p.sku.replaceAll("-", " ")) && !unsafe(c.body),
          "Use featured claim code",
        )
        ensure(
          !s.claims.some(
            (x) =>
              x.session === s.session &&
              normalize(x.customer) === normalize(c.customer) &&
              x.status !== "Expired",
          ),
          "Duplicate live claim",
        )
        ensure(!s.claims.some((x) => x.id === id), "Duplicate comment event")
        evidence.add(s.session)
        evidence.add(p.sku)
        s.claims.push({
          id,
          customer: c.customer,
          sku: p.sku,
          session: s.session,
          status: "Waitlist",
          until: now + 300000,
        })
        break
      }
      case "Queue draft": {
        const x = requireRow(s.claims, (x) => x.id === id && x.status === "Queued")
        const t = addThread(x.customer, "Claim " + x.sku + " 1 ta", "Live comment", id)
        t.draft = { sku: x.sku, qty: 1, discount: 0, referral: "" }
        t.status = "Clarification"
        t.missing = ["Delivery area", "Payment"]
        result = "Complete in Inbox"
        break
      }
      case "Profile":
      case "Export":
      case "Erase":
      case "Delete request": {
        const customer = requireRow(s.customers, (x) => x.id === id)
        if (c.type === "Profile") {
          customer.notes = c.notes
          customer.consent = c.consent
        }
        if (c.type === "Delete request") customer.deletion = true
        if (c.type === "Erase") {
          ensure(customer.deletion, "Request deletion first")
          s.claims
            .filter((x) => normalize(x.customer) === normalize(customer.name))
            .forEach((x) => {
              x.customer = "Removed"
              if (x.status !== "Ordered") x.status = "Expired"
            })
          customer.notes = ""
          customer.name = "Removed " + id
          customer.consent = false
          customer.deletion = false
          s.threads.filter((x) => x.customer === id).forEach((x) => removeMemory(x, now))
        }
        human()
        break
      }
      case "Article": {
        const a = s.articles.find((x) => x.id === id)
        ensure(c.v === (a?.v || 0) + 1 && !unsafe(c.body + " " + c.tag), "Unsafe or stale knowledge")
        const v = { id, tag: c.tag, body: c.body, v: c.v, at: now }
        if (a) Object.assign(a, v)
        else s.articles.push(v)
        human()
        break
      }
      case "Forget":
        ensure(
          s.articles.some((a) => a.id === id),
          "Missing article",
        )
        s.articles = s.articles.filter((x) => x.id !== id)
        human()
        break
      case "Generate": {
        const body = marketing(s, id, c.lang, c.tone, c.audience, c.format, c.offer)
        resource = "MK-" + seq
        evidence.add(resource)
        const catalogVersion = inventory(s, id).product.version
        evidence.add(id + " v" + catalogVersion)
        s.campaigns.unshift({
          id: resource,
          sku: id,
          stage: "Draft",
          body,
          catalogVersion,
          offer: c.offer,
          currency: s.settings.currency,
        })
        record("Marketing", "Catalog template • " + c.format)
        break
      }
      case "Campaign": {
        const x = requireRow(s.campaigns, (x) => x.id === id)
        ensure(!unsafe(c.body) && x.stage !== "Published in demo", "Unsafe or closed draft")
        checkCampaign(s, x, c.body)
        evidence.add(x.sku)
        x.body = c.body
        x.stage = c.stage
        human()
        break
      }
      case "Ticket":
        requireRow(s.orders, (o) => o.id === id)
        resource = "SC-" + seq
        evidence.add(resource)
        s.tickets.unshift({ id: resource, order: id, body: c.body, status: "Open" })
        break
      case "Case": {
        const x = requireRow(s.tickets, (x) => x.id === id)
        evidence.add(x.order)
        ensure(x.status !== "Closed", "Case already closed")
        x.status = x.status === "Open" ? "Reviewing" : x.status === "Reviewing" ? "Resolved" : "Closed"
        human()
        break
      }
      case "Referral":
        ensure(!s.orders.some((o) => o.items.referral && o.items.referral !== id), "Code in use")
        c.skus.forEach((x) => inventory(s, x))
        s.reseller = { code: id, skus: c.skus, rate: c.rate }
        human()
        break
      case "Insights": {
        const query = insights(s, c.days, now)
        query.sources.forEach((id) => evidence.add(id))
        result = "Insights ready · " + query.sources.length + " sources"
        record("Insights", JSON.stringify(query.totals), [], "Order cohort " + (c.days || 0) + " days")
        break
      }
      default:
        throw Error("Unknown command")
    }
    reconcileQueue(s, now)
    validate(schema.parse(s))
    return finish()
  } catch (e) {
    return finish(
      e instanceof z.ZodError
        ? "Invalid " + e.issues[0].path.join(".")
        : e instanceof Error
          ? e.message
          : "Validation failed",
    )
  }
}
