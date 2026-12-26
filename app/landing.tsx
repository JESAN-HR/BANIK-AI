import {
  ArrowUpRight,
  ChevronRight,
  CirclePlay,
  MessagesSquare,
  PackageCheck,
  ShieldCheck,
  Sparkles,
} from "lucide-react"
import { Badge, Go, Lang, Logo, Mode, useShop } from "./ui"
export function Landing() {
  const { t } = useShop()
  return (
    <div className="landing">
      <header className="wrap top">
        <Logo />
        <nav>
          <a href="/app">{t("Seller workspace", "বিক্রেতা")}</a>
          <a href="/demo-admin">{t("Admin demo", "অ্যাডমিন")}</a>
          <a href="/documentation">{t("Documentation", "নির্দেশিকা")}</a>
        </nav>
        <div className="row">
          <Lang />
          <a className="btn outline" href="/judge">
            {t("Judge Center", "বিচারক কেন্দ্র")} <ArrowUpRight size={16} />
          </a>
        </div>
      </header>
      <main className="wrap">
        <div className="hero">
          <div>
            <div className="eyebrow">
              <span className="signal" /> {t("Social commerce · Bangladesh", "সোশ্যাল কমার্স · বাংলাদেশ")}
            </div>
            <h1>
              {t("From conversation", "কথোপকথন থেকে")}
              <br />
              {t("to ", "")}
              <em>{t("commerce.", "বাণিজ্যে।")}</em>
            </h1>
            <p>
              {t(
                "Turn Bangla, Banglish and English messages into verified orders. Manage stock, payments and delivery in one workspace, with you in control.",
                "বাংলা, বাংলিশ ও ইংরেজি মেসেজ থেকে যাচাইকৃত অর্ডার তৈরি করুন। স্টক, পেমেন্ট ও ডেলিভারি এক জায়গায় সামলান।",
              )}
            </p>
            <div className="row actions">
              <Go href="/app" kind="">
                {t("Launch Seller Demo", "বিক্রেতা ডেমো")}
              </Go>
              <a href="/demo-user" className="btn outline">
                <CirclePlay size={19} />
                {t("Run Golden Workflow", "গোল্ডেন ওয়ার্কফ্লো")}
              </a>
            </div>
            <div className="row subtle">
              <Mode />
              <span>{t("Synthetic data · No sign-in", "কাল্পনিক তথ্য · লগইন লাগে না")}</span>
            </div>
          </div>
          <div className="scene" aria-label="Example conversation and draft order">
            <div className="halo" />
            <span className="star">✦</span>
            <span className="star second">✧</span>
            <img className="dress" src="/dress.svg" alt="Illustrated embroidered blue linen dress" />
            <div className="bubble">
              <div className="row">
                <span className="avatar">N</span>
                <b>Nila</b>
                <small>WhatsApp</small>
              </div>
              Apu, blue linen dress M size 2 ta lagbe. Mirpur 10 delivery.
            </div>
            <svg className="arc" viewBox="0 0 160 150" fill="none">
              <path
                d="M22 7 C-12 103 58 137 146 113 M132 104L147 113 135 127"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeDasharray="6 5"
              />
            </svg>
            <div className="receipt">
              <div className="between">
                <b>
                  <Sparkles size={16} /> {t("Order draft", "অর্ডারের খসড়া")}
                </b>
                <Badge>{t("Review", "যাচাই")}</Badge>
              </div>
              <div className="mini">
                <div className="thumb">
                  <img src="/dress.svg" alt="" />
                </div>
                <div>
                  <b>{t("Blue linen dress", "নীল লিনেন ড্রেস")}</b>
                  <small>B07-M &nbsp; × &nbsp; 2</small>
                </div>
              </div>
              <div className="between">
                <span>{t("Total", "মোট")}</span>
                <strong>৳2,580</strong>
              </div>
            </div>
          </div>
        </div>
        <div className="featurebar">
          {[
            {
              icon: MessagesSquare,
              label: t("Multilingual inbox", "বহুভাষী ইনবক্স"),
              desc: t("Find intent, variants and missing details.", "অর্ডারের তথ্য খুঁজুন।"),
              href: "/app/inbox",
            },
            {
              icon: ShieldCheck,
              label: t("Seller-approved quotes", "বিক্রেতার অনুমোদন"),
              desc: t("Apply your fees, discounts and deposits.", "নিজের নীতিমালা প্রয়োগ করুন।"),
              href: "/app/policies",
            },
            {
              icon: PackageCheck,
              label: t("Tracked fulfillment", "ডেলিভারি ট্র্যাকিং"),
              desc: t("Follow every item from hold to delivery.", "প্রতিটি পণ্যের অবস্থা জানুন।"),
              href: "/app/fulfillment",
            },
          ].map(({ icon: I, label, desc, href }) => (
            <a key={href} href={href}>
              <span className="tile">
                <I />
              </span>
              <div>
                <b>{label}</b>
                <small>{desc}</small>
              </div>
              <ChevronRight size={16} />
            </a>
          ))}
        </div>
        <footer className="between">
          <span>International AI Builders Congress · Zero to Launch</span>
          <a href="/demo-admin">
            {t("Explore Admin Demo", "অ্যাডমিন ডেমো")} <ArrowUpRight size={15} />
          </a>
        </footer>
      </main>
    </div>
  )
}
