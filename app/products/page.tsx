import { prisma } from "@/lib/prisma"
import { formatCurrency, formatNumber } from "@/lib/format"
import { StockStatusBadge } from "@/components/products/stock-status-badge"
import { ProductFormDialog } from "@/components/products/product-form-dialog"
import { DeleteProductButton } from "@/components/products/delete-product-button"
import { ProductFilterBar } from "@/components/products/product-filter-bar"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export const dynamic = "force-dynamic"

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>
}) {
  const { q, category } = await searchParams

  const [products, categoryRows] = await Promise.all([
    prisma.product.findMany({
      where: {
        AND: [
          q
            ? {
                OR: [
                  { name: { contains: q, mode: "insensitive" } },
                  { sku: { contains: q, mode: "insensitive" } },
                ],
              }
            : {},
          category ? { category } : {},
        ],
      },
      orderBy: { sku: "asc" },
    }),
    prisma.product.findMany({
      distinct: ["category"],
      select: { category: true },
      orderBy: { category: "asc" },
    }),
  ])

  const categories = categoryRows.map((c) => c.category)

  return (
    <div>
      <div className="mb-5 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold">จัดการสินค้า</h1>
          <p className="mt-1 text-[13.5px] text-muted-foreground">ทั้งหมด {formatNumber(products.length)} รายการ</p>
        </div>
        <ProductFormDialog />
      </div>

      <ProductFilterBar categories={categories} />

      <div className="overflow-hidden rounded-2xl border border-border">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead>SKU</TableHead>
              <TableHead>ชื่อสินค้า</TableHead>
              <TableHead>คงเหลือ</TableHead>
              <TableHead>จุดสั่งซื้อ</TableHead>
              <TableHead>มูลค่ารวม</TableHead>
              <TableHead>สถานะ</TableHead>
              <TableHead className="text-right">จัดการ</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                  ไม่พบสินค้าที่ตรงกับเงื่อนไข
                </TableCell>
              </TableRow>
            ) : (
              products.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-mono text-[11.5px] text-muted-foreground">{p.sku}</TableCell>
                  <TableCell>
                    <div className="whitespace-normal">
                      <div className="text-[13.5px] font-bold">{p.name}</div>
                      <div className="text-[11px] text-muted-foreground">{p.category}</div>
                    </div>
                  </TableCell>
                  <TableCell className="text-[13.5px] font-bold">
                    {formatNumber(p.quantity)} <span className="font-normal text-muted-foreground">{p.unit}</span>
                  </TableCell>
                  <TableCell className="text-[13px] text-muted-foreground">{formatNumber(p.reorderPoint)}</TableCell>
                  <TableCell className="text-[13px] text-muted-foreground">
                    ฿{formatCurrency(p.quantity * Number(p.price))}
                  </TableCell>
                  <TableCell>
                    <StockStatusBadge quantity={p.quantity} reorderPoint={p.reorderPoint} />
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1.5">
                      <ProductFormDialog
                        product={{
                          id: p.id,
                          sku: p.sku,
                          name: p.name,
                          category: p.category,
                          unit: p.unit,
                          reorderPoint: p.reorderPoint,
                          price: p.price.toString(),
                          quantity: p.quantity,
                        }}
                      />
                      <DeleteProductButton id={p.id} name={p.name} />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
