import { intent, inventory, normalize, resolvePolicy, unsafe } from "./commerce"
import { ensure, type State, type Thread } from "./model"

export function buyerContext(thread: Thread) {
  const messages = thread.messages.filter((m) => m.from === "Buyer").slice(-3)
  const latest = messages.at(-1)!.body
  return {
    latest,
    body: messages
      .map((m) => m.body)
      .join(" ")
      .slice(-700),
  }
}

export function canClear(s: State, t: Thread, now: number) {
  return (
    ["Approved", "Answered", "Rejected"].includes(t.status) &&
    t.messages[0].body !== "Removed" &&
    t.messages.at(-1)!.at <= now - s.settings.retention * 86400000
  )
}

export function removeMemory(t: Thread, at: number) {
  t.messages = [{ body: "Removed", from: "Buyer", at }]
  t.reply = ""
  t.run = ""
  t.draft = {}
  t.missing = []
  delete t.quote
  if (t.status !== "Approved") t.status = "Rejected"
  t.rev++
}

// Only structured shop records can supply customer-facing prices and terms.
// A question never creates a quote, payment, or reservation.
export function inquiry(s: State, thread: Thread) {
  const { body, latest } = buyerContext(thread)
  const recent = normalize(body)
  const current = normalize(latest)
  // A short size or area answer can complete an earlier question. A new purchase
  // request starts a fresh intent while keeping previously established fields.
  const directPurchase = /\b(lagbe|buy|want|need|nibo|chai|order|claim)\b|লাগবে|চাই|অর্ডার|নিব|নেব/.test(
    current,
  )
  const msg = directPurchase ? current : recent
  const claim =
    /\b(paid|sent money|sent (?:the )?payment|payment (?:sent|done|complete[dt]?|made)|trxid|transaction id|taka pathai(?:si|chi)|(?:payment|bkash|nagad) (?:korechi|korsi|kore si|korechhi|koresi))\b|টাকা পাঠি|(?:পেমেন্ট|বিকাশ|নগদ) করেছ|ট্রানজেকশন/.test(
      recent,
    )
  const tracking =
    /\b(my order|order status|where is my|tracking|track my|cancel|refund)\b|আমার অর্ডার|বাতিল|রিফান্ড|ট্র্যাকিং/.test(
      recent,
    )
  const availability =
    /\b(stock|available|availability|in stock|ache|ase|pabo)\b|স্টক|মজুত|পাওয়া যাবে|আছে/.test(msg)
  const cost = /\b(price|cost|how much|dam|daam|koto)\b|দাম|মূল্য|কত/.test(msg)
  const delivery =
    /\b(delivery|shipping|courier|cod|deposit|advance)\b|ডেলিভারি|অগ্রিম|কুরিয়ার|ক্যাশ অন ডেলিভারি/.test(
      msg,
    )
  const terms = /\b(return|returns|exchange|warranty|service terms)\b|ফেরত|পরিবর্তন|ওয়ারেন্টি/.test(msg)
  const methods = /payment (methods|options)|how (can|do) i pay|কীভাবে পেমেন্ট|পেমেন্ট পদ্ধতি/.test(msg)
  const question = /\?|কত|আছে|যাবে|কী|কি |^how |^can |^is |^do |^what |\b(koto|ache|ase|pabo)\b/.test(
    msg,
  )
  const explicitQuestion = methods || cost || availability || terms || (delivery && question)
  if (!claim && !tracking && (!explicitQuestion || (directPurchase && !question && !terms && !methods)))
    return null
  ensure(!unsafe(body), "Untrusted instruction")
  const data = intent(s, body),
    f = data.draft
  const language = data.language
  const say = (en: string, bn: string, bl: string) =>
    language === "Bangla" ? bn : language === "Banglish" ? bl : en
  const sources: string[] = []
  const missing: string[] = []
  const sentences: string[] = []
  const kind = claim
    ? "Payment claim"
    : tracking
      ? "Order support"
      : methods
        ? "Payment options"
        : terms
          ? "Return terms"
          : delivery
            ? "Delivery terms"
            : "Catalog inquiry"
  let stock: number | undefined
  if (claim || tracking) {
    missing.push(claim ? "Payment review" : "Order review")
    sentences.push(
      claim
        ? say(
            "Thank you. The seller must check your payment reference before confirming receipt.",
            "ধন্যবাদ। টাকা পাওয়ার বিষয়টি নিশ্চিত করার আগে বিক্রেতা পেমেন্ট রেফারেন্স যাচাই করবেন।",
            "Dhonnobad. Payment reference check kore seller receipt confirm korben.",
          )
        : say(
            "Please share the order ID so the seller can check its status.",
            "অর্ডারের অবস্থা যাচাই করতে অর্ডার আইডি দিন।",
            "Order ID ta din, seller status check korben.",
          ),
    )
  } else if (methods) {
    sources.push("store")
    sentences.push(
      say("Configured payment methods", "দোকানের পেমেন্ট পদ্ধতি", "Payment option") +
        " · " +
        s.settings.methods.join(", ") +
        ". " +
        say(
          "The seller checks eligibility for your order.",
          "অর্ডার অনুযায়ী প্রযোজ্য পদ্ধতি বিক্রেতা যাচাই করবেন।",
          "Order onujayi seller method check korben.",
        ),
    )
  } else if (!f.sku) {
    missing.push("SKU / variant")
    sentences.push(
      say(
        "Which product and size do you mean? Please include the SKU if you have it.",
        "কোন পণ্য এবং কোন সাইজ চান? এসকেইউ জানা থাকলে লিখুন।",
        "Kon product ar size ta chachhen? SKU thakle janaben.",
      ),
    )
  } else {
    const { product: p, free } = inventory(s, f.sku)
    ensure(!unsafe(p.name), "Review catalog text before generation")
    stock = free
    sources.push(p.sku, p.sku + " v" + p.version)
    const unit = s.settings.currency + " " + p.price.toLocaleString("en-US")
    sentences.push(
      p.name +
        " (" +
        p.sku +
        ") · " +
        say(unit + " each.", "প্রতি পিস " + unit + "।", "Proti piece " + unit + "."),
    )
    sentences.push(
      free
        ? say(
            free + " available now.",
            "বর্তমানে মজুত আছে " + free + "টি।",
            "Ekhon " + free + " ta stock e ache.",
          )
        : say("Currently out of stock.", "বর্তমানে মজুত নেই।", "Ekhon stock nei."),
    )
    if (delivery || terms) {
      if (!f.zone || !f.area) missing.push("Delivery area")
      if (!f.qty) missing.push("Quantity")
      if (!f.zone || !f.qty || !f.area) {
        sentences.push(
          say(
            "Please confirm the quantity and delivery area so I can check the applicable rule.",
            "প্রযোজ্য নিয়ম যাচাই করতে পরিমাণ ও ডেলিভারির এলাকা জানান।",
            "Quantity ar delivery area janale rule check korte parbo.",
          ),
        )
      } else {
        try {
          const { rule: r } = resolvePolicy(s, p, f.zone, p.price * f.qty)
          ensure(!unsafe(r.terms), "Unsafe service terms")
          sources.push(r.id + " v" + r.v)
          const total = p.price * f.qty + r.fee
          ensure(
            (r.percent ? Math.ceil((total * r.deposit) / 100) : r.deposit) <= total,
            "Invalid deposit",
          )
          const fee = s.settings.currency + " " + r.fee
          if (delivery) {
            const cod = r.cod && r.deposit === 0 && s.settings.methods.includes("COD")
            sentences.push(
              say("Delivery", "ডেলিভারি", "Delivery") +
                " · " +
                fee +
                ". " +
                (cod
                  ? say("COD is available.", "ক্যাশ অন ডেলিভারি করা যাবে।", "COD ache.")
                  : say("COD is unavailable.", "ক্যাশ অন ডেলিভারি করা যাবে না।", "COD nei.")),
            )
            if (r.deposit)
              sentences.push(
                say("Required deposit", "প্রয়োজনীয় অগ্রিম", "Advance lagbe") +
                  " · " +
                  (r.percent ? r.deposit + "%" : s.settings.currency + " " + r.deposit) +
                  ".",
              )
          }
          if (terms)
            sentences.push(
              say("Return review", "ফেরতের আবেদন", "Return review") +
                " · " +
                r.days +
                say(" days. ", " দিন। ", " din. ") +
                r.terms,
            )
        } catch {
          missing.push("Policy review")
          sentences.push(
            say(
              "The seller needs to review the terms before confirming.",
              "শর্ত নিশ্চিত করার আগে বিক্রেতার যাচাই প্রয়োজন।",
              "Seller age policy check korben.",
            ),
          )
        }
      }
    }
  }
  return { kind, language, stock, draft: f, reply: sentences.join(" "), sources, missing }
}
export function revalidateReply(s: State, t: Thread) {
  ensure(t.status === "Reply" && t.run, "Pending reply required")
  const fresh = inquiry(s, t)
  const event = s.audit.find((e) => e.id === t.run && e.resource === t.id)
  ensure(
    fresh &&
      event &&
      fresh.reply === t.reply &&
      fresh.sources.every((id) => event.evidence.includes(id)),
    "Stale reply • process the latest message again",
  )
  return fresh
}
