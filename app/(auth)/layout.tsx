import Link from "next/link"
import { Warehouse } from "lucide-react"
import { ThemeToggle } from "@/components/layout/theme-toggle"

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="flex w-full max-w-md flex-col items-center gap-6">
        <Link href="/" className="flex flex-col items-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-xl bg-gradient-to-br from-brand-teal-light to-brand-teal shadow-lg">
            <Warehouse className="size-6 text-white" strokeWidth={1.8} />
          </div>
          <div className="text-center">
            <div className="text-lg font-bold leading-tight">PNTC Stock</div>
            <div className="text-xs text-muted-foreground">ระบบคลังสินค้าเบิกจ่าย</div>
          </div>
        </Link>

        {children}
      </div>
    </div>
  )
}
