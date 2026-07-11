import { ArrowDownCircle, ArrowUpCircle } from "lucide-react"
import { prisma } from "@/lib/prisma"
import { Prisma } from "@/lib/generated/prisma/client"
import { formatDateTime, formatNumber } from "@/lib/format"
import { HistoryFilterBar } from "@/components/history/history-filter-bar"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export const dynamic = "force-dynamic"

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ productId?: string; type?: string; from?: string; to?: string }>
}) {
  const { productId, type, from, to } = await searchParams

  const where: Prisma.StockTransactionWhereInput = {}
  if (productId) where.productId = Number(productId)
  if (type === "IN" || type === "OUT") where.type = type
  if (from || to) {
    where.createdAt = {
      ...(from ? { gte: new Date(`${from}T00:00:00`) } : {}),
      ...(to ? { lte: new Date(`${to}T23:59:59.999`) } : {}),
    }
  }

  const [transactions, products] = await Promise.all([
    prisma.stockTransaction.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { product: true },
    }),
    prisma.product.findMany({ orderBy: { sku: "asc" }, select: { id: true, sku: true, name: true } }),
  ])

  return (
    <div>
      <h1 className="text-2xl font-bold">ประวัติการเคลื่อนไหว</h1>
      <p className="mb-6 mt-1 text-[13.5px] text-muted-foreground">
        ทั้งหมด {formatNumber(transactions.length)} รายการ
      </p>

      <HistoryFilterBar products={products} />

      <div className="overflow-hidden rounded-2xl border border-border">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead>วันที่</TableHead>
              <TableHead>สินค้า</TableHead>
              <TableHead>ประเภท</TableHead>
              <TableHead>จำนวน</TableHead>
              <TableHead>หมายเหตุ</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                  ไม่พบรายการที่ตรงกับเงื่อนไข
                </TableCell>
              </TableRow>
            ) : (
              transactions.map((t) => {
                const isIn = t.type === "IN"
                const Icon = isIn ? ArrowDownCircle : ArrowUpCircle
                return (
                  <TableRow key={t.id}>
                    <TableCell className="text-[13px] text-muted-foreground">{formatDateTime(t.createdAt)}</TableCell>
                    <TableCell>
                      <div className="text-[13.5px] font-bold">{t.product.name}</div>
                      <div className="font-mono text-[11px] text-muted-foreground">{t.product.sku}</div>
                    </TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${
                          isIn
                            ? "bg-status-success-bg text-status-success-foreground"
                            : "bg-brand-accent-bg text-brand-accent-foreground"
                        }`}
                      >
                        <Icon className="size-3.5" />
                        {isIn ? "รับเข้า" : "เบิกจ่าย"}
                      </span>
                    </TableCell>
                    <TableCell
                      className={`text-[13.5px] font-bold ${isIn ? "text-status-success" : "text-brand-accent"}`}
                    >
                      {isIn ? "+" : "-"}
                      {formatNumber(t.quantity)}
                    </TableCell>
                    <TableCell className="max-w-[280px] truncate text-[13px] text-muted-foreground">
                      {t.note || "—"}
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
