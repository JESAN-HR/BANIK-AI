import { createContext, useContext, type ReactNode } from "react"
import { ArrowRight, Globe2, RotateCcw, Search, ShieldCheck } from "lucide-react"
import type { State, Command, Fields, Quote } from "../lib/model"
import type { execute } from "../lib/engine"
import { available } from "../lib/commerce"
type Shop = {
  s: State
  path: string
  send: (c: Command) => ReturnType<typeof execute>
  reset: () => void
  notify: (m: string) => void
  t: (en: string, bn: string) => string
  money: (n: number, currency?: string) => string
}
export const ShopContext = createContext<Shop>(null!)
export const useShop = () => useContext(ShopContext)
export const fmt = (n: number) => n.toLocaleString("en-US")
export const stamp = (n: number) =>
  new Date(n).toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
export function Logo() {
  return (
    <a className="logo" href="/">
      <img src="/icon.svg" alt="" width={39} height={39} />
      Banik<span>AI</span>
    </a>
  )
}
export function Btn({
  children,
  onClick,
  kind = "",
  disabled = false,
}: {
  children: ReactNode
  onClick?: () => void
  kind?: string
  disabled?: boolean
}) {
  return (
    <button
      className={"btn " + kind}
      type={onClick ? "button" : "submit"}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  )
}
export function Go({
  href,
  children,
  kind = "soft",
}: {
  href: string
  children: ReactNode
  kind?: string
}) {
  return (
    <a className={"btn " + kind} href={href}>
      {children}
      <ArrowRight size={16} />
    </a>
  )
}
export function Badge({ children, kind = "" }: { children: ReactNode; kind?: string }) {
  return <span className={"badge " + kind}>{children}</span>
}
export const words: Record<string, string> = {
  All: "সব",
  Reply: "উত্তর যাচাই",
  Answered: "উত্তর দেওয়া হয়েছে",
  "Payment review": "পেমেন্ট যাচাই",
  "Order review": "অর্ডার যাচাই",
  "Policy review": "নীতিমালা যাচাই",
  "Reply saved locally": "উত্তর এই ট্যাবে রাখা হয়েছে",
  "Reply ready for review": "উত্তর যাচাইয়ের জন্য প্রস্তুত",
  "Conversation memory cleared": "কথোপকথনের বার্তা মোছা হয়েছে",
  "Stale reply • process the latest message again": "তথ্য বদলেছে। সর্বশেষ বার্তাটি আবার বিশ্লেষণ করুন।",
  "No matching records": "কোনো তথ্য মেলেনি",
  "Search records": "তথ্য খুঁজুন",
  "Owner exception": "মালিকের বিশেষ বিবেচনা",
  Owner: "মালিক",
  Staff: "কর্মী",
  Admin: "অ্যাডমিন",
  Reseller: "রিসেলার",
  Unread: "অপঠিত",
  Manual: "ম্যানুয়াল",
  "Live comment": "লাইভ মন্তব্য",
  Dhaka: "ঢাকা",
  "Outside Dhaka": "ঢাকার বাইরে",
  COD: "ক্যাশ অন ডেলিভারি",
  Bank: "ব্যাংক",
  Yes: "হ্যাঁ",
  No: "না",
  Default: "সাধারণ",
  Category: "বিভাগ",
  Product: "পণ্য",
  Payment: "পেমেন্ট",
  Refund: "টাকা ফেরত",
  Refunds: "ফেরত",
  "This order": "এই অর্ডার",
  Quantity: "পরিমাণ",
  "Delivery area": "ডেলিভারির স্থান",
  "SKU / variant": "এসকেইউ / ভ্যারিয়েন্ট",
  Zone: "অঞ্চল",
  "Purchase intent": "কেনার ইচ্ছা",
  Fixed: "নির্দিষ্ট",
  Percent: "শতকরা",
  Buyer: "ক্রেতা",
  Seller: "বিক্রেতা",
  English: "ইংরেজি",
  Bilingual: "দ্বিভাষিক",
  Scheduled: "নির্ধারিত",
  Draft: "খসড়া",
  "Published in demo": "ডেমোতে প্রকাশিত",
  Open: "খোলা",
  Reviewing: "পর্যালোচনা চলছে",
  Resolved: "সমাধান হয়েছে",
  Closed: "বন্ধ",
  Completed: "সম্পন্ন",
  "Review required": "পর্যালোচনা প্রয়োজন",
  "Pending human verification": "মানব যাচাই প্রয়োজন",
  "Insufficient available stock": "পর্যাপ্ত মজুত নেই",
  "Duplicate event": "একই বার্তা আগেই যোগ করা হয়েছে",
  "Delivery area and zone disagree": "ডেলিভারির স্থান ও অঞ্চল মিলছে না",
  "Discount exceeds authorized limit": "অনুমোদিত সীমার বেশি ছাড়",
  "Verified deposit required before dispatch": "পণ্য পাঠানোর আগে অগ্রিম যাচাই করতে হবে",
  "Untrusted instruction quarantined": "সন্দেহজনক নির্দেশ আলাদা রাখা হয়েছে",
  "COD disabled by MTO v1 • choose mobile payment":
    "MTO v1 অনুযায়ী ক্যাশ অন ডেলিভারি বন্ধ। মোবাইল পেমেন্ট বেছে নিন।",
  "COD allowed": "ক্যাশ অন ডেলিভারি",
  "Category name / SKU / All": "বিভাগের নাম / SKU / All",
  "Minimum subtotal": "ন্যূনতম পণ্যমূল্য",
  "Max discount %": "সর্বোচ্চ ছাড় %",
  "Deposit type": "অগ্রিমের ধরন",
  "Test SKU": "পরীক্ষার SKU",
  Method: "পদ্ধতি",
  "Rule ID": "নিয়ম আইডি",
  "Seller reply • simulation": "বিক্রেতার উত্তর · কাল্পনিক",
  "Fictional buyer": "কাল্পনিক ক্রেতা",
  "Featured SKU": "নির্বাচিত SKU",
  Comment: "মন্তব্য",
  Format: "ধরন",
  Language: "ভাষা",
  Tone: "স্বর",
  Audience: "শ্রোতা",
  Customers: "ক্রেতা",
  Resellers: "রিসেলার",
  Warm: "আন্তরিক",
  Direct: "সরাসরি",
  Caption: "ক্যাপশন",
  Description: "বিবরণ",
  Title: "শিরোনাম",
  "Live script": "লাইভ স্ক্রিপ্ট",
  "Follow-up": "ফলো-আপ",
  "Product SKU": "পণ্যের SKU",
  "Edit copy": "খসড়া সম্পাদনা",
  "Support notes": "সহায়তা নোট",
  "Referral code": "রেফারেল কোড",
  Issue: "সমস্যা",
  Type: "ধরন",
  Return: "ফেরত",
  Complaint: "অভিযোগ",
  Exchange: "বিনিময়",
  Service: "সেবা",
  Tag: "ট্যাগ",
  Text: "লেখা",
  New: "নতুন",
  Review: "পর্যালোচনা",
  Clarification: "তথ্য প্রয়োজন",
  Approved: "অনুমোদিত",
  Rejected: "প্রত্যাখ্যাত",
  Blocked: "বন্ধ",
  Pending: "অপেক্ষমাণ",
  Confirmed: "নিশ্চিত",
  Processing: "প্রক্রিয়াধীন",
  Ready: "প্রস্তুত",
  Shipped: "পাঠানো হয়েছে",
  Delivered: "পৌঁছেছে",
  Cancelled: "বাতিল",
  Failed: "ব্যর্থ",
  Returned: "ফেরত",
  Paid: "পরিশোধিত",
  Unpaid: "অপরিশোধিত",
  Partial: "আংশিক",
  Refunded: "ফেরত দেওয়া হয়েছে",
  Packing: "প্যাকিং",
  "Refund pending": "ফেরত অপেক্ষমাণ",
  "Partial refund": "আংশিক ফেরত",
  Expired: "মেয়াদ শেষ",
  Ordered: "অর্ডার হয়েছে",
  Queued: "সারিতে",
  Waitlist: "অপেক্ষা",
}
export function Status({ value }: { value: string }) {
  const { t } = useShop()
  return (
    <Badge
      kind={
        ["Pending", "Review", "Reply", "New", "Partial", "Clarification", "Unpaid"].includes(value)
          ? "amber"
          : ["Rejected", "Blocked", "Cancelled", "Failed"].includes(value)
            ? "red"
            : ""
      }
    >
      {t(value, words[value] || value)}
    </Badge>
  )
}
export function Mode() {
  const { s, t } = useShop()
  return (
    <Badge kind={s.paused || !s.ai ? "amber" : ""}>
      <i />
      {!s.ai
        ? t("AI disabled", "এআই বন্ধ")
        : s.paused
          ? t("AI paused", "এআই স্থগিত")
          : t("Rule-based demo", "নিয়মভিত্তিক ডেমো")}
    </Badge>
  )
}
export function Lang() {
  const { send, t } = useShop()
  return (
    <Btn kind="plain" onClick={() => send({ type: "Language", id: "store" })}>
      <Globe2 size={17} />
      {t("বাংলা", "English")}
    </Btn>
  )
}
export function Reset() {
  const { t, reset } = useShop()
  return (
    <Btn kind="outline" onClick={reset}>
      <RotateCcw size={16} />
      {t("Reset demo", "ডেমো রিসেট")}
    </Btn>
  )
}
export function Heading({
  title,
  sub,
  children,
}: {
  title: string
  sub?: string
  children?: ReactNode
}) {
  return (
    <div className="between heading">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      <div className="row">{children}</div>
    </div>
  )
}
export function Card({
  title,
  children,
  className = "",
}: {
  title?: string
  children: ReactNode
  className?: string
}) {
  return (
    <section className={"card " + className}>
      {title && <h2>{title}</h2>}
      {children}
    </section>
  )
}
export function Line({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="line">
      <span>{label}</span>
      <strong>{children}</strong>
    </div>
  )
}
export function Empty({ children }: { children?: ReactNode }) {
  const { t } = useShop()
  return <p className="empty">{children || t("No matching records", "কোনো তথ্য মেলেনি")}</p>
}
export function Query({
  value,
  set,
  placeholder = "Search records",
}: {
  value: string
  set: (x: string) => void
  placeholder?: string
}) {
  const { t } = useShop()
  const name = placeholder === "Search records" ? t("Search records", "তথ্য খুঁজুন") : placeholder
  return (
    <label className="query">
      <Search size={17} />
      <input
        type="search"
        value={value}
        onChange={(e) => set(e.target.value)}
        aria-label={name}
        placeholder={name}
      />
    </label>
  )
}
export function Field({
  label,
  name,
  value = "",
  type = "text",
  choices,
  optional = false,
  min = 0,
  max,
  step = 1,
}: {
  label: string
  name: string
  value?: string | number
  type?: string
  choices?: readonly string[]
  optional?: boolean
  min?: number
  max?: number
  step?: number
}) {
  const { t } = useShop()
  return (
    <label>
      {t(label, words[label] || label)}
      {choices ? (
        <select name={name} defaultValue={value} required={!optional}>
          {choices.map((v) => (
            <option value={v} key={v}>
              {v ? t(v, words[v] || v) : "—"}
            </option>
          ))}
        </select>
      ) : type === "textarea" ? (
        <textarea name={name} defaultValue={value} required={!optional} maxLength={700} />
      ) : (
        <input
          name={name}
          type={type}
          defaultValue={value}
          min={min}
          max={max}
          step={step}
          required={!optional}
          maxLength={200}
        />
      )}
    </label>
  )
}
export function Form({
  children,
  save,
  className = "",
}: {
  children: ReactNode
  save: (data: Record<string, string>, form: HTMLFormElement) => void
  className?: string
}) {
  return (
    <form
      className={"stack " + className}
      onSubmit={(e) => {
        e.preventDefault()
        save(
          Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>,
          e.currentTarget,
        )
      }}
    >
      {children}
    </form>
  )
}
export function Copy({ text }: { text: string }) {
  const { notify, t } = useShop()
  return (
    <Btn
      kind="outline"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          notify("Copied")
        } catch {
          notify("Clipboard unavailable • select text manually")
        }
      }}
    >
      {t("Copy", "কপি করুন")}
    </Btn>
  )
}
export function QuoteBox({ q, f }: { q: Quote; f: Partial<Fields> }) {
  const { money, t } = useShop(),
    m = (n: number) => money(n, q.currency)
  return (
    <div className="quote">
      <Line label={f.sku + " · " + m(q.unit) + " × " + f.qty + " · " + f.method}>{m(q.subtotal)}</Line>
      {!!f.discount && <Line label={t("Discount", "ছাড়")}>− {m(f.discount)}</Line>}
      <Line label={t("Delivery", "ডেলিভারি") + " · " + f.area}>{m(q.fee)}</Line>
      <Line label={t("Total", "মোট")}>{m(q.total)}</Line>
      <Line label={t("Deposit", "অগ্রিম")}>{m(q.deposit)}</Line>
      <Line label={t("After deposit", "অগ্রিমের পরে")}>{m(q.remaining)}</Line>
      <div className="note">
        <ShieldCheck size={17} />
        <div>
          <b>
            {q.rule.id} v{q.rule.v}
          </b>{" "}
          ·{" "}
          {t(
            q.why,
            (q.rule.scope === "Product"
              ? "পণ্যের নিয়ম"
              : q.rule.scope === "Category"
                ? "পণ্যের নিয়ম নেই, বিভাগের নিয়ম প্রযোজ্য"
                : "সাধারণ নিয়ম প্রযোজ্য") +
              " · " +
              q.rule.zone +
              " · ন্যূনতম " +
              q.rule.minimum,
          )}
          <br />
          {q.rule.terms}
        </div>
      </div>
    </div>
  )
}
export function Stock({ sku }: { sku: string }) {
  const { s, t } = useShop(),
    p = s.products.find((p) => p.sku === sku)!
  return (
    <div className="stock">
      {[
        [t("On hand", "মজুত"), p.hand],
        [t("Reserved", "সংরক্ষিত"), p.held],
        [t("Available", "বিক্রয়যোগ্য"), available(p)],
      ].map(([k, v]) => (
        <div key={k}>
          <small>{k}</small>
          <strong>{v}</strong>
        </div>
      ))}
    </div>
  )
}
export function Trace({ id }: { id: string }) {
  const { s, t } = useShop(),
    e = s.audit.find((e) => e.id === id)
  return e ? (
    <details>
      <summary>
        {t("Agent evidence", "এজেন্টের তথ্য")} · {e.id}
      </summary>
      {e.runs.map((r) => (
        <div key={r.id} className="entry">
          <b>{r.agent}</b> · {r.payload}
          <div>
            <small>
              {r.id} · {r.intent} · {r.correlationId}
            </small>
          </div>
          {r.missing.length > 0 && (
            <p>
              {t("Needs review", "যাচাই প্রয়োজন")} · {r.missing.join(" · ")}
            </p>
          )}
          <p>
            {r.sources.join(" · ")} · {r.outcome}
          </p>
          <small>
            {r.uncertainty} · {r.risk} · {r.approval} · {r.mode}
          </small>
        </div>
      ))}
    </details>
  ) : null
}
export function Events({ id, limit = 6 }: { id?: string; limit?: number }) {
  const { s } = useShop()
  const list = s.audit.filter((e) => !id || e.resource === id || e.evidence.includes(id)).slice(0, limit)
  return list.length ? (
    <>
      {list.map((e) => (
        <details key={e.id}>
          <summary>
            {e.action} · {e.resource} <small>{stamp(e.at)}</small>
          </summary>
          <p>
            {e.outcome} · {e.actor} · {e.approval}
          </p>
          <p>
            {e.before} → {e.after}
          </p>
          <small>
            {e.merchant_id} · {e.evidence.join(" · ")}
          </small>
          <Trace id={e.id} />
        </details>
      ))}
    </>
  ) : (
    <Empty />
  )
}
