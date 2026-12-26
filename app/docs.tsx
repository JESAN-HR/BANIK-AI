import { useEffect, useState } from "react"
import {
  ArrowLeft,
  ArrowRight,
  Printer,
  Download,
  MessagesSquare,
  NotebookPen,
  Truck,
  Store,
  Handshake,
  ShieldCheck,
  FileCheck,
  WalletCards,
  Package,
  Search,
  Users,
  ClipboardCheck,
  LockKeyhole,
  CircleDollarSign,
  Globe2,
  type LucideIcon,
} from "lucide-react"
import { Btn, Card, Copy, Go, Heading, Reset, useShop } from "./ui"
type Row = [string, string, string]
const pitch: Row[] = [
  [
    "The problem",
    "An order gets lost between apps.",
    "A buyer asks for two dresses in a live comment. The seller checks a notebook, a payment screenshot and a courier chat. If the same size sells twice, someone has to tell a buyer her order cannot ship.",
  ],
  [
    "The people",
    "Built for the home shop.",
    "An owner in Bangladesh, a relative helping from abroad and a reseller share a catalog. They need Bangla, English and Banglish support, with different responsibilities and one reliable order history.",
  ],
  [
    "The solution",
    "One message becomes a reviewable order.",
    "BanikAI identifies the item, quantity, delivery area and payment preference. It asks for missing details and shows the seller exactly which records support a quote.",
  ],
  [
    "The workflow",
    "Two dresses. One decision at a time.",
    "2 × ৳1,250 plus ৳80 delivery gives ৳2,580. Approval reserves two units. A verified payment clears the balance. Dispatch consumes the reservation and delivery closes the shipment.",
  ],
  [
    "The difference",
    "Policy decides what a seller can offer.",
    "For a custom kurta outside Dhaka, category policy blocks COD and requires ৳120 upfront. Dispatch waits for approval. A ৳1,600 balance survives delivery. The quote keeps its rule version.",
  ],
  [
    "Trust",
    "Show the evidence behind every change.",
    "The seller sees the source message, SKU, policy and decision history. Automation can be paused. This public demo uses local synthetic records. Managed identity, protected storage and external connectors remain future work.",
  ],
  [
    "Business model · proposed",
    "Start free. Pay for team operations.",
    "A free single-shop workspace could support basic order review. A paid plan could add staff access, managed synchronization and connector capacity. Validate willingness to pay with merchants before setting prices.",
  ],
  [
    "Roadmap & ask",
    "Help us validate the next order.",
    "Recruit home sellers for a supervised pilot. Test bilingual accuracy, exception rates and reconciliation effort with consent. Add managed tenancy and approved connectors only after access and safety reviews.",
  ],
]
const tour: Row[] = [
  [
    "01 · Capture",
    "Start with Nila’s message.",
    "Open the Golden Workflow and process the message. Check that Mirpur 10 is an area and that 2 ta is the quantity. The first step creates a conversation and a proposal.",
  ],
  [
    "02 · Review",
    "Read the evidence.",
    "Inspect the suggested item, delivery rule and total. Use the inbox to correct a variant or clarify a missing size. Approving a valid draft creates exactly one order.",
  ],
  [
    "03 · Reserve",
    "Check the physical stock.",
    "B07-M begins with eight units. Two reserved leaves six available. Inspect inventory movements, then compare them after dispatch.",
  ],
  [
    "04 · Collect",
    "Verify the reference.",
    "Record the simulated payment and review the match. Pending claims do not count as cash. The balance changes only after approval.",
  ],
  [
    "05 · Deliver",
    "Follow the shipment.",
    "Pack, mark ready, dispatch and deliver. Tracking is simulated. Try the custom order to see how the deposit gate prevents premature dispatch.",
  ],
  [
    "06 · Govern",
    "Review, pause and replay.",
    "Open admin controls to pause proposals. Try an inbox action and inspect the resulting audit event. Resume in the same tab or reset to restore the synthetic seed.",
  ],
]
type Visual = [LucideIcon, string, string]
const panels: Visual[][] = [
  [
    [MessagesSquare, "Live comment", "2 ta lagbe"],
    [NotebookPen, "Stock note", "Size M?"],
    [Truck, "Courier chat", "Mirpur 10"],
  ],
  [
    [Store, "Owner", "Approve terms"],
    [Users, "Staff", "Pack orders"],
    [Handshake, "Reseller", "Refer buyers"],
  ],
  [
    [MessagesSquare, "Banglish", "Apu, blue linen…"],
    [Search, "Variant", "B07-M × 2"],
    [ClipboardCheck, "Decision", "Review draft"],
  ],
  [
    [Package, "B07-M × 2", "৳2,500"],
    [Truck, "Mirpur", "৳80"],
    [WalletCards, "Total", "৳2,580"],
  ],
  [
    [ShieldCheck, "MTO v1", "No COD"],
    [WalletCards, "Deposit", "৳120"],
    [CircleDollarSign, "Still due", "৳1,600"],
  ],
  [
    [LockKeyhole, "Guard", "Check access"],
    [FileCheck, "Review", "Approve quote"],
    [NotebookPen, "Audit", "Link evidence"],
  ],
  [
    [Store, "Free", "One shop"],
    [Users, "Proposed paid", "Staff seats"],
    [Globe2, "Optional", "Connectors"],
  ],
  [
    [Users, "01", "Seller pilot"],
    [ClipboardCheck, "02", "Review results"],
    [ShieldCheck, "03", "Managed rollout"],
  ],
]
function SlideArt({ index }: { index: number }) {
  return (
    <div className={"slideArt art" + index}>
      {(index === 0 || index === 3) && <img src="/dress.svg" alt="" />}
      <div>
        {panels[index].map(([Icon, label, value], j) => (
          <div className="slip" key={j}>
            <span>
              <Icon size={19} />
            </span>
            <div>
              <small>{label}</small>
              <strong>{value}</strong>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
function Deck({ isPitch }: { isPitch: boolean }) {
  const [n, change] = useState(0),
    rows = isPitch ? pitch : tour
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
      if (e.key === "ArrowLeft") change((i) => Math.max(0, i - 1))
      if (e.key === "ArrowRight") change((i) => (i + 1) % rows.length)
    }
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  }, [rows.length])
  const targets = isPitch
    ? [
        "/presentation",
        "/app/customers",
        "/app/inbox",
        "/demo-user",
        "/demo-user#deposit",
        "/security",
        "/documentation",
        "/demo-user",
      ]
    : [
        "/demo-user",
        "/app/inbox",
        "/app/inventory#B07-M",
        "/app/payments",
        "/app/fulfillment",
        "/demo-admin",
      ]
  const draw = (i: number, print = false) => (
    <section
      aria-label={"Slide " + (i + 1)}
      key={(print ? "print" : "slide") + i}
      className={"deck deck" + (i % 3) + " " + (print ? "printonly" : "")}
    >
      <div className="between">
        <small>BanikAI / {rows[i][0]}</small>
        <small>
          {i + 1} / {rows.length}
        </small>
      </div>
      <div className="slideLayout">
        <div aria-live={print ? "off" : "polite"}>
          <h1>{rows[i][1]}</h1>
          <p>{rows[i][2]}</p>
        </div>
        <SlideArt index={isPitch ? i : [0, 2, 3, 3, 4, 5][i]} />
      </div>
      <div className="between">
        <div className="slideDots">
          {rows.map((_, j) => (
            <i key={j} className={i === j ? "active" : ""} />
          ))}
        </div>
        {!print ? <Go href={targets[i]}>Explore evidence</Go> : <small>{targets[i]}</small>}
      </div>
    </section>
  )
  return (
    <>
      <div className="noprint">
        <Heading title={isPitch ? "Pitch deck" : "Product walkthrough"}>
          <Btn kind="outline" onClick={() => window.print()}>
            <Printer size={17} />
            Print all
          </Btn>
        </Heading>
      </div>
      {draw(n)}
      <div className="between noprint actions deckControls">
        <Btn kind="outline" disabled={!n} onClick={() => change(n - 1)}>
          <ArrowLeft size={16} />
          Back
        </Btn>
        <div className="tabs">
          {rows.map((r, i) => (
            <button
              key={i}
              aria-label={r[0]}
              className={n === i ? "selected" : ""}
              onClick={() => change(i)}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <Btn onClick={() => change((n + 1) % rows.length)}>
          {n === rows.length - 1 ? "Restart" : "Next"}
          <ArrowRight size={16} />
        </Btn>
      </div>
      {rows.map((_, i) => draw(i, true))}
    </>
  )
}
function Prompt() {
  const [body, set] = useState(""),
    [error, fail] = useState(false)
  useEffect(() => {
    fetch("/master-prompt.txt")
      .then((r) => {
        if (!r.ok) throw Error()
        return r.text()
      })
      .then(set)
      .catch(() => fail(true))
  }, [])
  return (
    <>
      <Heading
        title="Master Prompt"
        sub="Original user input preserved verbatim, including escape characters. No private conversation or platform instructions."
      >
        {body && <Copy text={body} />}
        <a className="btn" href="/master-prompt.txt" download>
          <Download size={16} />
          Download .txt
        </a>
      </Heading>
      <Card>
        <pre>{body || (error ? "Prompt file unavailable." : "Loading…")}</pre>
      </Card>
    </>
  )
}
function Matrix({ headers, rows }: { headers: Row; rows: Row[] }) {
  return (
    <div className="table">
      <table>
        <thead>
          <tr>
            {headers.map((x) => (
              <th key={x}>{x}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([a, b, c]) => (
            <tr key={a}>
              <td>
                <b>{a}</b>
              </td>
              <td>{b}</td>
              <td>{c}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
function Data() {
  const { s } = useShop()
  return (
    <>
      <Heading
        title="Data model"
        sub="Schema 1 · one merchant per browser session. All samples are fictional."
      >
        <Go href="/app/customers">Customer controls</Go>
      </Heading>
      <div className="stack">
        <Card title="Record map">
          <Matrix
            headers={["Record", "Relationships and fields", "Handling"]}
            rows={[
              [
                "Merchant",
                "merchant_id → settings, role, country, currency, methods, retention",
                "Shop preferences. Membership is simulated.",
              ],
              [
                "Customer",
                "id → name, notes, consent, deletion request",
                "Sensitive. Export and anonymize in Customers.",
              ],
              [
                "Thread",
                "customer → messages[], channel, draft, run, missing, status",
                "Sensitive untrusted text. No external AI transmission.",
              ],
              [
                "Variant",
                "sku → size, color, cost, price, hand, held, low, version",
                "Commercial. Movement evidence in audit.",
              ],
              [
                "Policy",
                "id + version → scope, key, zone, threshold, fee, COD, deposit, days, terms",
                "Merchant terms. Old versions retained.",
              ],
              [
                "Order",
                "thread + customer → one items object, quote snapshot, stage, courier, delivered",
                "Commercial. Reservation and shipment derived from stage.",
              ],
              [
                "Payment",
                "order → unique reference, currency, date, amount, method, refund, status",
                "Sensitive synthetic ledger. No credentials.",
              ],
              [
                "Activity",
                "merchant_id, actor, outcome, before/after, evidence, approval, runs[]",
                "Tab-local and mutable. No raw buyer text in event summaries.",
              ],
              [
                "Extensions",
                "articles, claims, reseller, campaigns, tickets",
                "Live claims reference SKU. Cases reference orders. Commission is derived.",
              ],
            ]}
          />
        </Card>
        <div className="cols">
          <Card title="Current synthetic sample">
            <pre>
              {JSON.stringify(
                {
                  merchant_id: s.merchant_id,
                  sku: s.products[0].sku,
                  hand: s.products[0].hand,
                  held: s.products[0].held,
                  order: s.orders[0].id,
                  thread: s.orders[0].thread,
                  rule: s.orders[0].quote.rule.id,
                  total: s.orders[0].quote.total,
                },
                null,
                2,
              )}
            </pre>
          </Card>
          <Card title="Purpose & retention">
            <p>
              Use invented data to test fulfillment. Marketing consent is optional and stored separately.
              The review interval is {s.settings.retention} days. In Knowledge, an owner or admin can
              clear individual closed conversations after that interval. This preserves order history and
              audit events. No background deletion job runs. Session storage normally ends with the tab
              and may survive browser restoration.
            </p>
            <p>
              Export requires a recorded owner or admin action. Deletion clears profile notes and message
              bodies while preserving order links and area for reconciliation. Reset removes this
              session’s prior dataset.
            </p>
            <Reset />
          </Card>
        </div>
      </div>
    </>
  )
}
function Security() {
  return (
    <>
      <Heading
        title="Trust & security"
        sub="Public sandbox · no production identity, privileged server API or shared writable database."
      />
      <div className="stack">
        <Card title="Threats and boundaries">
          <Matrix
            headers={["Threat", "Sandbox behavior", "Production requirement"]}
            rows={[
              [
                "Tenant leak",
                "Records remain in this tab’s session storage. A copied tab can begin with a snapshot.",
                "Authenticated membership, tenant-scoped foreign keys, deny-by-default RLS and isolation tests.",
              ],
              [
                "Prompt injection",
                "Text is rendered as data. Suspicious phrases are quarantined. Extraction outputs only bounded draft fields.",
                "Extend multilingual detection, test false negatives and keep all authorization outside a model.",
              ],
              [
                "Replay & races",
                "Event keys, unique references, revisions, stock checks and quote revalidation in one tab.",
                "Database constraints, idempotency keys, transactions and row locking across clients.",
              ],
              [
                "Invalid transitions",
                "Stage guards, deposit gate, return request and manual approval.",
                "Server-side validation and independent approval records.",
              ],
              [
                "Secrets & personal data",
                "Static client, synthetic references, no PIN/OTP fields, no provider tokens in code.",
                "Secret manager, restricted logs, verified erasure and documented processor agreements.",
              ],
              [
                "AI abuse",
                "No funded inference endpoint. Pause stops automated proposals.",
                "Before activation require authentication, budget caps, rate limits, redaction and timeouts.",
              ],
              [
                "Tampering",
                "Audit is inspectable and can be reset or altered by the visitor.",
                "Append-only permissions, independent monitoring and recovery.",
              ],
            ]}
          />
        </Card>
        <Card title="Data flows & sovereignty">
          <p>
            Vercel serves static HTML, scripts, local fonts and illustrations. The host receives ordinary
            request metadata. Shop records stay in the browser unless you download an export. Hosting and
            log residency have not been verified. No compliance or Bangladesh-only storage claim is made.
          </p>
          <Go href="/data">Data model</Go>
        </Card>
      </div>
    </>
  )
}
function Architecture() {
  return (
    <>
      <Heading
        title="Architecture"
        sub="Next.js static export · React · TypeScript · Zod · sessionStorage"
      />
      <div className="stack">
        <div className="banner">
          <h2>Message → proposal → human decision → command → records + audit</h2>
          <p>
            One browser repository backs seller, judge and admin routes. No external service is required
            for a transaction.
          </p>
        </div>
        <Card title="Runtime contracts">
          <Matrix
            headers={["Stage", "Implementation", "Evidence"]}
            rows={[
              [
                "Repository",
                "lib/store.ts seeds through commands, validates schema and checks stock invariants on load. Invalid data resets to the synthetic seed.",
                "One serialized state per tab, schema 1.",
              ],
              [
                "Orchestration",
                "lib/engine.ts routes typed commands, checks preview permissions, clones state and validates before committing. Failure appends a denial to the prior state.",
                "Audit event ID correlates stages, resources and decisions.",
              ],
              [
                "Intent & Sales",
                "Normalize digits, resolve catalog variants and detect missing fields. Draft replies from current catalog data, scoped policies or validated quotes.",
                "Intent, language, source IDs, missing fields and rule version.",
              ],
              [
                "Inventory & Finance",
                "Available = hand − held. Match order, method, currency and amount. A reference alone cannot verify cash.",
                "Reservation deltas, ledger status and human decision.",
              ],
              [
                "Fulfillment",
                "Confirmed → Processing → Ready → Shipped → Delivered or Failed. Cancel before shipment. Return after review.",
                "Stage and courier label. Tracking is simulated.",
              ],
              [
                "Marketing & Insights",
                "Approved catalog templates and order-cohort reductions. No automated publication.",
                "Draft, query result and source IDs.",
              ],
              [
                "Governance",
                "Role checks, pause, detection and explicit approval. Each run carries ID, correlation, agent, intent, payload, sources, missing fields, uncertainty, risk, approval, mode and outcome.",
                "Heuristic status without invented timing or confidence percentages.",
              ],
            ]}
          />
        </Card>
        <Card title="State and money">
          <p>
            New → Review or Clarification → Approved or Rejected. Questions follow New → Reply →
            Answered. A buyer follow-up reopens the thread. Suspicious text enters Blocked. Order
            confirmation snapshots one variant, unit price and versioned terms. Whole units only.
            Percentage deposits round up. Discounts and commission caps round down.
          </p>
          <p>
            Payments move from Pending to Approved or Rejected. Refunds are separate compensating
            entries. Partial payment stays partial after delivery. Live claims expire on subsequent
            actions.
          </p>
        </Card>
        <Card title="Proposed managed migration">
          <p>
            Introduce merchants, memberships and tenant-scoped tables for each collection. Split order
            items, reservations, movements, shipment events, agent runs and approvals into linked rows.
            Enforce composite uniqueness for SKU, reference and event per merchant. Confirm orders in a
            single server transaction under row locks. Grant insert-only audit access to the command
            service and restrict reads by membership. No migration or managed backend has been deployed.
          </p>
          <Go href="/security">Review threats</Go>
        </Card>
      </div>
    </>
  )
}
function Guide() {
  return (
    <>
      <Heading title="Documentation" sub="BanikAI · International AI Builders Congress">
        <Go href="/demo-user">Start demo</Go>
      </Heading>
      <div className="stack guide">
        <Card title="Seller guide">
          <ol>
            <li>
              Use invented information only. Reset from Judge Center to restore the original synthetic
              stock.
            </li>
            <li>
              In Inbox, open New message, enter a fictional name and try the price or delivery question.
              Add it and process the message. Review the sources, then approve the proposed reply here or
              in Admin. Replies stay in this tab. A change to price, availability or applicable terms
              requires a fresh review.
            </li>
            <li>
              In Inbox, add a message like “Apu B07-M 2 ta lagbe Mirpur bKash”. Process it, check the
              variant and area, edit missing fields and validate.
            </li>
            <li>
              Review the fee, policy version and deposit. Approving a draft reserves stock. Changing a
              rule or product requires a fresh quote.
            </li>
            <li>
              In Payments, choose an order and record a unique fictional reference. Review currency,
              method and amount before approving. A payment claim is unverified.
            </li>
            <li>
              Pack and mark ready in Fulfillment. Dispatch waits for verified deposits. Mark delivery
              separately. If a return is needed, request review and inspect before restocking. Refunds
              require separate review.
            </li>
          </ol>
          <div className="row">
            <Go href="/app/inbox">Inbox</Go>
            <Go href="/demo-admin">Admin guide</Go>
            <Go href="/audit">Audit</Go>
          </div>
        </Card>
        <Card title="Feature manifest">
          <Matrix
            headers={["Area", "Status", "Scope"]}
            rows={[
              [
                "Core commerce",
                "Implemented",
                "Shared orders, inventory, pricing, payments, shipment transitions and review queue. One SKU per order.",
              ],
              [
                "Conversation AI",
                "Rule-based demo",
                "Eight routed functions. Bangla, Banglish and English patterns. Unknown language, areas or variants may need edits. No hosted model.",
              ],
              [
                "Business tools",
                "Compact sandbox",
                "Live queue, marketing drafts, customer controls, one reseller, cases and descriptive insights.",
              ],
              [
                "External services",
                "Simulated",
                "No social APIs, bank, courier, funds transfer, timed scheduler or live stream.",
              ],
              [
                "Production",
                "Unavailable",
                "No managed auth, RLS, cloud persistence, cross-device sync, immutable logs or verified data residency.",
              ],
              [
                "Localization",
                "Partial",
                "Core navigation, forms, statuses and guided steps. Technical evidence and some helper text remain English.",
              ],
            ]}
          />
        </Card>
        <Card title="Run locally">
          <pre>{`npm ci
npm run dev
npm run typecheck
npm test
npm run build
npm run browser`}</pre>
          <p>
            Node 24 and npm lockfile. No environment values required. Static export is written to out/.
            See the repository README for Chrome and Vercel instructions.
          </p>
          <h2>Test record · 19 December 2026</h2>
          <p>
            The local production export passed 33 domain tests and 18 Chrome tests. Type checking and all
            28 routes passed. Chrome covered 1,400 px desktop and 390 px phone layouts, plus a 360 px
            Bangla navigation check and a 375 px Bangla reply and purchase. Browser sizes are emulated.
            See the repository for deployment verification and remaining limits.
          </p>
          <div className="row">
            <Go href="https://github.com/JESAN-HR/banikai/blob/main/VERIFICATION.md">
              Verification record
            </Go>
            <Go href="https://github.com/JESAN-HR/banikai/tree/main/tests">Executable tests</Go>
          </div>
          <h2>Integration prerequisites</h2>
          <p>
            Real providers require merchant authorization, secure server credentials, signed webhook
            verification, deduplication and reconciliation. Model integration would require independently
            authorized server credentials and bounded inference. No key is needed or accepted from
            judges.
          </p>
          <div className="row">
            <Go href="/architecture">Architecture</Go>
            <Go href="/prompt">Executed prompt</Go>
            <Go href="https://github.com/JESAN-HR/banikai">Repository</Go>
          </div>
        </Card>
      </div>
    </>
  )
}
export function Docs() {
  const { path } = useShop()
  switch (path) {
    case "/pitchdeck":
      return <Deck isPitch />
    case "/presentation":
      return <Deck isPitch={false} />
    case "/prompt":
      return <Prompt />
    case "/security":
      return <Security />
    case "/data":
      return <Data />
    case "/architecture":
      return <Architecture />
    default:
      return <Guide />
  }
}
