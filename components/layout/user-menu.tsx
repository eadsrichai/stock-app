"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { LogOut, Settings } from "lucide-react"
import { signOut, useSession } from "@/lib/auth-client"

export function UserMenu() {
  const router = useRouter()
  const { data: session, isPending } = useSession()
  const [open, setOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  async function handleLogout() {
    setLoggingOut(true)
    await signOut()
    setOpen(false)
    router.push("/login")
    router.refresh()
  }

  const name = session?.user.name ?? "ผู้ใช้งาน"
  const email = session?.user.email
  const initial = name.trim().charAt(0).toUpperCase() || "U"

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="เมนูผู้ใช้"
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-brand-teal-light to-brand-teal text-sm font-bold text-white transition-opacity hover:opacity-90"
      >
        {isPending ? "" : initial}
      </button>

      {open && (
        <>
          <div onClick={() => setOpen(false)} className="fixed inset-0 z-40" />
          <div
            role="menu"
            className="absolute top-11 right-0 z-50 w-56 overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-xl"
          >
            <div className="border-b border-border px-4 py-3">
              <div className="truncate text-sm font-bold">{name}</div>
              {email && <div className="truncate text-xs text-muted-foreground">{email}</div>}
            </div>
            <div className="p-1.5">
              <Link
                role="menuitem"
                href="/settings"
                onClick={() => setOpen(false)}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors hover:bg-accent"
              >
                <Settings className="size-4 shrink-0" strokeWidth={1.8} />
                <span>ตั้งค่าบัญชี</span>
              </Link>
              <button
                role="menuitem"
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-60"
              >
                <LogOut className="size-4 shrink-0" strokeWidth={1.8} />
                <span>{loggingOut ? "กำลังออกจากระบบ..." : "ออกจากระบบ"}</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
