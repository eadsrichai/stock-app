import Link from "next/link"
import { Package, Banknote, TriangleAlert, ArrowDownCircle, ArrowUpCircle } from "lucide-react"
import { prisma } from "@/lib/prisma"
import { formatNumber, formatCurrency, formatDateTime } from "@/lib/format"
import { StockStatusBadge } from "@/components/products/stock-status-badge"
import { Card, CardContent } from "@/components/ui/card"

export const dynamic = "force-dynamic"

export default async function DashboardPage() {
  const products = await prisma.product.findMany({ orderBy: { sku: "asc" } })
  const recentTransactions = await prisma.stockTransaction.findMany({
    orderBy: { createdAt: "desc" },
    take: 10,
    include: { product: true },
  })

  const totalProducts = products.length
  const totalValue = products.reduce((sum, p) => sum + p.quantity * Number(p.price), 0)
  const lowStockItems = products
    .filter((p) => p.quantity <= p.reorderPoint)
    .sort((a, b) => a.quantity - b.quantity)

  const stats = [
    {
      label: "สินค้าทั้งหมด",
      value: `${formatNumber(totalProducts)} รายการ`,
      icon: Package,
      iconBg: "bg-brand-teal/10",
      iconColor: "text-brand-teal",
    },
    {
      label: "มูลค่าสต็อกรวม",
      value: `฿${formatCurrency(totalValue)}`,
      icon: Banknote,
      iconBg: "bg-brand-accent-bg",
      iconColor: "text-brand-accent",
    },
    {
      label: "สินค้าใกล้หมด",
      value: `${formatNumber(lowStockItems.length)} รายการ`,
      icon: TriangleAlert,
      iconBg: "bg-status-warning-bg",
      iconColor: "text-status-warning",
    },
  ]

  return (
    <div>
      <h1 className="text-2xl font-bold">หน้าหลักคลังสินค้า</h1>
      <p className="mb-6 mt-1 text-[13.5px] text-muted-foreground">ภาพรวมสถานะคลังสินค้าและสินค้าที่ต้องเฝ้าระวัง</p>

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.label} className="rounded-2xl border border-border py-0 shadow-[0_2px_12px_rgba(1,120,123,0.06)]">
              <CardContent className="p-5">
                <div className="mb-3 flex items-start justify-between">
                  <div className={`flex size-9 items-center justify-center rounded-lg ${stat.iconBg}`}>
                    <Icon className={`size-[18px] ${stat.iconColor}`} strokeWidth={1.8} />
                  </div>
                </div>
                <div className="mb-1 text-[12.5px] text-muted-foreground">{stat.label}</div>
                <div className="text-2xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {lowStockItems.length > 0 && (
        <div className="mb-5 flex flex-col items-start gap-3 rounded-2xl border border-[#F4CBA6] bg-brand-accent-bg p-4 sm:flex-row sm:items-center sm:gap-4">
          <TriangleAlert className="size-5 shrink-0 text-brand-accent" strokeWidth={1.8} />
          <div className="flex-1 text-[13.5px] leading-relaxed text-brand-accent-foreground">
            มีสินค้า <strong>{lowStockItems.length} รายการ</strong> ที่คงเหลือถึงจุดสั่งซื้อแล้ว ควรพิจารณารับเข้าเพิ่ม
          </div>
          <Link
            href="/products"
            className="shrink-0 rounded-lg bg-brand-accent px-4 py-2 text-[13px] font-bold text-white whitespace-nowrap"
          >
            ดูรายการ
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card className="rounded-2xl border border-border py-0">
          <CardContent className="p-5">
            <div className="mb-3 flex items-baseline justify-between">
              <div className="text-[15px] font-bold">สินค้าใกล้หมด</div>
              <Link href="/products" className="text-[12.5px] font-semibold text-primary">
                ดูสินค้าทั้งหมด →
              </Link>
            </div>
            {lowStockItems.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">ไม่มีสินค้าที่ใกล้หมดในขณะนี้</p>
            ) : (
              <div className="flex flex-col">
                <div className="grid grid-cols-[72px_1fr_56px_84px] gap-2 border-b border-border pb-2.5 text-[11.5px] font-semibold text-muted-foreground">
                  <span>SKU</span>
                  <span>ชื่อสินค้า</span>
                  <span>คงเหลือ</span>
                  <span>สถานะ</span>
                </div>
                {lowStockItems.map((p) => (
                  <div
                    key={p.id}
                    className="grid grid-cols-[72px_1fr_56px_84px] items-center gap-2 border-b border-border/60 py-3 last:border-0"
                  >
                    <span className="font-mono text-[11px] text-muted-foreground">{p.sku}</span>
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-bold">{p.name}</div>
                      <div className="truncate text-[11px] text-muted-foreground">{p.category}</div>
                    </div>
                    <span className="text-[13px] font-bold">{formatNumber(p.quantity)}</span>
                    <StockStatusBadge quantity={p.quantity} reorderPoint={p.reorderPoint} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-border py-0">
          <CardContent className="p-5">
            <div className="mb-3 flex items-baseline justify-between">
              <div className="text-[15px] font-bold">ความเคลื่อนไหวล่าสุด</div>
              <Link href="/history" className="text-[12px] font-semibold text-primary">
                ดูทั้งหมด →
              </Link>
            </div>
            {recentTransactions.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">ยังไม่มีการเคลื่อนไหว</p>
            ) : (
              <div className="flex flex-col gap-3.5">
                {recentTransactions.map((t) => {
                  const isIn = t.type === "IN"
                  const Icon = isIn ? ArrowDownCircle : ArrowUpCircle
                  return (
                    <div key={t.id} className="flex items-start gap-2.5">
                      <div
                        className={`flex size-7 shrink-0 items-center justify-center rounded-lg ${
                          isIn ? "bg-status-success-bg" : "bg-brand-accent-bg"
                        }`}
                      >
                        <Icon
                          className={`size-4 ${isIn ? "text-status-success" : "text-brand-accent"}`}
                          strokeWidth={1.9}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[12.5px] font-bold">
                          {isIn ? "รับเข้า" : "เบิกจ่าย"} · {t.product.name}
                        </div>
                        <div className="truncate text-[11px] text-muted-foreground">{t.note || "—"}</div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className={`text-[13px] font-bold ${isIn ? "text-status-success" : "text-brand-accent"}`}>
                          {isIn ? "+" : "-"}
                          {formatNumber(t.quantity)}
                        </div>
                        <div className="text-[10.5px] text-muted-foreground">{formatDateTime(t.createdAt)}</div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
