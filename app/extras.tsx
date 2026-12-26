import { canClear } from "../lib/replies"
import { useState } from "react"
import { active, available, ledger } from "../lib/commerce"
import {
  Badge,
  Btn,
  Card,
  Copy,
  Empty,
  Field,
  Form,
  Go,
  Heading,
  Line,
  Query,
  Status,
  stamp,
  useShop,
} from "./ui"
import { contains, useSelected } from "./sales"
import { ProductImage } from "./catalog"
export function Live() {
  const { s, send, money, t } = useShop(),
    p = s.products.find((p) => p.sku === s.featured)
  const last = s.claims.at(-1)?.session,
    claims = s.claims.filter((c) => c.session === (s.session || last)),
    orders = s.orders.filter(
      (o) => claims.some((c) => c.id === o.thread) && !["Cancelled", "Returned"].includes(o.stage),
    )
  return (
    <>
      <Heading
        title={t("Live sales", "লাইভ বিক্রয়")}
        sub={t(
          "Simulated live comments · one featured variant. Queue positions last five minutes and refresh on actions.",
          "কাল্পনিক লাইভ মন্তব্য · একটি ভ্যারিয়েন্ট। সারিতে স্থান পাঁচ মিনিট থাকে। প্রতিটি কাজের সময় সারি হালনাগাদ হয়।",
        )}
      />
      <div className="cols">
        <div className="stack">
          <Card title={s.session ? "Session " + s.session : "Start a simulated session"}>
            {s.session && p ? (
              <>
                <div className="row">
                  <ProductImage p={p} />
                  <h2>{p.name}</h2>
                  <Badge>
                    {available(p)} {t("available", "পাওয়া যাচ্ছে")}
                  </Badge>
                </div>
                <p>
                  {t("Comment code", "মন্তব্যের কোড")} · <b>Claim {p.sku.replaceAll("-", " ")}</b>
                </p>
                <Form
                  save={(v, form) => {
                    if (
                      send({ type: "Comment", id: "LC-" + s.seq, customer: v.customer, body: v.body }).ok
                    )
                      form.reset()
                  }}
                >
                  <Field name="customer" label="Fictional buyer" />
                  <Field name="body" label="Comment" value={"Claim " + p.sku.replaceAll("-", " ")} />
                  <Btn>{t("Add comment", "মন্তব্য যোগ করুন")}</Btn>
                  <Btn kind="outline" onClick={() => send({ type: "Close live", id: s.session })}>
                    {t("Close session", "লাইভ শেষ করুন")}
                  </Btn>
                </Form>
              </>
            ) : (
              <Form save={(v) => send({ type: "Launch", id: v.sku })}>
                <Field
                  name="sku"
                  choices={s.products.filter((x) => !x.archive).map((x) => x.sku)}
                  label="Featured SKU"
                />
                <Btn>{t("Launch session", "লাইভ শুরু করুন")}</Btn>
              </Form>
            )}
          </Card>
          <Card title={t("Session results", "লাইভের ফলাফল")}>
            <Line label={t("Claims", "দাবি")}>{claims.length}</Line>
            <Line label={t("Active orders", "চলমান অর্ডার")}>{orders.length}</Line>
            <Line label={t("Gross · current currency", "মোট বিক্রয় · বর্তমান মুদ্রা")}>
              {money(
                orders
                  .filter((o) => o.quote.currency === s.settings.currency)
                  .reduce((a, o) => a + o.quote.total, 0),
              )}
            </Line>
            <p>
              {t(
                "FIFO applies within the claim queue. A queue position is a soft hold. Only confirmed orders reserve physical inventory. Closing expires open positions.",
                "সারির প্রথম দাবি আগে নেওয়া হয়। শুধু নিশ্চিত অর্ডারের জন্য মজুত সংরক্ষিত হয়। লাইভ বন্ধ করলে বাকি দাবির মেয়াদ শেষ হয়।",
              )}
            </p>
          </Card>
        </div>
        <Card title={t("Claim queue", "দাবির সারি")}>
          {!claims.length && (
            <Empty>
              {t("Enter a featured code to join the queue.", "সারিতে যোগ দিতে নির্বাচিত কোড লিখুন।")}
            </Empty>
          )}
          {claims.map((c) => (
            <div key={c.id} className="entry">
              <div className="between">
                <b>{c.customer}</b>
                <Status value={c.status} />
              </div>
              <p>
                {c.sku} · {t("expires", "মেয়াদ")} {stamp(c.until)}
              </p>
              {c.status === "Queued" &&
                (s.threads.some((x) => x.id === c.id) ? (
                  <Go href={"/app/inbox#" + c.id}>{t("Complete draft", "খসড়া সম্পূর্ণ করুন")}</Go>
                ) : (
                  <Btn onClick={() => send({ type: "Queue draft", id: c.id })}>
                    {t("Prepare draft", "খসড়া তৈরি করুন")}
                  </Btn>
                ))}
              {c.status === "Ordered" && (
                <Go href={"/app/orders#" + s.orders.find((o) => o.thread === c.id)?.id}>
                  {t("View order", "অর্ডার দেখুন")}
                </Go>
              )}
            </div>
          ))}
        </Card>
      </div>
    </>
  )
}
export function Marketing() {
  const { s, t, send } = useShop()
  return (
    <>
      <Heading
        title={t("Marketing studio", "বিপণন")}
        sub={t(
          "Catalog templates only · review every edit. No post leaves this sandbox.",
          "ক্যাটালগের তথ্য দিয়ে লেখা তৈরি হয়। প্রতিটি সম্পাদনা যাচাই করুন। কোনো পোস্ট বাইরে প্রকাশ হবে না।",
        )}
      />
      <div className="cols">
        <Card title={t("Create copy", "লেখা তৈরি করুন")}>
          <Form
            save={(v) =>
              send({
                type: "Generate",
                id: v.sku,
                lang: v.lang,
                tone: v.tone,
                audience: v.audience,
                format: v.format,
                offer: +v.offer,
              })
            }
          >
            <Field
              name="sku"
              label="Product SKU"
              choices={s.products.filter((p) => !p.archive).map((p) => p.sku)}
            />
            <div className="two">
              <Field
                name="format"
                label="Format"
                choices={["Caption", "Title", "Description", "Live script", "Follow-up"]}
              />
              <Field name="lang" label="Language" choices={["Bilingual", "বাংলা", "English"]} />
              <Field name="tone" label="Tone" choices={["Warm", "Direct"]} />
              <Field name="audience" label="Audience" choices={["Customers", "Resellers"]} />
            </div>
            <Field
              label={t(
                "Approved offer % · checked against policy caps",
                "অনুমোদিত ছাড় % · নীতিমালার সীমা প্রযোজ্য",
              )}
              name="offer"
              type="number"
              value={0}
              max={100}
            />
            <Btn>{t("Generate draft", "খসড়া তৈরি করুন")}</Btn>
          </Form>
        </Card>
        <Card title={t("Saved copy", "সংরক্ষিত লেখা")}>
          {!s.campaigns.length && (
            <Empty>{t("Generate your first caption.", "প্রথম ক্যাপশন তৈরি করুন।")}</Empty>
          )}
          {s.campaigns.map((c) => (
            <div className="entry" key={c.id}>
              <Line label={c.sku}>
                <Status value={c.stage} />
              </Line>
              {c.stage === "Published in demo" ? (
                <p>{c.body}</p>
              ) : (
                <Form
                  save={(v) =>
                    send({ type: "Campaign", id: c.id, body: v.body, stage: v.stage as typeof c.stage })
                  }
                >
                  <Field name="body" label="Edit copy" value={c.body} type="textarea" />
                  <Field
                    name="stage"
                    label={t("Simulation only · no scheduler", "শুধু ডেমো · স্বয়ংক্রিয় প্রকাশ নেই")}
                    choices={["Draft", "Scheduled", "Published in demo"]}
                    value={c.stage}
                  />
                  <small>
                    {t(
                      "Verify the current price, offer and product claims. The copy checks cover common patterns only.",
                      "বর্তমান মূল্য, ছাড় ও পণ্যের বিবরণ যাচাই করুন। স্বয়ংক্রিয় পরীক্ষা শুধু কিছু পরিচিত ভুল ধরতে পারে।",
                    )}
                  </small>
                  <Btn>{t("Approve & save", "অনুমোদন ও সংরক্ষণ")}</Btn>
                </Form>
              )}
              <Copy text={c.body} />
            </div>
          ))}
        </Card>
      </div>
    </>
  )
}
export function Customers() {
  const { s, t, send, money } = useShop(),
    [q, find] = useState(""),
    [id, pick] = useSelected(s.customers[0]?.id)
  const rows = s.customers.filter((x) => contains(q, x.name, x.id, x.notes)),
    x = rows.find((x) => x.id === id) || rows[0]
  const orders = s.orders.filter((o) => o.customer === x?.id)
  function download() {
    if (
      !x ||
      !confirm(
        t(
          "Approve a synthetic profile export to this device?",
          "এই ডিভাইসে কাল্পনিক প্রোফাইল রপ্তানি করবেন?",
        ),
      )
    )
      return
    if (!send({ type: "Export", id: x.id }).ok) return
    const file = new Blob(
      [
        JSON.stringify(
          { profile: x, orders, threads: s.threads.filter((y) => y.customer === x.id) },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    )
    const a = document.createElement("a")
    a.href = URL.createObjectURL(file)
    a.download = x.id + ".json"
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  return (
    <>
      <Heading
        title={t("Customers", "ক্রেতা")}
        sub={t(
          "Synthetic profiles · notes are for order support. Marketing consent is optional.",
          "কাল্পনিক প্রোফাইল · নোটগুলো অর্ডার সহায়তার জন্য। বিপণনে সম্মতি ঐচ্ছিক।",
        )}
      />
      <div className="split">
        <Card>
          <Query value={q} set={find} />
          <div className="list">
            {rows.map((y) => (
              <button
                key={y.id}
                onClick={() => pick(y.id)}
                className={"pick " + (x === y ? "chosen" : "")}
              >
                <b>{y.name}</b> · {y.id}
                {y.deletion && (
                  <Badge kind="amber">{t("Deletion requested", "মুছে ফেলার অনুরোধ এসেছে")}</Badge>
                )}
              </button>
            ))}
            {!rows.length && <Empty />}
          </div>
        </Card>
        {x && (
          <div className="stack">
            <Card title={x.name}>
              <Form
                key={x.id + x.name}
                save={(v) => send({ type: "Profile", id: x.id, notes: v.notes, consent: !!v.consent })}
              >
                <Field name="notes" label="Support notes" optional type="textarea" value={x.notes} />
                <label className="inline">
                  <input type="checkbox" name="consent" defaultChecked={x.consent} />
                  {t("Recorded marketing consent", "বিপণনে সম্মতি দেওয়া হয়েছে")}
                </label>
                <Btn>{t("Save profile", "প্রোফাইল সংরক্ষণ")}</Btn>
              </Form>
              <div className="row actions">
                <Btn kind="outline" onClick={download}>
                  {t("Approve export", "রপ্তানি অনুমোদন")}
                </Btn>
                {x.deletion ? (
                  <Btn
                    kind="danger"
                    onClick={() => {
                      if (
                        confirm(
                          t(
                            "Anonymize profile and clear messages? Order snapshots are retained.",
                            "পরিচয় ও বার্তা মুছবেন? অর্ডারের রেকর্ড থাকবে।",
                          ),
                        )
                      )
                        send({ type: "Erase", id: x.id })
                    }}
                  >
                    {t("Approve anonymization", "পরিচয় মুছে ফেলার অনুমোদন")}
                  </Btn>
                ) : (
                  <Btn kind="outline" onClick={() => send({ type: "Delete request", id: x.id })}>
                    {t("Request deletion", "মুছে ফেলার অনুরোধ")}
                  </Btn>
                )}
              </div>
            </Card>
            <Card title={t("Order history", "অর্ডারের ইতিহাস")}>
              {!orders.length && <Empty />}
              {orders.map((o) => (
                <a key={o.id} href={"/app/orders#" + o.id}>
                  <Line label={o.id + " · " + o.stage}>{money(o.quote.total, o.quote.currency)}</Line>
                </a>
              ))}
              {s.threads
                .filter((y) => y.customer === x.id)
                .map((y) => (
                  <a key={y.id} href={"/app/inbox#" + y.id}>
                    <Line label={y.channel}>
                      {y.id} · {y.status}
                    </Line>
                  </a>
                ))}
            </Card>
          </div>
        )}
      </div>
    </>
  )
}
export function Resellers() {
  const { s, t, send, money } = useShop(),
    r = s.reseller
  return (
    <>
      <Heading
        title={t("Reseller program", "রিসেলার")}
        sub={t(
          "One fictional reseller · enter the referral code when reviewing an inbox draft.",
          "একজন কাল্পনিক রিসেলার · ইনবক্সে খসড়া যাচাইয়ের সময় রেফারেল কোড লিখুন।",
        )}
      />
      <div className="cols">
        <Card title={t("Assignment", "দায়িত্ব বণ্টন")}>
          <Form
            save={(v, form) =>
              send({
                type: "Referral",
                id: v.code.trim(),
                rate: +v.rate,
                skus: new FormData(form).getAll("sku") as string[],
              })
            }
          >
            <Field name="code" label="Referral code" value={r.code} />
            <Field
              name="rate"
              label={t("Commission % for new orders", "নতুন অর্ডারের কমিশন %")}
              type="number"
              max={100}
              value={r.rate}
            />
            <div>
              {s.products
                .filter((p) => !p.archive)
                .map((p) => (
                  <label className="inline" key={p.sku}>
                    <input
                      type="checkbox"
                      name="sku"
                      value={p.sku}
                      defaultChecked={r.skus.includes(p.sku)}
                    />
                    {p.name} · {p.sku}
                  </label>
                ))}
            </div>
            <Btn>{t("Approve assignment", "দায়িত্ব অনুমোদন")}</Btn>
          </Form>
        </Card>
        <Card title={t("Commission ledger", "কমিশনের হিসাব")}>
          <p>
            {t(
              "Fully collected and delivered orders qualify. Discounts and refunds reduce eligible item value. Payouts are simulated.",
              "ডেলিভারি ও সম্পূর্ণ মূল্য আদায়ের পর কমিশন প্রযোজ্য। ছাড় ও ফেরতের টাকা বাদ দিয়ে কমিশন হিসাব করা হয়। পরিশোধ শুধু ডেমোর জন্য।",
            )}
          </p>
          {s.orders
            .filter((o) => o.items.referral)
            .map((o) => {
              const l = ledger(s, o)
              return (
                <div key={o.id} className="entry">
                  <Line label={o.id + " · " + o.rate + "%"}>
                    {money(l.commission, o.quote.currency)}
                  </Line>
                  <p>
                    {o.stage} · {l.status} ·{" "}
                    {o.commissionPaid
                      ? l.refunded || o.stage === "Returned"
                        ? t("Payout adjustment required", "পরিশোধের হিসাব সংশোধন প্রয়োজন")
                        : t("Payout recorded", "পরিশোধ নথিভুক্ত হয়েছে")
                      : t("Not paid out", "এখনও পরিশোধ হয়নি")}
                  </p>
                  {!!l.commission && !o.commissionPaid && (
                    <Btn onClick={() => send({ type: "Payout", id: o.id, rev: o.rev })}>
                      {t("Record demo payout", "ডেমো পরিশোধ নথিভুক্ত করুন")}
                    </Btn>
                  )}
                  <Go href={"/app/orders#" + o.id}>{t("Review", "পর্যালোচনা")}</Go>
                </div>
              )
            })}
        </Card>
      </div>
    </>
  )
}
export function Support() {
  const { s, send, t } = useShop(),
    [id, pick] = useSelected(s.orders[0].id),
    o = s.orders.find((o) => o.id === id) || s.orders[0]
  return (
    <>
      <Heading
        title={t("After-sales support", "বিক্রয় পরবর্তী সহায়তা")}
        sub={t(
          "Review against the confirmed quote. Escalate exceptions to the owner.",
          "অনুমোদিত মূল্য ও শর্তের সঙ্গে মিলিয়ে দেখুন। ব্যতিক্রম হলে মালিককে জানান।",
        )}
      />
      <div className="cols">
        <Card title={t("Open a case", "নতুন অভিযোগ")}>
          <Form
            save={(v, form) => {
              if (send({ type: "Ticket", id: o.id, body: v.kind + " · " + v.body }).ok) form.reset()
            }}
          >
            <label>
              {t("Order", "অর্ডার")}
              <select value={o.id} onChange={(e) => pick(e.target.value)}>
                {s.orders.map((x) => (
                  <option key={x.id}>{x.id}</option>
                ))}
              </select>
            </label>
            <div className="note">
              {o.quote.rule.id} v{o.quote.rule.v} · {o.quote.rule.terms}
            </div>
            <Field
              name="kind"
              label="Type"
              choices={["Complaint", "Exchange", "Return", "Service", "Owner exception"]}
            />
            <Field name="body" label="Issue" type="textarea" />
            <Btn>{t("Open case", "অভিযোগ নথিভুক্ত করুন")}</Btn>
          </Form>
        </Card>
        <Card title={t("Service cases", "সেবার অনুরোধ")}>
          {!s.tickets.length && <Empty>{t("No open cases", "কোনো অভিযোগ অপেক্ষমাণ নেই")}</Empty>}
          {s.tickets.map((x) => (
            <div key={x.id} className="entry">
              <Line label={x.id + " · " + x.order}>
                <Status value={x.status} />
              </Line>
              <p>{x.body}</p>
              <small>{s.orders.find((y) => y.id === x.order)?.quote.rule.terms}</small>
              <div className="row actions">
                {x.status !== "Closed" && (
                  <Btn onClick={() => send({ type: "Case", id: x.id })}>
                    {x.status === "Open"
                      ? t("Review", "পর্যালোচনা")
                      : x.status === "Reviewing"
                        ? t("Resolve", "সমাধান করুন")
                        : t("Close", "বন্ধ করুন")}
                  </Btn>
                )}
                <Go href={"/app/orders#" + x.order}>{t("Return review", "ফেরত যাচাই")}</Go>
                <Go href={"/app/payments#" + x.order}>Refund</Go>
              </div>
            </div>
          ))}
        </Card>
      </div>
    </>
  )
}
export function Knowledge() {
  const { s, t, send } = useShop(),
    [q, find] = useState("")
  const due = s.threads.filter((x) => canClear(s, x, Date.now()))
  const entries = s.articles.filter((a) => contains(q, a.tag, a.id, a.body))
  return (
    <>
      <Heading
        title={t("Knowledge & memory", "জ্ঞানভান্ডার")}
        sub={t(
          "Keyword retrieval over merchant notes. Catalog and policy records always determine price and stock.",
          "শব্দ দিয়ে বিক্রেতার নোট খুঁজুন। ক্যাটালগ ও নীতিমালা থেকে মূল্য ও মজুত নির্ধারিত হয়।",
        )}
      />
      <div className="stack">
        <Query
          value={q}
          set={find}
          placeholder={t("Search sources, tags, policies or products", "উৎস, ট্যাগ, নীতি বা পণ্য খুঁজুন")}
        />
        <div className="cols">
          <Card title={t("Merchant notes", "বিক্রেতার নোট")}>
            <details>
              <summary>{t("Add an entry", "তথ্য যোগ করুন")}</summary>
              <Form
                save={(v, form) => {
                  if (send({ type: "Article", id: "KB-N" + s.seq, v: 1, tag: v.tag, body: v.body }).ok) {
                    form.reset()
                    find("")
                  }
                }}
              >
                <Field name="tag" label="Tag" />
                <Field name="body" type="textarea" label={t("Verified text", "যাচাই করা লেখা")} />
                <Btn>{t("Save source", "উৎস সংরক্ষণ")}</Btn>
              </Form>
            </details>
            {entries.map((a) => (
              <details key={a.id}>
                <summary>
                  {a.tag} · {a.id} v{a.v}
                </summary>
                <small>
                  {t("Updated", "হালনাগাদ")} {stamp(a.at)} ·{" "}
                  {Date.now() - a.at > s.settings.retention * 86400000
                    ? t("Review due", "পর্যালোচনার সময় হয়েছে")
                    : t("Within review interval", "এখনও পর্যালোচনার সময় হয়নি")}
                </small>
                <Form
                  save={(v) => send({ type: "Article", id: a.id, v: a.v + 1, tag: v.tag, body: v.body })}
                >
                  <Field name="tag" label="Tag" value={a.tag} />
                  <Field name="body" type="textarea" label="Text" value={a.body} />
                  <div className="row">
                    <Btn>{t("Save version", "সংস্করণ সংরক্ষণ")}</Btn>
                    <Btn
                      kind="outline"
                      onClick={() => {
                        if (confirm(t("Delete this synthetic note?", "এই কাল্পনিক নোটটি মুছবেন?")))
                          send({ type: "Forget", id: a.id })
                      }}
                    >
                      {t("Delete", "মুছুন")}
                    </Btn>
                  </div>
                </Form>
              </details>
            ))}
            {!entries.length && <Empty />}
          </Card>
          <div className="stack">
            <Card title={t("Authoritative records", "যাচাই করা তথ্য")}>
              {s.products
                .filter((p) => contains(q, p.name, p.category, p.sku))
                .map((p) => (
                  <a href={"/app/inventory#" + p.sku} key={p.sku}>
                    <Line label={p.name}>
                      {p.sku} v{p.version}
                    </Line>
                  </a>
                ))}
              {active(s)
                .filter((r) => contains(q, r.id, r.zone, r.terms, r.key))
                .map((r) => (
                  <a href={"/app/policies#" + r.id} key={r.id}>
                    <Line label={r.zone + " · " + r.key}>
                      {r.id} v{r.v}
                    </Line>
                  </a>
                ))}
            </Card>
            <Card title={t("Conversation memory", "কথোপকথনের ইতিহাস")}>
              <p>
                {t("Review closed conversations after", "বন্ধ কথোপকথন পর্যালোচনা করুন")}{" "}
                {s.settings.retention}{" "}
                {t(
                  "days. Clearing removes messages and drafts. Orders and audit history stay intact.",
                  "দিন পরে। বার্তা ও খসড়া মুছে গেলেও অর্ডার ও অডিট থাকবে।",
                )}
              </p>
              <div className="row">
                <Go href="/app/customers">{t("Profiles", "প্রোফাইল")}</Go>
                <Go href="/app/settings">{t("Review interval", "পর্যালোচনার ব্যবধান")}</Go>
              </div>
              {!due.length && (
                <Empty>
                  {t("No conversations due for review", "এখন পর্যালোচনার জন্য কোনো কথোপকথন নেই")}
                </Empty>
              )}
              {due.map((x) => (
                <div className="between record" key={x.id}>
                  <Go href={"/app/inbox#" + x.id}>{x.id}</Go>
                  {["Admin", "Owner"].includes(s.role) && (
                    <Btn
                      kind="outline"
                      onClick={() => {
                        if (
                          confirm(
                            t(
                              "Permanently clear these local messages?",
                              "এই ট্যাব থেকে বার্তাগুলো স্থায়ীভাবে মুছবেন?",
                            ) +
                              " " +
                              x.id,
                          )
                        )
                          send({ type: "Clear memory", id: x.id, rev: x.rev })
                      }}
                    >
                      {t("Clear memory", "বার্তা মুছুন")}
                    </Btn>
                  )}
                </div>
              ))}
            </Card>
          </div>
        </div>
      </div>
    </>
  )
}
