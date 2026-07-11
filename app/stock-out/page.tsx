import { prisma } from "@/lib/prisma"
import { StockOutForm } from "@/components/stock/stock-out-form"

export const dynamic = "force-dynamic"

export default async function StockOutPage() {
  const products = await prisma.product.findMany({
    orderBy: { sku: "asc" },
    select: { id: true, sku: true, name: true, unit: true, quantity: true },
  })

  return (
    <div>
      <h1 className="text-2xl font-bold">เบิกจ่ายสินค้า</h1>
      <p className="mb-6 mt-1 text-[13.5px] text-muted-foreground">
        บันทึกการเบิกจ่ายและตัดยอดสต็อกอัตโนมัติ (กันเบิกเกิน)
      </p>
      <StockOutForm products={products} />
    </div>
  )
}
