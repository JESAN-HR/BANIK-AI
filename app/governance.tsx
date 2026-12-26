import { useState } from "react"
import { ArrowUpRight } from "lucide-react"
import { agents, modes } from "../lib/model"
import { stats } from "../lib/commerce"
import {
  Badge,
  Btn,
  Card,
  Empty,
  Field,
  Form,
  Go,
  Heading,
  Line,
  Mode,
  Query,
  QuoteBox,
  Reset,
  Status,
  Trace,
  stamp,
  useShop,
} from "./ui"
import { DraftActions, contains, buyer, Filter } from "./sales"
import { PaymentReview, Transition } from "./orders"
import { judges, Role } from "./shell"
export function Switches() {
  const { s, send, t } = useShop()
  return (
    <Card title={t("Automation controls", "স্বয়ংক্রিয়তা নিয়ন্ত্রণ")}>
      <Mode />
      <p>
        {t(
          "Pausing or disabling stops message analysis, copy generation and insight runs. Manual editing, verification and safety checks remain available.",
          "স্থগিত বা বন্ধ করলে বার্তা বিশ্লেষণ, লেখা তৈরি ও স্বয়ংক্রিয় প্রতিবেদন বন্ধ থাকবে। নিজে সম্পাদনা, যাচাই ও নিরাপত্তা পরীক্ষা করতে পারবেন।",
        )}
      </p>
      <div className="row">
        <Btn onClick={() => send({ type: "Pause", id: "store" })}>
          {s.paused ? t("Resume", "চালু করুন") : t("Pause proposals", "স্থগিত করুন")}
        </Btn>
        <Btn kind="outline" onClick={() => send({ type: "AI", id: "store" })}>
          {s.ai ? t("Disable AI", "এআই বন্ধ") : t("Enable AI", "এআই চালু")}
        </Btn>
      </div>
    </Card>
  )
}
export function Admin({ guided = false }: { guided?: boolean }) {
  const { s, t, money } = useShop()
  const queue = s.threads.filter((x) => x.status === "Review" || x.status === "Reply"),
    payments = s.payments.filter((x) => x.status === "Pending"),
    returns = s.orders.filter((o) => o.returnRequest)
  const m = stats(s)
  return (
    <>
      <Heading
        title={guided ? t("Admin walkthrough", "অ্যাডমিন গাইড") : t("Admin controls", "অ্যাডমিন নিয়ন্ত্রণ")}
        sub={t(
          "Preview permissions only · shared with this tab’s seller workspace.",
          "অনুমতিগুলো শুধু ডেমোর জন্য। এই ট্যাবের বিক্রেতার তথ্য এখানেও দেখা যায়।",
        )}
      >
        <Reset />
      </Heading>
      <div className="stack">
        {guided && (
          <div className="banner">
            <h2>Review a decision from both sides</h2>
            <p>
              1. Inspect the seeded K16-L quote and approve it. Open inventory to see the held unit.
              <br />
              2. Approve the pending payment and compare net collections on the dashboard.
              <br />
              3. Pause proposals, try processing a new inbox message, then inspect the blocked event in
              Audit.
            </p>
            <div className="row">
              <Go href="/app/inventory#K16-L">{t("Inventory", "মজুত")}</Go>
              <Go href="/app/inbox">{t("Inbox", "ইনবক্স")}</Go>
              <Go href="/app">{t("Dashboard", "ড্যাশবোর্ড")}</Go>
              <Go href="/audit">{t("Audit", "অডিট")}</Go>
            </div>
          </div>
        )}
        <div className="cols wide">
          <div className="stack">
            <Card title={t("Approval queue", "অনুমোদনের তালিকা") + " · " + m.approvals}>
              {!m.approvals && (
                <Empty>All caught up. New drafts and payment claims will appear here.</Empty>
              )}
              {queue.map((x) => (
                <div className="entry" key={x.id}>
                  <div className="between">
                    <h3>
                      {buyer(s, x.customer)} · {x.channel}
                    </h3>
                    <Status value={x.status} />
                  </div>
                  {x.messages.slice(-3).map((m, i) => (
                    <p key={i}>
                      {m.from} · {m.body}
                    </p>
                  ))}
                  {x.quote && <QuoteBox q={x.quote} f={x.draft} />}
                  {x.status === "Reply" && (
                    <div className="record">
                      <b>{t("Proposed reply · local only", "প্রস্তাবিত উত্তর · শুধু এই ট্যাবে")}</b>
                      <p>{x.reply}</p>
                      {x.missing.includes("Payment review") && (
                        <Go href="/app/payments">{t("Review payments", "পেমেন্ট যাচাই")}</Go>
                      )}
                      {x.missing.includes("Order review") && (
                        <Go href="/app/orders">{t("Review orders", "অর্ডার যাচাই")}</Go>
                      )}
                    </div>
                  )}
                  <Trace id={x.run} />
                  <div className="row actions">
                    <DraftActions thread={x} />
                    <Go href={"/app/inbox#" + x.id}>{t("Edit", "সম্পাদনা")}</Go>
                  </div>
                </div>
              ))}
              {payments.map((p) => (
                <PaymentReview key={p.id} p={p} />
              ))}
              {returns.map((o) => (
                <div className="entry" key={o.id}>
                  <h3>
                    {o.id} · {o.items.sku} × {o.items.qty}
                  </h3>
                  <p>Confirm receipt and inspection before restocking. {o.quote.rule.terms}</p>
                  <Transition o={o} />
                </div>
              ))}
            </Card>
            <Card title={t("Agent activity", "এজেন্টের কার্যক্রম")}>
              <p>
                {t(
                  "Latest invocation in this session, including synthetic setup. Expand an audit event to see the actual stages.",
                  "ডেমোর প্রাথমিক তথ্যসহ এই সেশনে এজেন্টের সর্বশেষ কাজ। প্রতিটি ধাপ দেখতে অডিটের ঘটনা খুলুন।",
                )}
              </p>
              {agents.map((a) => {
                const event = s.audit.find((e) => e.runs.some((r) => r.agent === a))
                return (
                  <Line key={a} label={a}>
                    {event ? event.id + " · " + event.action : "No runs"}
                  </Line>
                )
              })}
              <Go href="/audit">{t("Inspect events", "ঘটনা দেখুন")}</Go>
            </Card>
          </div>
          <div className="stack">
            <Switches />
            <Card title={t("Seller impact", "বিক্রেতার হিসাব")}>
              <Line label={t("Cash net of refunds", "ফেরতের পর আদায়")}>{money(m.cash)}</Line>
              <Line label={t("Active orders", "চলমান অর্ডার")}>{m.orders}</Line>
              <Line label={t("Review queue", "যাচাইয়ের অপেক্ষায়")}>{m.approvals}</Line>
              <p>
                {s.audit[0].action} · {s.audit[0].outcome}
              </p>
              <Go href="/app">{t("Seller dashboard", "বিক্রেতার ড্যাশবোর্ড")}</Go>
            </Card>
            <Card title={t("Role preview", "ভূমিকা বেছে নিন")}>
              <Role />
              <p>
                {t(
                  "Owners and admins review money, policies, returns and inventory. Staff can create sales and fulfill orders. Resellers see assigned variants only. Role selection is a UI simulation.",
                  "মালিক ও অ্যাডমিন অর্থ, নীতি, ফেরত ও মজুত যাচাই করেন। কর্মীরা অর্ডার তৈরি ও সরবরাহ করতে পারেন। রিসেলার শুধু নির্দিষ্ট পণ্য দেখেন। এগুলো ডেমোর ভূমিকা।",
                )}
              </p>
            </Card>
            <Card title={t("Connection status", "সংযোগের অবস্থা")}>
              {["Facebook / WhatsApp", "Courier / tracking", "Payment methods", "Live sales"].map(
                (x) => (
                  <Line key={x} label={x}>
                    <Badge kind="amber">{t("Simulated", "কাল্পনিক")}</Badge>
                  </Line>
                ),
              )}
              <Line label={t("Runtime LLM", "রানটাইম এলএলএম")}>{t("Unavailable", "অনুপলব্ধ")}</Line>
              <Line label={t("Repository", "সংরক্ষণাগার")}>{t("Session storage", "সেশন স্টোরেজ")}</Line>
              <Line label={t("Managed database", "পরিচালিত ডেটাবেস")}>
                {t("Not connected", "সংযুক্ত নেই")}
              </Line>
            </Card>
          </div>
        </div>
      </div>
    </>
  )
}
export function Audit() {
  const { s, t } = useShop(),
    [q, find] = useState(""),
    [mode, set] = useState("All"),
    [limit, more] = useState(25)
  const rows = s.audit.filter(
    (e) =>
      contains(
        q,
        e.action,
        e.id,
        e.actor,
        e.resource,
        e.outcome,
        e.approval,
        ...e.evidence,
        ...e.runs.map((r) => r.agent),
      ) &&
      (mode === "All" ||
        (mode === "Blocked" && e.outcome.startsWith("Blocked")) ||
        (mode === "Decisions" && !!e.approval) ||
        mode === e.actor),
  )
  return (
    <>
      <Heading
        title={t("Audit trail", "অডিট লগ")}
        sub={t(
          "Asia/Dhaka · Synthetic, tab-local events. Reset clears history.",
          "এশিয়া/ঢাকা · এই ট্যাবের কাল্পনিক ঘটনা। রিসেট করলে ইতিহাস মুছে যাবে।",
        )}
      >
        <Go href="/admin">{t("Approvals", "অনুমোদন")}</Go>
      </Heading>
      <Card>
        <div className="stack">
          <Query
            value={q}
            set={find}
            placeholder={t(
              "Search action, SKU, order, agent, approval or event",
              "কাজ, SKU, অর্ডার, এজেন্ট, অনুমোদন বা ঘটনা খুঁজুন",
            )}
          />
          <div className="between">
            <Filter
              value={mode}
              set={set}
              values={["All", "Decisions", "Blocked", "Owner", "Staff", "Admin", "Reseller"]}
            />
            <small>
              {rows.length} events · {s.merchant_id}
            </small>
          </div>
        </div>
        {rows.slice(0, limit).map((e) => (
          <details key={e.id}>
            <summary>
              {e.id} · {e.action} · {e.resource}{" "}
              <small>
                {e.actor} · {stamp(e.at)}
              </small>
            </summary>
            <p>{e.outcome}</p>
            <div className="two">
              <div className="record">
                <b>{t("Before", "আগে")}</b>
                <p>{e.before}</p>
              </div>
              <div className="record">
                <b>{t("After", "পরে")}</b>
                <p>{e.after}</p>
              </div>
            </div>
            <Line label={t("Decision", "সিদ্ধান্ত")}>{e.approval || "No approval recorded"}</Line>
            <Line label={t("Sources", "উৎস")}>{e.evidence.join(" · ")}</Line>
            <Line label={t("Runtime", "রানটাইম")}>{e.mode}</Line>
            <div className="row">
              {[...new Set([e.resource, ...e.evidence])].map((id) => {
                const section = s.orders.some((o) => o.id === id)
                  ? "orders"
                  : s.products.some((p) => p.sku === id)
                    ? "inventory"
                    : s.threads.some((t) => t.id === id)
                      ? "inbox"
                      : s.customers.some((c) => c.id === id)
                        ? "customers"
                        : s.rules.some((r) => r.id === id.split(" v")[0])
                          ? "policies"
                          : ""
                if (!section) return null
                return (
                  <Go key={id} href={"/app/" + section + "#" + id.split(" v")[0]}>
                    {id}
                  </Go>
                )
              })}
            </div>
            <Trace id={e.id} />
          </details>
        ))}
        {!rows.length && <Empty />}
        {rows.length > limit && (
          <Btn kind="soft" onClick={() => more(limit + 25)}>
            {t("Load more", "আরও দেখুন")}
          </Btn>
        )}
      </Card>
    </>
  )
}
export function Settings() {
  const { s, t, send } = useShop(),
    v = s.settings
  return (
    <>
      <Heading
        title={t("Shop settings", "দোকানের সেটিংস")}
        sub={t("One synthetic shop · Asia/Dhaka", "একটি কাল্পনিক দোকান · এশিয়া/ঢাকা")}
      >
        <Reset />
      </Heading>
      <div className="cols">
        <Card title={t("Merchant preferences", "ব্যবসার পছন্দ")}>
          <Form
            save={(x, form) =>
              send({
                type: "Settings",
                id: "store",
                value: {
                  shop: x.shop,
                  currency: x.currency.trim().toUpperCase(),
                  country: x.country,
                  methods: new FormData(form).getAll("methods") as typeof v.methods,
                  retention: +x.retention,
                },
              })
            }
          >
            <Field name="shop" label={t("Shop name", "দোকানের নাম")} value={v.shop} />
            <div className="two">
              <Field name="country" label={t("Country", "দেশ")} value={v.country} />
              <Field name="currency" label={t("Currency code", "মুদ্রা কোড")} value={v.currency} />
            </div>
            <small>
              {t(
                "Whole currency units only. Changing the code relabels future catalog quotes without FX conversion. Historical quotes keep their currency. Dashboard filters by current currency.",
                "শুধু পূর্ণসংখ্যা দিন। মুদ্রা বদলালে পরবর্তী মূল্যে নতুন কোড দেখাবে, বিনিময় হার প্রয়োগ হবে না। আগের অর্ডারে পুরোনো মুদ্রাই থাকবে। ড্যাশবোর্ড বর্তমান মুদ্রার হিসাব দেখাবে।",
              )}
            </small>
            <div>
              <b>{t("Payment options", "পেমেন্ট পদ্ধতি")}</b>
              {modes.map((m) => (
                <label className="inline" key={m}>
                  <input
                    type="checkbox"
                    name="methods"
                    defaultChecked={v.methods.includes(m)}
                    value={m}
                  />
                  {m}
                </label>
              ))}
            </div>
            <Field
              name="retention"
              label={t("Memory review interval (days)", "বার্তা পর্যালোচনার ব্যবধান (দিন)")}
              type="number"
              min={1}
              value={v.retention}
            />
            <Btn>{t("Approve settings", "সেটিংস সংরক্ষণ")}</Btn>
          </Form>
        </Card>
        <div className="stack">
          <Switches />
          <Card title={t("Demo controls", "ডেমো নিয়ন্ত্রণ")}>
            <Role />
            <p>
              {t(
                "Use only fictional records. Browser storage can be inspected and altered by the visitor. No real payments, messages or shipments are sent.",
                "শুধু কাল্পনিক তথ্য দিন। ব্যবহারকারী ব্রাউজারের তথ্য দেখতে ও বদলাতে পারেন। কোনো আসল লেনদেন, বার্তা বা চালান পাঠানো হয় না।",
              )}
            </p>
            <Go href="/data">{t("Data guide", "তথ্য নির্দেশিকা")}</Go>
          </Card>
        </div>
      </div>
    </>
  )
}
export function Judge() {
  const { s, t } = useShop()
  return (
    <>
      <Heading
        title={t("Judge Center", "বিচারক কেন্দ্র")}
        sub="International AI Builders Congress · Zero to Launch"
      >
        <Mode />
        <Reset />
      </Heading>
      <div className="stack">
        <div className="banner">
          <small>01 · SIGNATURE DEMO</small>
          <h1>From conversation to commerce</h1>
          <p>
            Process Nila’s Banglish order, review the quote, verify payment and dispatch. Then challenge
            the custom order deposit rule.
          </p>
          <div className="row">
            <Go href="/demo-user">Run Golden Workflow</Go>
            <Go href="/demo-user#deposit">Deposit challenge</Go>
            <Go href="/demo-user#safety">Safety tests</Go>
            <Go href="/app">Launch Seller Demo</Go>
            <Go href="/demo-admin">Explore Admin Demo</Go>
          </div>
        </div>
        <div className="grid3">
          {judges.slice(1).map(([href, label, bn, I]) => (
            <a href={href} className="card between" key={href}>
              <span className="tile">
                <I size={20} />
              </span>
              <b>{t(label, bn)}</b>
              <ArrowUpRight size={17} />
            </a>
          ))}
        </div>
        <div className="cols">
          <Card title="Current sandbox">
            <Line label="Records">
              {s.orders.length} orders · {s.audit.length} events
            </Line>
            <Line label="Merchant">{s.settings.shop}</Line>
            <Line label="Automation">
              <Mode />
            </Line>
            <Line label="Live integrations">None</Line>
            <p>
              Simulated channel inputs, payments, tracking and publishing. Role previews and session
              storage provide no production security. Use synthetic information only.
            </p>
          </Card>
          <Card title="Evidence & limits">
            <p>
              33 domain tests and 18 Chrome tests passed locally on 19 December 2026. They cover quote
              math, reply approvals, memory cleanup, payments, returns, role previews and both guided
              orders.
            </p>
            <div className="row">
              <Go href="/documentation">Test report</Go>
              <Go href="https://github.com/JESAN-HR/banikai/tree/main/tests">Tests</Go>
              <Go href="https://github.com/JESAN-HR/banikai">Source</Go>
            </div>
          </Card>
        </div>
      </div>
    </>
  )
}
