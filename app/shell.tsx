import { useState, useEffect, type ReactNode } from "react"
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Boxes,
  ChartNoAxesCombined,
  ClipboardList,
  Contact,
  FileText,
  Handshake,
  Landmark,
  LayoutDashboard,
  LifeBuoy,
  Menu,
  MessagesSquare,
  MonitorPlay,
  PanelTop,
  Radio,
  ScrollText,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Truck,
  WalletCards,
  X,
  type LucideIcon,
} from "lucide-react"
import { Lang, Logo, Mode, useShop } from "./ui"
import { roles } from "../lib/model"
export const shopLinks: [string, string, string, LucideIcon][] = [
  ["/app", "Dashboard", "ড্যাশবোর্ড", LayoutDashboard],
  ["/app/inbox", "Inbox", "ইনবক্স", MessagesSquare],
  ["/app/orders", "Orders", "অর্ডার", ShoppingBag],
  ["/app/inventory", "Inventory", "মজুত", Boxes],
  ["/app/policies", "Policies", "নীতিমালা", ScrollText],
  ["/app/payments", "Payments", "পেমেন্ট", WalletCards],
  ["/app/fulfillment", "Fulfillment", "ডেলিভারি", Truck],
  ["/app/live", "Live sales", "লাইভ বিক্রয়", Radio],
  ["/app/marketing", "Marketing", "বিপণন", Sparkles],
  ["/app/customers", "Customers", "ক্রেতা", Contact],
  ["/app/resellers", "Resellers", "রিসেলার", Handshake],
  ["/app/support", "Support", "সহায়তা", LifeBuoy],
  ["/app/analytics", "Analytics", "বিশ্লেষণ", ChartNoAxesCombined],
  ["/app/knowledge", "Knowledge", "জ্ঞানভান্ডার", BookOpen],
  ["/app/settings", "Settings", "সেটিংস", Settings],
]
export const judges: [string, string, string, LucideIcon][] = [
  ["/judge", "Judge Center", "বিচারক কেন্দ্র", Landmark],
  ["/demo-user", "Golden Workflow", "গোল্ডেন ওয়ার্কফ্লো", Sparkles],
  ["/demo-admin", "Admin guide", "অ্যাডমিন গাইড", MonitorPlay],
  ["/admin", "Admin controls", "অ্যাডমিন", ShieldCheck],
  ["/audit", "Audit trail", "অডিট লগ", Activity],
  ["/data", "Data model", "ডেটা মডেল", Boxes],
  ["/security", "Security", "নিরাপত্তা", ShieldCheck],
  ["/architecture", "Architecture", "কাঠামো", PanelTop],
  ["/presentation", "Walkthrough", "পরিচিতি", MonitorPlay],
  ["/pitchdeck", "Pitch deck", "পিচ ডেক", ClipboardList],
  ["/documentation", "Documentation", "নির্দেশিকা", BookOpen],
  ["/prompt", "Master Prompt", "মূল প্রম্পট", FileText],
]
export function Role() {
  const { s, send, t } = useShop()
  return (
    <select
      className="role"
      value={s.role}
      aria-label="Preview role"
      onChange={(e) => send({ type: "Role", id: e.target.value as typeof s.role })}
    >
      {roles.map((r) => (
        <option key={r} value={r}>
          {t(
            r + " preview",
            { Owner: "মালিক", Staff: "কর্মী", Admin: "অ্যাডমিন", Reseller: "রিসেলার" }[r] + " প্রিভিউ",
          )}
        </option>
      ))}
    </select>
  )
}
export function Shell({ children }: { children: ReactNode }) {
  const { s, path, t } = useShop(),
    [open, toggle] = useState(false)
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") toggle(false)
    }
    const resize = () => {
      if (window.innerWidth > 1080) toggle(false)
    }
    document.addEventListener("keydown", key)
    window.addEventListener("resize", resize)
    return () => {
      document.removeEventListener("keydown", key)
      window.removeEventListener("resize", resize)
    }
  }, [])
  const seller = path.startsWith("/app"),
    preview = s.role === "Reseller"
  const links = seller ? shopLinks : judges
  return (
    <div className={"shell " + (open ? "opened" : "")}>
      {open && <button className="scrim" aria-label="Close menu" onClick={() => toggle(false)} />}
      <aside>
        <div className="between">
          <Logo />
          <button className="mobile" aria-label="Close navigation" onClick={() => toggle(false)}>
            <X />
          </button>
        </div>
        <div className="shop">
          <span className="tile">
            <Store size={20} />
          </span>
          <div>
            <b>{s.settings.shop}</b>
            <small>{s.settings.currency} · Asia/Dhaka</small>
          </div>
        </div>
        <nav>
          {links.map(([url, label, bn, I], i) => (
            <div key={url}>
              {(i === 0 || i === 7) && (
                <small className="navlabel">
                  {i === 7
                    ? seller
                      ? t("Grow", "বৃদ্ধি")
                      : "Evidence"
                    : seller
                      ? t("Operations", "পরিচালনা")
                      : "Review"}
                </small>
              )}
              <a href={url} aria-current={path === url ? "page" : undefined}>
                <I size={18} />
                {t(label, bn)}
                {url === "/app/inbox" && <b>{s.threads.filter((x) => x.unread).length}</b>}
              </a>
            </div>
          ))}
        </nav>
        <div className="sidelinks">
          <a href={seller ? "/judge" : "/app"}>
            {seller ? <Landmark size={18} /> : <LayoutDashboard size={18} />}
            {seller ? t("Judge Center", "বিচারক কেন্দ্র") : t("Seller workspace", "বিক্রেতা")}
            <ArrowUpRight size={16} />
          </a>
          <small>Sandbox · Synthetic records only</small>
        </div>
      </aside>
      <div className="workspace" inert={open}>
        <header className="bar">
          <div className="row">
            <button
              aria-expanded={open}
              className="mobile"
              aria-label="Open navigation"
              onClick={() => toggle(true)}
            >
              <Menu />
            </button>
            <Mode />
            <span className="hideSmall">·</span>
            <small className="hideSmall">{t("Private to this tab", "শুধু এই ট্যাবে")}</small>
          </div>
          <div className="row">
            <a className="judgeLink" href="/judge">
              <Landmark size={16} /> {t("Judge Center", "বিচারক কেন্দ্র")}
            </a>
            <Lang />
            <Role />
          </div>
        </header>
        <main className="content">
          {preview ? (
            <div className="card">
              <h1>Reseller preview</h1>
              <p>
                {s.reseller.code} · {s.reseller.rate}% commission on eligible items. Preview filtering
                only.
              </p>
              {s.products
                .filter((p) => s.reseller.skus.includes(p.sku) && !p.archive)
                .map((p) => (
                  <p key={p.sku}>
                    {p.name} · {p.sku} · {s.settings.currency} {p.price}
                  </p>
                ))}
              <Role />
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  )
}
