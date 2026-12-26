import { useState } from "react"
import { Truck } from "lucide-react"
import { dateKey, ledger, match, reserved, shipment } from "../lib/commerce"
import { modes, type Order, type Payment } from "../lib/model"
import {
  Btn,
  Card,
  Copy,
  words,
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
  Stock,
  stamp,
  useShop,
} from "./ui"
import { buyer, contains, Filter, useSelected } from "./sales"
export function Transition({ o }: { o: Order }) {
  const { t, send } = useShop(),
    { id, rev, stage } = o
  const move = (
    type:
      "Cancel" | "Pack" | "Ready" | "Deliver" | "Fail" | "Request return" | "Restock" | "Deny return",
    label: string,
    kind = "",
  ) => (
    <Btn kind={kind} onClick={() => send({ type, id, rev })}>
      {label}
    </Btn>
  )
  return (
    <div className="stack compact">
      {stage === "Ready" && (
        <Form save={(v) => send({ type: "Dispatch", id, rev, courier: v.courier })}>
          <Field
            name="courier"
            label={t("Simulated courier", "কাল্পনিক কুরিয়ার")}
            choices={["Banik Parcel", "Dhaka Express", "Seller delivery"]}
          />
          <Btn>
            <Truck size={16} />
            {t("Dispatch", "পাঠান")}
          </Btn>
        </Form>
      )}
      <div className="row">
        {stage === "Confirmed" && move("Pack", t("Start packing", "প্যাকিং শুরু"))}
        {stage === "Processing" && move("Ready", t("Mark ready", "প্রস্তুত"))}
        {reserved(o) && move("Cancel", t("Cancel order", "বাতিল করুন"), "outline")}
        {stage === "Shipped" && (
          <>
            {move("Deliver", t("Mark delivered", "পৌঁছেছে"))}
            {move("Fail", t("Failed delivery", "ব্যর্থ ডেলিভারি"), "outline")}
          </>
        )}
        {["Delivered", "Failed"].includes(stage) &&
          (o.returnRequest ? (
            <>
              {move("Restock", t("Approve return & restock", "ফেরত অনুমোদন"))}
              {move("Deny return", t("Deny return", "ফেরত বাতিল"), "outline")}
            </>
          ) : (
            move("Request return", t("Request return", "ফেরতের আবেদন"), "outline")
          ))}
      </div>
    </div>
  )
}
export function OrderDetail({ o }: { o: Order }) {
  const { s, money, t } = useShop(),
    l = ledger(s, o)
  const update = [
    t("Order", "অর্ডার") + " " + o.id,
    t(o.stage, words[o.stage]),
    o.items.sku + " × " + o.items.qty,
    t("Payment", "পেমেন্ট") + " " + t(l.status, words[l.status] || l.status),
    t("Balance", "বাকি") + " " + money(l.due, o.quote.currency),
    o.courier ? t("Simulated tracking", "কাল্পনিক ট্র্যাকিং") + " SIM-" + o.id : "",
  ]
    .filter(Boolean)
    .join(" · ")
  return (
    <div className="stack">
      <Card>
        <div className="between">
          <h2>
            {o.id} · {buyer(s, o.customer)}
          </h2>
          <Status value={o.stage} />
        </div>
        <small>
          {stamp(o.at)} · {o.quote.currency} · {o.items.zone}
        </small>
        <QuoteBox q={o.quote} f={o.items} />
        <Line label={t("Payment", "পেমেন্ট")}>
          <Status value={l.status} />
        </Line>
        <Line label={t("Verified cash", "যাচাইকৃত আদায়")}>{money(l.net, o.quote.currency)}</Line>
        <Line label={t("Balance", "বাকি")}>{money(l.due, o.quote.currency)}</Line>
        <Line label={t("Shipment", "ডেলিভারি")}>
          <Status value={shipment(o)} />
        </Line>
        {o.courier && (
          <p>
            {o.courier} · SIM-{o.id} · simulated
          </p>
        )}
        {l.net < o.quote.deposit && reserved(o) && (
          <p className="warn">
            {t("Dispatch needs a verified deposit of", "পাঠানোর আগে যাচাই করা অগ্রিম প্রয়োজন")}{" "}
            {money(o.quote.deposit, o.quote.currency)}.
          </p>
        )}
        <Stock sku={o.items.sku} />
        <Transition o={o} />
        <details>
          <summary>{t("Customer update draft", "ক্রেতার জন্য আপডেট")}</summary>
          <p>{update}</p>
          <Copy text={update} />
        </details>
        <div className="row actions">
          <Go href={"/app/payments#" + o.id}>{t("Payments", "পেমেন্ট")}</Go>
          <Go href={"/app/inbox#" + o.thread}>{t("Conversation", "বার্তা")}</Go>
          <Go href={"/app/support#" + o.id}>{t("Support", "সহায়তা")}</Go>
        </div>
      </Card>
      <Card title={t("Order timeline", "অর্ডার ইতিহাস")}>
        <Events id={o.id} limit={40} />
      </Card>
    </div>
  )
}
export function Orders() {
  const { s, t, money } = useShop(),
    [id, pick] = useSelected(s.orders[0]?.id),
    [q, find] = useState(""),
    [filter, set] = useState("All")
  const rows = s.orders.filter(
    (o) =>
      (filter === "All" || filter === o.stage) &&
      contains(q, o.id, o.items.sku, buyer(s, o.customer), o.items.area),
  )
  const o = rows.find((o) => o.id === id) || rows[0]
  return (
    <>
      <Heading
        title={t("Orders", "অর্ডার")}
        sub={t(
          "Every confirmed order keeps its original quote.",
          "অনুমোদনের পর পণ্যের মূল্য অপরিবর্তিত থাকে।",
        )}
      >
        <Go href="/app/inbox" kind="">
          {t("Create from inbox", "ইনবক্স থেকে তৈরি")}
        </Go>
      </Heading>
      <div className="split">
        <Card>
          <Query
            value={q}
            set={find}
            placeholder={t("Order, buyer, SKU or area", "অর্ডার, ক্রেতা বা অঞ্চল")}
          />
          <div className="entry">
            <Filter
              value={filter}
              set={set}
              values={["All", ...new Set(s.orders.map((o) => o.stage))]}
            />
          </div>
          <div className="list">
            {rows.map((x) => (
              <button
                key={x.id}
                onClick={() => pick(x.id)}
                className={"pick " + (o === x ? "chosen" : "")}
              >
                <div className="between">
                  <b>{x.id}</b>
                  <Status value={x.stage} />
                </div>
                <p>
                  {buyer(s, x.customer)} · {x.items.sku}
                </p>
                <small>
                  {money(x.quote.total, x.quote.currency)} · {stamp(x.at)}
                </small>
              </button>
            ))}
            {!rows.length && <Empty />}
          </div>
        </Card>
        {o && <OrderDetail o={o} />}
      </div>
    </>
  )
}
export function PaymentReview({ p }: { p: Payment }) {
  const { s, send, t, money } = useShop(),
    o = s.orders.find((o) => o.id === p.order)!,
    issue = match(s, o, p),
    l = ledger(s, o)
  return (
    <div className="entry">
      <div className="between">
        <b>
          {p.refund ? t("Refund", "ফেরত") : p.method} · {money(p.amount, p.currency)}
        </b>
        <Status value={p.status} />
      </div>
      <p>
        {p.date} · {p.reference} ·{" "}
        <a className="textlink" href={"/app/orders#" + o.id}>
          {o.id}
        </a>
      </p>
      {p.status === "Pending" && (
        <>
          <p className={issue ? "warn" : "note"}>
            {issue ||
              "Order, method and currency match • " +
                (p.refund
                  ? "refundable " + money(l.net, p.currency)
                  : p.amount === l.due
                    ? "full outstanding balance"
                    : "partial payment • due " + money(l.due, p.currency))}
          </p>
          <div className="row">
            <Btn onClick={() => send({ type: "Verify", id: p.id, rev: p.rev })}>
              {p.refund ? t("Approve refund", "ফেরত অনুমোদন") : t("Approve match", "পেমেন্ট অনুমোদন")}
            </Btn>
            <Btn kind="outline" onClick={() => send({ type: "Decline", id: p.id, rev: p.rev })}>
              {t("Reject", "প্রত্যাখ্যান")}
            </Btn>
          </div>
        </>
      )}
    </div>
  )
}
export function Payments() {
  const { s, send, t, money } = useShop(),
    [id, pick] = useSelected(s.orders[0]?.id),
    [filter, set] = useState("All"),
    [q, find] = useState("")
  const o = s.orders.find((o) => o.id === id) || s.orders[0],
    l = ledger(s, o)
  const rows = s.payments.filter(
    (x) =>
      contains(q, x.order, x.reference, x.method) &&
      (filter === "All" ||
        filter === x.status ||
        (filter === "This order" && x.order === o.id) ||
        (filter === "Refunds" && x.refund)),
  )
  return (
    <>
      <Heading
        title={t("Payments", "পেমেন্ট")}
        sub={t(
          "Synthetic claims only. Never enter a PIN or OTP. No funds move.",
          "শুধু কাল্পনিক তথ্য। পিন বা ওটিপি দেবেন না। কোনো টাকা পাঠানো হয় না।",
        )}
      />
      <div className="cols">
        <Card title={t("Record a claim", "পেমেন্ট দাবি যোগ করুন")}>
          <div className="stack">
            <label>
              {t("Order", "অর্ডার")}
              <select value={o.id} onChange={(e) => pick(e.target.value)}>
                {s.orders.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.id} · {buyer(s, x.customer)} · {x.items.method}
                  </option>
                ))}
              </select>
            </label>
            <div>
              <Line label={t("Order total", "অর্ডার মোট")}>{money(o.quote.total, o.quote.currency)}</Line>
              <Line label={t("Verified net", "নিট যাচাইকৃত")}>{money(l.net, o.quote.currency)}</Line>
              <Line label={t("Outstanding", "বাকি")}>{money(l.due, o.quote.currency)}</Line>
            </div>
            <Form
              key={o.id + ":" + o.rev}
              save={(v, form) => {
                const success = send({
                  type: v.type === "Refund" ? "Refund" : "Claim payment",
                  id: o.id,
                  rev: o.rev,
                  method: v.method as Payment["method"],
                  amount: +v.amount,
                  reference: v.reference,
                  currency: v.currency.toUpperCase(),
                  date: v.date,
                })
                if (success.ok) {
                  form.reset()
                  find("")
                  set("This order")
                }
              }}
            >
              <div className="two">
                <Field
                  name="type"
                  label={t("Type", "ধরন")}
                  choices={["Payment", "Refund"]}
                  value={l.due ? "Payment" : "Refund"}
                />
                <Field
                  name="method"
                  label={t("Method", "মাধ্যম")}
                  choices={modes}
                  value={o.items.method}
                />
                <Field
                  name="amount"
                  label={t("Amount", "পরিমাণ")}
                  type="number"
                  min={1}
                  value={l.due || l.net}
                />
                <Field name="currency" label={t("Currency", "মুদ্রা")} value={o.quote.currency} />
                <Field name="reference" label={t("Synthetic reference", "কাল্পনিক রেফারেন্স")} />
                <Field name="date" label={t("Date", "তারিখ")} type="date" value={dateKey(Date.now())} />
              </div>
              <Btn>{t("Submit for review", "যাচাইয়ের জন্য জমা")}</Btn>
            </Form>
            <Go href={"/app/orders#" + o.id}>{o.id}</Go>
          </div>
        </Card>
        <Card title={t("Reconciliation", "পেমেন্ট যাচাই")}>
          <Query
            value={q}
            set={find}
            placeholder={t("Reference, order or method", "রেফারেন্স, অর্ডার বা পদ্ধতি")}
          />
          <div className="entry">
            <Filter
              values={["All", "This order", "Pending", "Approved", "Rejected", "Expired", "Refunds"]}
              value={filter}
              set={set}
            />
          </div>
          {!rows.length && <Empty />}
          {rows.map((p) => (
            <PaymentReview key={p.id} p={p} />
          ))}
        </Card>
      </div>
    </>
  )
}
export function Fulfillment() {
  const { s, t, money } = useShop(),
    [q, find] = useState("")
  return (
    <>
      <Heading
        title={t("Fulfillment", "ডেলিভারি")}
        sub={t("Shipment tracking and couriers are simulated.", "কুরিয়ার ও ট্র্যাকিং কাল্পনিক।")}
      >
        <Go href="/app/policies">{t("Zone rates", "অঞ্চলের ফি")}</Go>
      </Heading>
      <div className="stack">
        <Query
          value={q}
          set={find}
          placeholder={t("Find order, SKU or area", "অর্ডার, SKU বা এলাকা খুঁজুন")}
        />
        <div className="grid3">
          {["Pending", "Packing", "Ready", "Shipped", "Delivered", "Failed", "Returned"].map((stage) => {
            const rows = s.orders.filter(
              (o) => shipment(o) === stage && contains(q, o.id, o.items.sku, o.items.area),
            )
            return (
              <Card key={stage}>
                <div className="between">
                  <Status value={stage} />
                  <b>{rows.length}</b>
                </div>
                {rows.map((o) => (
                  <div key={o.id} className="entry">
                    <a className="textlink" href={"/app/orders#" + o.id}>
                      {o.id}
                    </a>{" "}
                    · {o.items.area}
                    <p>
                      {o.items.sku} × {o.items.qty} · {o.items.method} ·{" "}
                      {money(ledger(s, o).due, o.quote.currency)} due
                    </p>
                    <small>
                      {o.courier
                        ? "SIM-" + o.id + " · " + o.courier
                        : o.items.zone + " · fee " + money(o.quote.fee, o.quote.currency)}
                    </small>
                    {reserved(o) && ledger(s, o).net < o.quote.deposit && (
                      <p className="warn">{t("Deposit pending", "অগ্রিম বাকি")}</p>
                    )}
                    <Transition o={o} />
                  </div>
                ))}
                {!rows.length && <Empty>{t("No shipments", "কোনো চালান নেই")}</Empty>}
              </Card>
            )
          })}
        </div>
      </div>
    </>
  )
}
