"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Warehouse, Menu, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { useSession } from "@/lib/auth-client"
import { navGroups } from "./nav-items"
import { ThemeToggle } from "./theme-toggle"
import { UserMenu } from "./user-menu"

const authPaths = ["/login", "/register", "/forgot-password", "/reset-password"]

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { data: session } = useSession()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  // หน้า auth ไม่มี sidebar/topbar — เรนเดอร์เนื้อหาแบบเต็มจอ
  if (authPaths.includes(pathname)) {
    return <>{children}</>
  }

  const isAdmin = session?.user.role === "admin"

  return (
    <div className="flex min-h-screen">
      {mobileNavOpen && (
        <div
          onClick={() => setMobileNavOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col gap-6 bg-sidebar p-4 text-sidebar-foreground transition-transform md:static md:translate-x-0",
          mobileNavOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center justify-between gap-3 px-1">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-teal-light to-brand-teal">
              <Warehouse className="size-5 text-white" strokeWidth={1.8} />
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold leading-tight text-white">PNTC Stock</div>
              <div className="truncate text-[11px] text-sidebar-foreground/60">ระบบคลังสินค้าเบิกจ่าย</div>
            </div>
          </div>
          <button
            onClick={() => setMobileNavOpen(false)}
            className="shrink-0 p-1 text-sidebar-foreground/70 md:hidden"
            aria-label="ปิดเมนู"
          >
            <X className="size-5" />
          </button>
        </div>

        <nav className="flex flex-col gap-5">
          {navGroups.map((group) => {
            const items = group.items.filter((item) => !item.adminOnly || isAdmin)
            if (items.length === 0) return null
            return (
            <div key={group.title} className="flex flex-col gap-1">
              <div className="px-2 pb-1 text-[10.5px] font-bold tracking-wider text-sidebar-foreground/45 uppercase">
                {group.title}
              </div>
              {items.map((item) => {
                const active = pathname === item.href
                const Icon = item.icon
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileNavOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-sidebar-foreground/65 transition-colors",
                      active && "bg-sidebar-accent font-bold text-sidebar-accent-foreground",
                    )}
                  >
                    <Icon className="size-[17px] shrink-0" strokeWidth={1.7} />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </div>
            )
          })}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 px-4 pt-4 md:px-8">
          <div className="flex items-center gap-3 md:hidden">
            <button
              onClick={() => setMobileNavOpen(true)}
              className="flex size-9 items-center justify-center rounded-lg border border-border bg-card"
              aria-label="เปิดเมนู"
            >
              <Menu className="size-[18px] text-muted-foreground" strokeWidth={1.8} />
            </button>
            <span className="text-sm font-bold">PNTC Stock</span>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <ThemeToggle />
            <UserMenu />
          </div>
        </header>

        <main className="flex-1 px-4 py-5 md:px-8 md:py-7">{children}</main>
      </div>
    </div>
  )
}
