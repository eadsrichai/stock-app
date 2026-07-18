import type { LucideIcon } from "lucide-react"
import {
  LayoutGrid,
  Package,
  PackagePlus,
  PackageMinus,
  History,
  BarChart3,
  Users,
  Settings,
} from "lucide-react"

export type NavItem = {
  href: string
  label: string
  icon: LucideIcon
  adminOnly?: boolean
}

export type NavGroup = {
  title: string
  items: NavItem[]
}

export const navGroups: NavGroup[] = [
  {
    title: "เมนูหลัก",
    items: [
      { href: "/", label: "ภาพรวม", icon: LayoutGrid },
      { href: "/products", label: "สินค้า", icon: Package },
      { href: "/stock-in", label: "รับสินค้าเข้า", icon: PackagePlus },
      { href: "/stock-out", label: "เบิกจ่ายสินค้า", icon: PackageMinus },
      { href: "/history", label: "ประวัติ", icon: History },
    ],
  },
  {
    title: "จัดการระบบ",
    items: [
      { href: "/reports", label: "รายงาน", icon: BarChart3 },
      { href: "/users", label: "ผู้ใช้งาน", icon: Users, adminOnly: true },
      { href: "/settings", label: "ตั้งค่า", icon: Settings },
    ],
  },
]
