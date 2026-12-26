"use client"
import { useEffect, useRef, useState } from "react"
import { X } from "lucide-react"
import { execute } from "../lib/engine"
import { seed, loadStore, storeKey } from "../lib/store"
import type { State, Command } from "../lib/model"
import { ShopContext, Logo, fmt, words } from "./ui"
import { Landing } from "./landing"
import { Routes } from "./routes"
export default function Client({ path }: { path: string }) {
  const [s, set] = useState<State | null>(null),
    ref = useRef<State | null>(null),
    [msg, notify] = useState(""),
    [warn, warning] = useState("")
  function update(next: State) {
    ref.current = next
    set(next)
  }
  useEffect(() => {
    try {
      const r = loadStore(sessionStorage)
      update(r.state)
      warning(r.warning)
    } catch {
      update(seed())
      warning("Storage unavailable. Changes remain in memory only.")
    }
  }, [])
  useEffect(() => {
    const refresh = (e: PageTransitionEvent) => {
      if (e.persisted) {
        try {
          update(loadStore(sessionStorage).state)
        } catch {
          warning("Could not restore session storage.")
        }
      }
    }
    window.addEventListener("pageshow", refresh)
    return () => window.removeEventListener("pageshow", refresh)
  }, [])
  useEffect(() => {
    if (msg) {
      const id = setTimeout(() => notify(""), 4800)
      return () => clearTimeout(id)
    }
  }, [msg])
  useEffect(() => {
    document.documentElement.lang = s?.bn ? "bn" : "en"
  }, [s?.bn])
  function persist(next: State) {
    try {
      sessionStorage.setItem(storeKey, JSON.stringify(next))
    } catch {
      warning("Changes in memory only • session storage unavailable")
    }
    update(next)
  }
  function reset() {
    if (
      confirm(
        s?.bn
          ? "এই ট্যাবের ডেমো রিসেট করবেন?"
          : "Reset only this tab’s synthetic shop, including its audit history?",
      )
    ) {
      const next = seed()
      next.bn = s?.bn ?? false
      persist(next)
      notify("Demo reset")
    }
  }
  function send(c: Command) {
    const r = execute(ref.current!, c)
    persist(r.state)
    const outcome = r.event.outcome
    notify(r.state.bn ? words[outcome] || outcome.replace(/^Blocked • /, "বাধা • ") : outcome)
    return r
  }
  if (!s)
    return (
      <main className="wrap section">
        <Logo />
        <p role="status">Opening synthetic workspace…</p>
      </main>
    )
  const t = (a: string, b: string) => (s.bn ? b : a)
  const money = (n: number, c = s.settings.currency) => (c === "BDT" ? "৳" : c + " ") + fmt(n)
  return (
    <ShopContext.Provider value={{ s, path, send, reset, notify, t, money }}>
      {warn && (
        <div role="alert" className="warn">
          {warn}
        </div>
      )}
      {path === "/" ? <Landing /> : <Routes path={path} />}
      {msg && (
        <button key={msg} onClick={() => notify("")} role="status" className="toast">
          {msg}
          <X size={16} />
        </button>
      )}
    </ShopContext.Provider>
  )
}
