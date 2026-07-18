import { TrendingUp, TrendingDown, Banknote } from "lucide-react"
import { prisma } from "@/lib/prisma"
import { formatNumber, formatCurrency } from "@/lib/format"
import { Card, CardContent } from "@/components/ui/card"

export const dynamic = "force-dynamic"

const DAYS = 14

export default async function ReportsPage() {
  const now = new Date()
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - (DAYS - 1))

  const [products, transactions] = await Promise.all([
    prisma.product.findMany(),
    prisma.stockTransaction.findMany({
      where: { createdAt: { gte: start } },
      include: { product: true },
      orderBy: { createdAt: "asc" },
    }),
  ])

  const totalValue = products.reduce((sum, p) => sum + p.quantity * Number(p.price), 0)
  const totalIn = transactions.filter((t) => t.type === "IN").reduce((s, t) => s + t.quantity, 0)
  const totalOut = transactions.filter((t) => t.type === "OUT").reduce((s, t) => s + t.quantity, 0)

  // สร้างถัง 14 วัน (เก่า -> ใหม่)
  const buckets = Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    return {
      label: `${d.getDate()}/${d.getMonth() + 1}`,
      in: 0,
      out: 0,
    }
  })

  for (const t of transactions) {
    const day = new Date(t.createdAt)
    day.setHours(0, 0, 0, 0)
    const idx = Math.round((day.getTime() - start.getTime()) / 86400000)
    if (idx >= 0 && idx < DAYS) {
      if (t.type === "IN") buckets[idx].in += t.quantity
      else buckets[idx].out += t.quantity
    }
  }
  const maxDaily = Math.max(1, ...buckets.map((b) => Math.max(b.in, b.out)))

  // สินค้าเคลื่อนไหวสูงสุด (รวมทุกประเภทใน 14 วัน)
  const movementMap = new Map<number, { name: string; sku: string; total: number }>()
  for (const t of transactions) {
    const entry = movementMap.get(t.productId) ?? {
      name: t.product.name,
      sku: t.product.sku,
      total: 0,
    }
    entry.total += t.quantity
    movementMap.set(t.productId, entry)
  }
  const topMovers = [...movementMap.values()].sort((a, b) => b.total - a.total).slice(0, 5)

  const stats = [
    {
      label: `รับเข้าสะสม (${DAYS} วัน)`,
      value: `+${formatNumber(totalIn)} ชิ้น`,
      icon: TrendingUp,
      valueColor: "text-status-success",
      iconBg: "bg-status-success-bg",
      iconColor: "text-status-success",
    },
    {
      label: `เบิกจ่ายสะสม (${DAYS} วัน)`,
      value: `-${formatNumber(totalOut)} ชิ้น`,
      icon: TrendingDown,
      valueColor: "text-brand-accent",
      iconBg: "bg-brand-accent-bg",
      iconColor: "text-brand-accent",
    },
    {
      label: "มูลค่าสต็อกคงเหลือ",
      value: `฿${formatCurrency(totalValue)}`,
      icon: Banknote,
      valueColor: "",
      iconBg: "bg-brand-teal/10",
      iconColor: "text-brand-teal",
    },
  ]

  return (
    <div>
      <h1 className="text-2xl font-bold">รายงานสต็อก</h1>
      <p className="mb-6 mt-1 text-[13.5px] text-muted-foreground">ช่วงข้อมูล {DAYS} วันล่าสุด</p>

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.label} className="rounded-2xl border border-border py-0">
              <CardContent className="p-5">
                <div className="mb-3 flex items-start justify-between">
                  <div className={`flex size-9 items-center justify-center rounded-lg ${stat.iconBg}`}>
                    <Icon className={`size-[18px] ${stat.iconColor}`} strokeWidth={1.8} />
                  </div>
                </div>
                <div className="mb-1 text-[12.5px] text-muted-foreground">{stat.label}</div>
                <div className={`text-[22px] font-bold ${stat.valueColor}`}>{stat.value}</div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Card className="rounded-2xl border border-border py-0">
          <CardContent className="p-5.5">
            <div className="mb-4 flex items-center justify-between">
              <div className="text-[15px] font-bold">แนวโน้มการเคลื่อนไหวสต็อก {DAYS} วัน</div>
              <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-status-success" />
                  รับเข้า
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-brand-accent" />
                  เบิกจ่าย
                </span>
              </div>
            </div>
            <div className="flex h-[170px] items-end gap-1.5 border-b border-l border-border px-1 pt-1">
              {buckets.map((b, i) => (
                <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                  <div className="flex h-full w-full items-end justify-center gap-0.5">
                    <div
                      className="w-1.5 rounded-t bg-status-success"
                      style={{ height: `${(b.in / maxDaily) * 100}%` }}
                      title={`รับเข้า ${b.in}`}
                    />
                    <div
                      className="w-1.5 rounded-t bg-brand-accent"
                      style={{ height: `${(b.out / maxDaily) * 100}%` }}
                      title={`เบิกจ่าย ${b.out}`}
                    />
                  </div>
                  <span className="whitespace-nowrap text-[9px] text-muted-foreground">{b.label}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-border py-0">
          <CardContent className="p-5.5">
            <div className="mb-4 text-[15px] font-bold">สินค้าเคลื่อนไหวสูงสุด</div>
            {topMovers.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">ยังไม่มีข้อมูลเคลื่อนไหว</p>
            ) : (
              <div className="flex flex-col">
                {topMovers.map((m, i) => (
                  <div
                    key={m.sku}
                    className="flex items-center gap-3 border-b border-border/60 py-2.5 last:border-0"
                  >
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-secondary text-[11px] font-bold text-muted-foreground">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-bold">{m.name}</div>
                      <div className="truncate font-mono text-[11px] text-muted-foreground">{m.sku}</div>
                    </div>
                    <span className="shrink-0 text-[13px] font-bold text-primary">
                      {formatNumber(m.total)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
