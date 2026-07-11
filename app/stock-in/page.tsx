import { prisma } from "@/lib/prisma"
import { StockInForm } from "@/components/stock/stock-in-form"

export const dynamic = "force-dynamic"

export default async function StockInPage() {
  const products = await prisma.product.findMany({
    orderBy: { sku: "asc" },
    select: { id: true, sku: true, name: true, unit: true, quantity: true },
  })

  return (
    <div>
      <h1 className="text-2xl font-bold">รับสินค้าเข้า</h1>
      <p className="mb-6 mt-1 text-[13.5px] text-muted-foreground">บันทึกการรับเข้าและเพิ่มยอดสต็อกอัตโนมัติ</p>
      <StockInForm products={products} />
    </div>
  )
}
