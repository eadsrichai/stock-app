"use client"

import { useEffect, useState } from "react"
import { useTheme } from "next-themes"
import { Sun, Moon } from "lucide-react"

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- standard next-themes hydration-mismatch guard: flips once after client mount, not a render-driven derivation
    setMounted(true)
  }, [])

  if (!mounted) {
    return <div className="size-9 shrink-0" aria-hidden />
  }

  const isDark = resolvedTheme === "dark"

  return (
    <button
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card"
      aria-label={isDark ? "สลับเป็นโหมดสว่าง" : "สลับเป็นโหมดมืด"}
    >
      {isDark ? (
        <Sun className="size-[18px] text-muted-foreground" strokeWidth={1.7} />
      ) : (
        <Moon className="size-[18px] text-muted-foreground" strokeWidth={1.7} />
      )}
    </button>
  )
}
