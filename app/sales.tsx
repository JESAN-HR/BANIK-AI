import { revalidateReply } from "../lib/replies"
import { useEffect, useState } from "react"
import {
  Banknote,
  Boxes,
  ChartNoAxesCombined,
  ChevronRight,
  ClipboardCheck,
  Plus,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Truck,
  Wallet,
} from "lucide-react"
import {
  available,
  dateKey,
  ledger,
  remaining,
  stats,
  retrieve,
  reviewQuote,
  insights,
} from "../lib/commerce"
import { channels, zones, type Fields, type Thread, type State } from "../lib/model"
import {
  Badge,
  Btn,
  Card,
  Copy,
  Empty,
  Events,
  Field,
  Form,
  Go,
  Heading,
  Line,
  Query,
  QuoteBox,
  Status,
  Trace,
  stamp,
  words,
  useShop,
} from "./ui"
export function useSelected(first: string) {
  const [id, pick] = useState(first)
  useEffect(() => {
    if (location.hash) pick(location.hash.slice(1))
    const fn = () => pick(location.hash.slice(1) || first)
    window.addEventListener("hashchange", fn)
    return () => window.removeEventListener("hashchange", fn)
  }, [first])
  return [
    id,
    (value: string) => {
      pick(value)
      history.pushState(null, "", "#" + value)
    },
  ] as const
}
export const buyer = (s: State, id: string) => s.customers.find((x) => x.id === id)?.name || "Unknown"
export const contains = (q: string, ...parts: unknown[]) =>
  parts.join(" ").toLowerCase().includes(q.trim().toLowerCase())
