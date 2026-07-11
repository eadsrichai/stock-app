"use client"

import { useActionState, useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import { Package, CheckCircle2, CircleX } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { stockOut } from "@/lib/actions/stock"
import { initialActionState } from "@/lib/actions/types"
import { formatNumber } from "@/lib/format"
import { SummaryRow } from "@/components/stock/stock-in-form"

type ProductOption = { id: number; sku: string; name: string; unit: string; quantity: number }

export function StockOutForm({ products }: { products: ProductOption[] }) {
  const [state, formAction, isPending] = useActionState(stockOut, initialActionState)
  const [productId, setProductId] = useState(products[0] ? String(products[0].id) : "")
  const [quantity, setQuantity] = useState("1")

  const selected = useMemo(() => products.find((p) => String(p.id) === productId), [products, productId])

  useEffect(() => {
    if (state.success && state.message) {
      toast.success(state.message)
      // eslint-disable-next-line react-hooks/set-state-in-effect -- resets the form once per completed server action result, not a render-driven derivation
      setQuantity("1")
    }
  }, [state])

  if (products.length === 0) {
    return <p className="text-sm text-muted-foreground">ยังไม่มีสินค้าในระบบ กรุณาเพิ่มสินค้าก่อน</p>
  }

  const currentQty = selected?.quantity ?? 0
  const qtyNumber = Number(quantity) || 0
  const insufficient = qtyNumber > currentQty
  const afterQty = insufficient ? currentQty : currentQty - qtyNumber

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.4fr_1fr]">
      <form action={formAction} className="flex flex-col gap-4.5 rounded-2xl border border-border bg-card p-6">
        <input type="hidden" name="productId" value={productId} />

        <div className="flex flex-col gap-1.5">
          <Label>เลือกสินค้า</Label>
          <Select value={productId} onValueChange={setProductId}>
            <SelectTrigger className="w-full">
              <Package className="size-4 text-muted-foreground" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {products.map((p) => (
                <SelectItem key={p.id} value={String(p.id)}>
                  {p.sku} · {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {selected && (
            <p className="text-xs text-muted-foreground">
              คงเหลือปัจจุบัน {formatNumber(selected.quantity)} {selected.unit}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="out-quantity">จำนวนที่เบิก</Label>
          <Input
            id="out-quantity"
            name="quantity"
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            aria-invalid={insufficient}
            className={cn(insufficient && "border-status-danger focus-visible:ring-status-danger/30")}
          />
          {insufficient && (
            <div className="flex items-center gap-1.5 text-xs text-status-danger">
              <CircleX className="size-3.5" />
              จำนวนคงเหลือไม่เพียงพอ
            </div>
          )}
          {!insufficient && state.fieldErrors?.quantity && (
            <span className="text-xs text-status-danger">{state.fieldErrors.quantity[0]}</span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="out-note">หมายเหตุ (ไม่บังคับ)</Label>
          <Textarea id="out-note" name="note" rows={3} placeholder="เช่น ผู้เบิก, แผนกที่เบิก" />
        </div>

        <Button
          type="submit"
          disabled={isPending || !selected || insufficient}
          className="gap-2 disabled:bg-border disabled:text-muted-foreground"
        >
          <CheckCircle2 className="size-4" />
          {isPending ? "กำลังบันทึก..." : "ยืนยันการเบิกจ่าย"}
        </Button>

        {!state.success && state.message && !state.fieldErrors && (
          <p className="text-sm text-status-danger">{state.message}</p>
        )}
      </form>

      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="mb-4 text-sm font-bold">สรุปรายการ</div>
        <SummaryRow label="คงเหลือปัจจุบัน" value={formatNumber(currentQty)} />
        <SummaryRow label="จำนวนที่เบิก" value={`-${formatNumber(qtyNumber)}`} valueClassName="text-brand-accent" />
        <SummaryRow
          label="คงเหลือหลังทำรายการ"
          value={formatNumber(afterQty)}
          valueClassName={cn("text-[15px]", insufficient ? "text-status-danger" : "text-primary")}
          last
        />
        <div className="mt-3.5 rounded-lg bg-muted/60 p-3.5 text-xs leading-relaxed text-muted-foreground">
          ระบบตรวจสอบยอดแบบเรียลไทม์ และตัดสต็อกใน Transaction เดียวกันเพื่อป้องกันการเบิกเกิน
        </div>
      </div>
    </div>
  )
}
