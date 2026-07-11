import type { LucideIcon } from "lucide-react"
import {
  LayoutGrid,
  Package,
  PackagePlus,
  PackageMinus,
  History,
} from "lucide-react"

export type NavItem = {
  href: string
  label: string
  icon: LucideIcon
}

export const navItems: NavItem[] = [
  { href: "/", label: "ภาพรวม", icon: LayoutGrid },
  { href: "/products", label: "สินค้า", icon: Package },
  { href: "/stock-in", label: "รับสินค้าเข้า", icon: PackagePlus },
  { href: "/stock-out", label: "เบิกจ่ายสินค้า", icon: PackageMinus },
  { href: "/history", label: "ประวัติ", icon: History },
]