export function Filter({
  values,
  value,
  set,
  label = "Filter",
}: {
  values: string[]
  value: string
  set: (x: string) => void
  label?: string
}) {
  const { t } = useShop()
  return (
    <select aria-label={label} className="role" value={value} onChange={(e) => set(e.target.value)}>
      {values.map((v) => (
        <option key={v} value={v}>
          {t(v, words[v] || v)}
        </option>
      ))}
    </select>
  )
}
export function Dashboard({ analytics = false }: { analytics?: boolean }) {
  const { s, t, money } = useShop()
  const [days, change] = useState(7),
    [day, selectDay] = useState(""),
    m = stats(s, days)
  const now = Date.now(),
    start = days ? dateKey(now - (days - 1) * 86400000) : ""
  const orders = s.orders.filter(
    (o) => dateKey(o.at) >= start && o.quote.currency === s.settings.currency,
  )
  const chart = Array.from({ length: days || 30 }, (_, i) => {
    const date = dateKey(now - ((days || 30) - 1 - i) * 86400000),
      rows = orders.filter((o) => dateKey(o.at) === date)
    return {
      date,
      sales: rows.filter(remaining).reduce((x, o) => x + o.quote.total, 0),
      cash: rows.reduce((x, o) => x + ledger(s, o).net, 0),
    }
  })
  const selectedDay = chart.find((d) => d.date === day) || chart[chart.length - 1]
  const max = Math.max(1, ...chart.flatMap((r) => [r.sales, r.cash]))
  const metrics = [
    [t("Gross sales", "মোট বিক্রয়"), money(m.gross), ChartNoAxesCombined, "/app/orders"],
    [t("Net collections", "নিট আদায়"), money(m.cash), Wallet, "/app/payments"],
    [t("Outstanding", "বাকি"), money(m.outstanding), Banknote, "/app/payments"],
    [t("Orders", "অর্ডার"), m.orders, ShoppingBag, "/app/orders"],
    [t("Refunds", "ফেরত"), money(m.refunds), RotateCcw, "/app/payments"],
    [t("Low stock", "কম মজুত"), m.low, Boxes, "/app/inventory"],
    [t("Approvals", "অনুমোদন"), m.approvals, ClipboardCheck, "/admin"],
    [t("To fulfill", "ডেলিভারি বাকি"), m.fulfillment, Truck, "/app/fulfillment"],
  ] as const
  return (
    <>
      <Heading
        title={
          analytics ? t("Commerce insights", "বিক্রয় বিশ্লেষণ") : t("Shop overview", "দোকানের সারসংক্ষেপ")
        }
        sub={s.settings.shop + " · " + s.settings.currency + " · Asia/Dhaka"}
      >
        <select
          className="role"
          aria-label={t("Date range", "তারিখের সীমা")}
          value={days}
          onChange={(e) => change(+e.target.value)}
        >
          {[1, 7, 30, 0].map((n) => (
            <option value={n} key={n}>
              {n === 1
                ? t("Today", "আজ")
                : n
                  ? t("Last " + n + " days", "গত " + n + " দিন")
                  : t("All time", "সব সময়")}
            </option>
          ))}
        </select>
        <Go href={analytics ? "/app/orders" : "/demo-user"} kind="">
          {analytics ? t("Orders", "অর্ডার") : t("Golden Workflow", "গোল্ডেন ওয়ার্কফ্লো")}
        </Go>
      </Heading>
      <div className="stack">
        <div className="grid4">
          {metrics.map(([k, v, I, href]) => (
            <a href={href} className="card metric" key={k}>
              <div className="between">
                <small>{k}</small>
                <I size={19} />
              </div>
              <strong>{v}</strong>
            </a>
          ))}
        </div>
        <div className="cols wide">
          <Card title={t("Sales & cash", "বিক্রয় ও আদায়")}>
            <div className="row">
              <Badge>{t("Gross sales", "বিক্রয়")}</Badge>
              <Badge kind="amber">{t("Net collections", "নিট আদায়")}</Badge>
              <small>
                {days || 30}d · {money(max)} max
              </small>
            </div>
            <div
              className="chart"
              role="group"
              aria-label="Daily sales and collections by order creation date"
            >
              {chart.map((d) => (
                <button
                  type="button"
                  onClick={() => selectDay(d.date)}
                  aria-pressed={selectedDay.date === d.date}
                  aria-label={d.date + " · " + money(d.sales) + " / " + money(d.cash)}
                  className="bars"
                  key={d.date}
                  title={d.date + " · " + money(d.sales) + " / " + money(d.cash)}
                >
                  <i style={{ height: (d.sales / max) * 100 + "%" }} />
                  <i style={{ height: (d.cash / max) * 100 + "%" }} />
                </button>
              ))}
            </div>
            <div className="between">
              <small>{chart[0].date}</small>
              <small>{chart.at(-1)?.date}</small>
            </div>
            <div className="record" aria-live="polite">
              <b>{selectedDay.date}</b> · {t("Sales", "বিক্রয়")} {money(selectedDay.sales)} ·{" "}
              {t("Cash", "আদায়")} {money(selectedDay.cash)}
            </div>
            <Line label={t("Net sales after refunds", "ফেরতের পরে বিক্রয়")}>{money(m.net)}</Line>
            <small>
              {t(
                "By order date. Gross includes fees and excludes cancelled and returned orders. Collections deduct all approved refunds. Stock and approvals are current.",
                "অর্ডারের তারিখ অনুযায়ী হিসাব। মোট বিক্রয়ে ফি যুক্ত থাকে, বাতিল ও ফেরত অর্ডার বাদ যায়। আদায় থেকে অনুমোদিত ফেরত বাদ যায়। মজুত ও অনুমোদনের অবস্থা বর্তমান সময়ের।",
              )}
            </small>
          </Card>
          <Card title={t("Needs attention", "করণীয়")}>
            {[
              [
                t("Inbox to review", "ইনবক্স পর্যালোচনা"),
                s.threads.filter((x) => ["New", "Clarification", "Review", "Reply"].includes(x.status))
                  .length,
                "/app/inbox",
              ],
              [
                t("Payment reviews", "পেমেন্ট যাচাই"),
                s.payments.filter((x) => x.status === "Pending").length,
                "/app/payments",
              ],
              [
                t("Awaiting dispatch", "পাঠানোর অপেক্ষায়"),
                orders.filter((x) => x.stage === "Ready").length,
                "/app/fulfillment",
              ],
              [t("Returns", "ফেরত"), s.orders.filter((o) => o.returnRequest).length, "/admin"],
            ].map(([name, n, href]) => (
              <a className="pick between" key={name} href={String(href)}>
                <b>{name}</b> <Badge>{n}</Badge> <ChevronRight size={17} />
              </a>
            ))}
            <Go href="/app/analytics">{t("Open insights", "বিশ্লেষণ")}</Go>
          </Card>
        </div>
        {analytics && <Copilot days={days} />}
        <div className="cols">
          <Card title={t("Recent orders", "সাম্প্রতিক অর্ডার")}>
            {!orders.length && <Empty />}
            {orders.slice(0, 6).map((o) => (
              <a key={o.id} href={"/app/orders#" + o.id}>
                <Line
                  label={
                    <>
                      {o.id} · {buyer(s, o.customer)}
                    </>
                  }
                >
                  <Status value={o.stage} /> {money(o.quote.total)}
                </Line>
              </a>
            ))}
          </Card>
          <Card title={t("Recent activity", "সাম্প্রতিক কার্যক্রম")}>
            <Events limit={5} />
            <Go href="/audit">{t("Audit trail", "অডিট ইতিহাস")}</Go>
          </Card>
        </div>
      </div>
    </>
  )
}
function Copilot({ days }: { days: number }) {
  const { s, send, money, t } = useShop()
  const event = s.audit[0]
  const report = event?.runs.some(
    (r) => r.agent === "Insights" && r.intent === "Order cohort " + days + " days",
  )
    ? insights(s, days, event.at)
    : null
  return (
    <Card title={t("Insights copilot", "তথ্য সহায়ক")}>
      <p>
        {t(
          "Select the date range above, then run a read-only query. Low stock reflects current inventory.",
          "সময়সীমা বেছে রিপোর্ট দেখুন। কম মজুত বর্তমান তথ্য দেখায়।",
        )}
      </p>
      <Btn onClick={() => send({ type: "Insights", id: "store", days })}>
        <Sparkles size={16} />
        {t("Run query", "রিপোর্ট দেখুন")}
      </Btn>
      {report && (
        <>
          <p>
            {t("Net sales", "নিট বিক্রয়")} {money(report.totals.net)} · {report.totals.orders}{" "}
            {t("active orders", "চলমান অর্ডার")}. {money(report.totals.outstanding)}{" "}
            {t("outstanding. Delivered referral commission", "বাকি। সরবরাহকৃত অর্ডারে কমিশন")}{" "}
            {money(report.referrals.reduce((a, o) => a + ledger(s, o).commission, 0))}.
          </p>
          <div className="two">
            <div className="record">
              <h3>Low stock · {report.low.length}</h3>
              {report.low.map((p) => (
                <a key={p.sku} href={"/app/inventory#" + p.sku}>
                  <Line label={p.sku}>{available(p)} left</Line>
                </a>
              ))}
            </div>
            <div className="record">
              <h3>Outstanding · {report.balances.length}</h3>
              {report.balances.map((o) => (
                <a key={o.id} href={"/app/orders#" + o.id}>
                  <Line label={o.id}>{money(ledger(s, o).due)}</Line>
                </a>
              ))}
            </div>
            <div className="record">
              <h3>Inbox · {report.unresolved.length}</h3>
              {report.unresolved.map((x) => (
                <a key={x.id} href={"/app/inbox#" + x.id}>
                  <Line label={x.id}>{x.status}</Line>
                </a>
              ))}
            </div>
            <div className="record">
              <h3>Referrals · {report.referrals.length}</h3>
              {report.referrals.map((o) => (
                <a key={o.id} href={"/app/orders#" + o.id}>
                  <Line label={o.id}>{money(ledger(s, o).commission)}</Line>
                </a>
              ))}
            </div>
          </div>
          <Trace id={event.id} />
        </>
      )}
    </Card>
  )
}
export function DraftActions({ thread: x }: { thread: Thread }) {
  const { t, send, s } = useShop(),
    { id, rev } = x
  let reason = ""
  if (x.status === "Review" || x.status === "Reply") {
    try {
      if (x.status === "Reply") revalidateReply(s, x)
      else reviewQuote(s, x)
    } catch (e) {
      reason = e instanceof Error ? e.message : "Review required"
    }
  }
  return (
    <div className="row">
      {reason && <p className="warn">{reason}</p>}
      {x.status === "Reply" && !reason && (
        <Btn onClick={() => send({ type: "Approve reply", id, rev })}>
          {t("Approve reply", "উত্তর অনুমোদন")}
        </Btn>
      )}
      {x.status === "Review" && !reason && (
        <Btn onClick={() => send({ type: "Approve", id, rev })}>{t("Approve draft", "অনুমোদন করুন")}</Btn>
      )}
      <Btn kind="outline" onClick={() => send({ type: "Reject", id, rev })}>
        {t("Reject", "প্রত্যাখ্যান")}
      </Btn>
    </div>
  )
}
function Draft({ x }: { x: Thread }) {
  const { s, send, t } = useShop(),
    d = x.draft,
    { id, rev } = x
  const closed = ["Approved", "Rejected", "Answered"].includes(x.status),
    o = s.orders.find((o) => o.thread === x.id)
  const sources = retrieve(
    s,
    x.messages
      .slice(-3)
      .map((m) => m.body)
      .join(" "),
  )
  return (
    <div className="stack">
      <Card>
        <div className="between">
          <h2>{buyer(s, x.customer)}</h2>
          <Badge>{x.channel}</Badge>
          <Status value={x.status} />
        </div>
        {x.messages.map((m, i) => (
          <div key={i} className={m.from === "Buyer" ? "chat" : "record"}>
            <small>
              {t(m.from, words[m.from])} · {stamp(m.at)}
            </small>
            <p>{m.body}</p>
            {m.from === "Seller" && <Copy text={m.body} />}
          </div>
        ))}
        {!closed && x.status !== "Blocked" && (
          <Btn kind="soft" onClick={() => send({ type: "Process", id, rev })}>
            <Sparkles size={17} />
            {t("Process message", "বিশ্লেষণ করুন")}
          </Btn>
        )}
        {(!closed || x.status === "Answered") && x.status !== "Blocked" && (
          <details>
            <summary>{t("Add buyer reply", "ক্রেতার উত্তর যোগ করুন")}</summary>
            <Form
              save={(v, form) => {
                if (send({ type: "Buyer reply", id, rev, body: v.body }).ok) form.reset()
              }}
            >
              <Field
                name="body"
                type="textarea"
                label={t("New synthetic reply", "ক্রেতার কাল্পনিক উত্তর")}
              />
              <Btn>{t("Add reply", "উত্তর যোগ করুন")}</Btn>
            </Form>
            <small>
              {t(
                "Processing considers up to three recent buyer messages. Resolve conflicting details manually.",
                "বিশ্লেষণে ক্রেতার শেষ তিনটি বার্তা দেখা হয়।",
              )}
            </small>
          </details>
        )}
        {o && <Go href={"/app/orders#" + o.id}>{o.id}</Go>}
        {x.missing.length > 0 && (
          <p className="warn">{x.missing.map((m) => t(m, words[m] || m)).join(" · ")}</p>
        )}
        {x.run && <Trace id={x.run} />}
      </Card>
      {!closed && x.status !== "Blocked" && (
        <Card title={t("Review proposal", "প্রস্তাব যাচাই")}>
          {x.status === "Reply" && (
            <p>
              {t(
                "Reply only · saved in this tab. No order or payment will be created.",
                "শুধু এই ট্যাবে উত্তর রাখা হবে। কোনো অর্ডার বা পেমেন্ট তৈরি হবে না।",
              )}
            </p>
          )}
          {x.missing.includes("Payment review") && (
            <Go href="/app/payments">{t("Review payments", "পেমেন্ট যাচাই")}</Go>
          )}
          {x.missing.includes("Order review") && (
            <Go href="/app/orders">{t("Review orders", "অর্ডার যাচাই")}</Go>
          )}
          {x.quote && <QuoteBox q={x.quote} f={d} />}
          {x.reply && (
            <div className="record">
              <p>{x.reply}</p>
              {x.status !== "Reply" && <Copy text={x.reply} />}
            </div>
          )}
          <details open={!x.quote && x.status !== "Reply"}>
            <summary>
              {x.status === "Reply"
                ? t("Prepare order manually", "নিজে অর্ডার তৈরি করুন")
                : t("Edit & reprice", "সম্পাদনা ও মূল্য নির্ধারণ")}
            </summary>
            <Form
              key={rev}
              save={(v) =>
                send({
                  type: "Edit",
                  id,
                  rev,
                  draft: { ...v, discount: +v.discount, qty: +v.qty } as Fields,
                })
              }
            >
              <div className="two">
                <Field
                  name="sku"
                  label={t("Variant", "ভ্যারিয়েন্ট")}
                  choices={["", ...s.products.filter((p) => !p.archive).map((p) => p.sku)]}
                  value={d.sku}
                />
                <Field name="qty" label={t("Quantity", "পরিমাণ")} value={d.qty} type="number" min={1} />
                <Field name="area" label={t("Delivery area", "ঠিকানা")} value={d.area} />
                <Field name="zone" label={t("Zone", "অঞ্চল")} choices={["", ...zones]} value={d.zone} />
                <Field
                  name="method"
                  label={t("Payment", "পেমেন্ট")}
                  choices={["", ...s.settings.methods]}
                  value={d.method}
                />
                <Field
                  name="discount"
                  type="number"
                  label={t("Discount", "ছাড়")}
                  value={d.discount || 0}
                />
                <Field
                  name="referral"
                  label={t("Referral (optional)", "রেফারেল")}
                  optional
                  value={d.referral}
                />
              </div>
              <Btn>{t("Validate draft", "খসড়া যাচাই")}</Btn>
            </Form>
          </details>
          <details>
            <summary>{t("Ask for clarification", "তথ্য চেয়ে খসড়া")}</summary>
            <Form save={(v) => send({ type: "Clarify", id, rev, body: v.body })}>
              <Field
                key={rev}
                label="Seller reply • simulation"
                name="body"
                type="textarea"
                value={x.reply}
              />
              <Btn>{t("Save clarification", "প্রশ্ন সংরক্ষণ করুন")}</Btn>
            </Form>
          </details>
          <div className="actions">
            <DraftActions thread={x} />
          </div>
        </Card>
      )}
      {x.status === "Blocked" && <DraftActions thread={x} />}
      <Card title={t("Related memory", "সংশ্লিষ্ট তথ্য")}>
        {sources.map((a) => (
          <p key={a.id}>
            {a.id} v{a.v} · {a.body}
          </p>
        ))}
        {s.threads
          .filter((y) => y.customer === x.customer && y.id !== id)
          .slice(0, 3)
          .map((y) => (
            <p key={y.id}>
              {y.id} · {y.status} · {y.messages[0].body}
            </p>
          ))}
        <Go href="/app/knowledge">{t("Knowledge base", "জ্ঞানভান্ডার")}</Go>
      </Card>
    </div>
  )
}
export function Inbox() {
  const { s, send, t } = useShop(),
    [q, find] = useState(""),
    [filter, set] = useState("All"),
    [id, pick] = useSelected(s.threads[0]?.id),
    [compose, show] = useState(false),
    [sample, setSample] = useState("")
  const rows = s.threads.filter(
    (x) =>
      (filter === "All" ||
        x.channel === filter ||
        x.status === filter ||
        (filter === "Unread" && x.unread)) &&
      contains(q, buyer(s, x.customer), x.id, ...x.messages.map((m) => m.body)),
  )
  const x = rows.find((x) => x.id === id) || rows[0]
  return (
    <>
      <Heading
        title={t("Inbox", "ইনবক্স")}
        sub={t(
          "Synthetic conversations · no messages leave this tab.",
          "কাল্পনিক বার্তা · বাইরে পাঠানো হয় না।",
        )}
      >
        <Btn onClick={() => show(!compose)}>
          <Plus size={17} />
          {t("New message", "নতুন বার্তা")}
        </Btn>
      </Heading>
      {compose && (
        <Card title={t("Add a buyer message", "ক্রেতার বার্তা যোগ করুন")}>
          <Form
            save={(v) => {
              const key = "MSG-" + s.seq
              if (
                send({
                  type: "Message",
                  id: key,
                  customer: v.customer,
                  body: v.body,
                  channel: v.channel as Thread["channel"],
                }).ok
              ) {
                pick(key)
                show(false)
                setSample("")
                find("")
                set("All")
              }
            }}
          >
            <div className="two">
              <Field name="customer" label={t("Fictional name", "কাল্পনিক নাম")} />
              <Field name="channel" choices={channels} label={t("Channel", "চ্যানেল")} />
            </div>
            <div className="row">
              <Btn kind="soft" onClick={() => setSample("নীল লিনেন ড্রেস এম সাইজের দাম কত? স্টক আছে?")}>
                {t("Try a price question", "দামের প্রশ্ন দেখুন")}
              </Btn>
              <Btn
                kind="soft"
                onClick={() => setSample("K16-L 1 pc Sylhet delivery fee? COD available?")}
              >
                {t("Try a delivery question", "ডেলিভারির প্রশ্ন দেখুন")}
              </Btn>
            </div>
            <Field
              key={sample}
              value={sample}
              label={t("Message", "বার্তা")}
              name="body"
              type="textarea"
            />
            <Btn>{t("Add to inbox", "ইনবক্সে যোগ করুন")}</Btn>
          </Form>
        </Card>
      )}
      <div className="split">
        <Card>
          <Query value={q} set={find} placeholder={t("Search inbox", "খুঁজুন")} />
          <div className="entry">
            <Filter
              values={["All", "Unread", "Review", "Reply", "Answered", "Clarification", ...channels]}
              value={filter}
              set={set}
            />
          </div>
          <div className="list">
            {rows.map((y) => (
              <button
                key={y.id}
                onClick={() => pick(y.id)}
                className={"pick " + (y === x ? "chosen" : "")}
              >
                <div className="between">
                  <b>
                    {y.unread ? "● " : ""}
                    {buyer(s, y.customer)}
                  </b>
                  <Status value={y.status} />
                </div>
                <p>{y.messages.at(-1)?.body}</p>
                <small>
                  {t(y.channel, words[y.channel] || y.channel)} · {stamp(y.messages.at(-1)!.at)}
                </small>
              </button>
            ))}
            {!rows.length && <Empty />}
          </div>
        </Card>
        {x && <Draft key={x.id} x={x} />}
      </div>
    </>
  )
}
