import { useState } from "react"
import { Plus, ShoppingBag, Shirt, Origami } from "lucide-react"
import { active, available, price } from "../lib/commerce"
import { policy, zones, type Product, type Fields, type Rule, type Quote } from "../lib/model"
import {
  Badge,
  Btn,
  Card,
  Empty,
  Events,
  Field,
  Form,
  Heading,
  Query,
  QuoteBox,
  Stock,
  stamp,
  useShop,
} from "./ui"
import { contains, useSelected } from "./sales"
export function ProductImage({ p }: { p: Product }) {
  return (
    <span className={"thumb " + p.image}>
      {p.image === "dress" ? (
        <img src="/dress.svg" alt="Blue linen dress" />
      ) : p.image === "bag" ? (
        <ShoppingBag color="#9e6927" />
      ) : p.image === "kurta" ? (
        <Shirt color="#426336" />
      ) : (
        <Origami color="#9f5261" />
      )}
    </span>
  )
}
function ProductForm({ p, done }: { p?: Product; done: (sku: string) => void }) {
  const { send, t } = useShop()
  return (
    <Form
      save={(v) => {
        const sku = p?.sku || v.sku.toUpperCase().trim()
        const value: Product = {
          sku,
          name: v.name,
          category: v.category,
          size: v.size,
          color: v.color,
          image: v.image as Product["image"],
          cost: +v.cost,
          price: +v.price,
          hand: +v.hand,
          held: p?.held || 0,
          low: +v.low,
          archive: v.archive === "Yes",
          version: (p?.version || 0) + 1,
        }
        if (send({ type: "Product", id: sku, value }).ok) done(sku)
      }}
    >
      <div className="two">
        {p ? (
          <label>
            SKU
            <input value={p.sku} readOnly />
          </label>
        ) : (
          <Field name="sku" label="SKU · A–Z, 0–9, -" />
        )}
        <Field name="name" label={t("Product", "পণ্য")} value={p?.name} />
        <Field name="category" label={t("Category", "বিভাগ")} value={p?.category} />
        <Field
          name="image"
          label={t("Catalog illustration", "ছবি")}
          choices={["dress", "kurta", "wrap", "bag"]}
          value={p?.image}
        />
        <Field name="size" label={t("Size", "সাইজ")} value={p?.size} />
        <Field name="color" label={t("Color", "রং")} value={p?.color} />
        <Field name="cost" label={t("Unit cost", "ক্রয়মূল্য")} value={p?.cost} type="number" />
        <Field name="price" label={t("Price", "দাম")} value={p?.price} type="number" min={1} />
        <Field
          name="hand"
          label={t("On hand", "মজুত")}
          value={p?.hand}
          type="number"
          min={p?.held || 0}
        />
        <Field name="low" label={t("Reorder at", "কম মজুত সীমা")} value={p?.low ?? 3} type="number" />
        {p && (
          <Field
            name="archive"
            label={t("Archive", "সংরক্ষণাগার")}
            choices={["No", "Yes"]}
            value={p.archive ? "Yes" : "No"}
          />
        )}
      </div>
      <Btn>{t("Approve & save variant", "অনুমোদন ও সংরক্ষণ")}</Btn>
    </Form>
  )
}
export function Inventory() {
  const { s, t, money } = useShop(),
    [id, pick] = useSelected(s.products[0]?.sku),
    [q, find] = useState("")
  const rows = s.products.filter((p) =>
    contains(q, p.sku, p.name, p.size, p.category, p.color, p.archive ? "archived" : "active"),
  )
  const selected = id === "new" ? undefined : rows.find((p) => p.sku === id) || rows[0]
  return (
    <>
      <Heading
        title={t("Inventory", "মজুত")}
        sub={t("Available stock excludes confirmed reservations.", "সংরক্ষিত পণ্য বিক্রয়যোগ্য মজুতে নেই।")}
      >
        <Btn onClick={() => pick("new")}>
          <Plus size={16} />
          {t("New variant", "নতুন ভ্যারিয়েন্ট")}
        </Btn>
      </Heading>
      <div className="split">
        <Card>
          <Query value={q} set={find} placeholder={t("Name, SKU or category", "নাম, SKU বা বিভাগ")} />
          <div className="list">
            {rows.map((p) => (
              <button
                className={"pick " + (selected === p ? "chosen" : "")}
                key={p.sku}
                onClick={() => pick(p.sku)}
              >
                <div className="row">
                  <ProductImage p={p} />
                  <div>
                    <b>{p.name}</b>
                    <br />
                    <small>
                      {p.sku} · {money(p.price)}
                    </small>
                  </div>
                  <Badge kind={available(p) <= p.low ? "amber" : ""}>
                    {p.archive ? "Archived" : available(p) + " free"}
                  </Badge>
                </div>
              </button>
            ))}
            {!rows.length && <Empty />}
          </div>
        </Card>
        <div className="stack">
          {(selected || id === "new") && (
            <Card title={selected?.name || t("Create variant", "নতুন ভ্যারিয়েন্ট")}>
              {selected && <Stock sku={selected.sku} />}
              <ProductForm
                key={selected ? selected.sku + ":" + selected.version + ":" + selected.hand : "new"}
                p={selected}
                done={(sku) => {
                  find("")
                  pick(sku)
                }}
              />
            </Card>
          )}
          {selected && (
            <Card title={t("Movement history", "মজুতের পরিবর্তন")}>
              <Events id={selected.sku} limit={30} />
            </Card>
          )}
        </div>
      </div>
    </>
  )
}
function RuleEditor({ r, pick }: { r?: Rule; pick: (x: string) => void }) {
  const { s, t, send } = useShop(),
    [preview, set] = useState<{ r: Rule; q?: Quote; f: Fields; error?: string }>(),
    [error, issue] = useState("")
  function test(v: Record<string, string>) {
    const candidate = policy.safeParse({
      id: r?.id || v.id.trim().toUpperCase(),
      v: (r?.v || 0) + 1,
      scope: v.scope,
      key: v.scope === "Default" ? "All" : v.key,
      zone: v.zone,
      minimum: +v.minimum,
      fee: +v.fee,
      cod: v.cod === "Yes",
      deposit: +v.deposit,
      percent: v.unit === "Percent",
      maxDiscount: +v.maxDiscount,
      days: +v.days,
      terms: v.terms,
      at: Date.now(),
    })
    if (!candidate.success) {
      issue("Check fields • " + candidate.error.issues[0].path.join("."))
      return
    }
    issue("")
    const next = candidate.data
    const f: Fields = {
      sku: v.sku,
      qty: +v.qty,
      zone: next.zone,
      area: next.zone,
      method: v.method as Fields["method"],
      discount: 0,
      referral: "",
    }
    try {
      const q = price({ ...s, rules: [...s.rules, next] }, f)
      set({ r: next, q, f })
    } catch (e) {
      set({ r: next, f, error: e instanceof Error ? e.message : "Review required" })
    }
  }
  return (
    <div onChange={() => set(undefined)}>
      <Form save={test}>
        <div className="two">
          {r ? (
            <label>
              Rule ID
              <input readOnly value={r.id} />
            </label>
          ) : (
            <Field name="id" label="Rule ID" />
          )}
          <Field
            name="scope"
            label={t("Applies to", "প্রযোজ্য")}
            choices={["Default", "Category", "Product"]}
            value={r?.scope}
          />
          <Field name="key" label="Category name / SKU / All" value={r?.key || "All"} />
          <Field name="zone" label={t("Zone", "অঞ্চল")} choices={zones} value={r?.zone} />
          <Field name="minimum" label="Minimum subtotal" type="number" value={r?.minimum ?? 0} />
          <Field
            name="fee"
            label={t("Delivery fee", "ডেলিভারি ফি")}
            type="number"
            value={r?.fee ?? 80}
          />
          <Field
            name="cod"
            label="COD allowed"
            choices={["Yes", "No"]}
            value={r?.cod === false ? "No" : "Yes"}
          />
          <Field
            name="maxDiscount"
            label="Max discount %"
            value={r?.maxDiscount ?? 0}
            type="number"
            max={100}
          />
          <Field name="deposit" type="number" label={t("Deposit", "অগ্রিম")} value={r?.deposit ?? 0} />
          <Field
            name="unit"
            label="Deposit type"
            choices={["Fixed", "Percent"]}
            value={r?.percent ? "Percent" : "Fixed"}
          />
          <Field
            name="days"
            label={t("Return window (days)", "ফেরতের সময় (দিন)")}
            value={r?.days ?? 7}
            type="number"
            max={365}
          />
        </div>
        <Field
          name="terms"
          type="textarea"
          label={t("Merchant-verified service terms", "যাচাইকৃত সেবার শর্ত")}
          value={r?.terms}
        />
        <h3>{t("Preview before publishing", "প্রকাশের আগে দেখে নিন")}</h3>
        <div className="two">
          <Field
            name="sku"
            label="Test SKU"
            choices={s.products.filter((x) => !x.archive).map((p) => p.sku)}
            value={s.products.find((p) => p.sku === r?.key || p.category === r?.key)?.sku}
          />
          <Field name="qty" type="number" min={1} label="Quantity" value={1} />
          <Field name="method" label="Method" choices={s.settings.methods} value="bKash" />
        </div>
        <Btn kind="outline">{t("Preview quote", "মূল্য যাচাই")}</Btn>
      </Form>
      {error && <p className="warn">{error}</p>}
      {preview && (
        <div className="record">
          {preview.q ? (
            <QuoteBox q={preview.q} f={preview.f} />
          ) : (
            <p className="warn">{preview.error}</p>
          )}
          <Btn
            onClick={() => {
              if (send({ type: "Policy", id: preview.r.id, value: preview.r }).ok) pick(preview.r.id)
            }}
          >
            {t("Approve", "অনুমোদন")} {preview.r.id} v{preview.r.v}
          </Btn>
        </div>
      )}
    </div>
  )
}
export function Policies() {
  const { s, t, money } = useShop(),
    rows = active(s),
    [id, pick] = useSelected(rows[0]?.id)
  const r = rows.find((x) => x.id === id)
  return (
    <>
      <Heading
        title={t("Merchant policies", "ব্যবসার নীতিমালা")}
        sub={t(
          "Product → Category → Merchant default. Zone and minimum must both match. Ties require review.",
          "পণ্য → বিভাগ → সাধারণ নিয়ম। অঞ্চল ও ন্যূনতম মূল্য দুটোই মিলতে হবে। দ্বন্দ্ব হলে যাচাই জরুরি।",
        )}
      >
        <Btn onClick={() => pick("new")}>+ {t("New rule", "নতুন নিয়ম")}</Btn>
      </Heading>
      <div className="split">
        <div className="stack">
          <Card title={t("Active rules", "সক্রিয় নিয়ম")}>
            {rows.map((x) => (
              <button
                key={x.id}
                className={"pick " + (r === x ? "chosen" : "")}
                onClick={() => pick(x.id)}
              >
                <div className="between">
                  <b>
                    {x.id} v{x.v}
                  </b>
                  <Badge>{x.scope}</Badge>
                </div>
                <p>
                  {x.zone} · {x.key}
                </p>
                <small>
                  {money(x.fee)} delivery · {x.cod ? "COD" : "Prepay"} ·{" "}
                  {x.percent ? x.deposit + "%" : money(x.deposit)} deposit
                </small>
              </button>
            ))}
          </Card>
          {r && (
            <Card title={t("Rule versions", "নিয়মের সংস্করণ")}>
              {s.rules
                .filter((x) => x.id === id)
                .reverse()
                .map((x) => (
                  <details key={x.v}>
                    <summary>
                      v{x.v} · {stamp(x.at)}
                    </summary>
                    <pre>{JSON.stringify(x, null, 2)}</pre>
                  </details>
                ))}
            </Card>
          )}
        </div>
        <Card title={r ? t("Edit ", "পরিবর্তন ") + id : t("New rule", "নতুন নিয়ম")}>
          <RuleEditor key={id + ":" + r?.v} r={r} pick={pick} />
        </Card>
      </div>
    </>
  )
}
