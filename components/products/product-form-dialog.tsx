"use client"

import { useActionState, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Plus, Pencil } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createProduct, updateProduct } from "@/lib/actions/products"
import { initialActionState } from "@/lib/actions/types"
import { formatNumber } from "@/lib/format"

type ProductRecord = {
  id: number
  sku: string
  name: string
  category: string
  unit: string
  reorderPoint: number
  price: string
  quantity: number
}

export function ProductFormDialog({ product }: { product?: ProductRecord }) {
  const isEdit = !!product
  const action = isEdit ? updateProduct.bind(null, product.id) : createProduct
  const [state, formAction, isPending] = useActionState(action, initialActionState)
  const [open, setOpen] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (state.success && state.message) {
      toast.success(state.message)
      // eslint-disable-next-line react-hooks/set-state-in-effect -- closes the dialog once per completed server action result, not a render-driven derivation
      setOpen(false)
      formRef.current?.reset()
    }
  }, [state])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {isEdit ? (
          <Button variant="outline" size="icon" className="size-[30px] rounded-lg" aria-label={`แก้ไข ${product.name}`}>
            <Pencil className="size-[15px]" />
          </Button>
        ) : (
          <Button className="gap-2">
            <Plus className="size-4" />
            เพิ่มสินค้า
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form ref={formRef} action={formAction} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{isEdit ? "แก้ไขสินค้า" : "เพิ่มสินค้าใหม่"}</DialogTitle>
            <DialogDescription>
              {isEdit ? `แก้ไขข้อมูลสินค้า ${product.sku}` : "กรอกข้อมูลสินค้าใหม่เพื่อเพิ่มเข้าคลัง"}
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-4">
            <Field label="SKU" name="sku" required defaultValue={product?.sku} error={state.fieldErrors?.sku} />
            <Field
              label="หน่วยนับ"
              name="unit"
              placeholder="เช่น ชิ้น, กล่อง"
              required
              defaultValue={product?.unit}
              error={state.fieldErrors?.unit}
            />
          </div>
          <Field
            label="ชื่อสินค้า"
            name="name"
            required
            defaultValue={product?.name}
            error={state.fieldErrors?.name}
          />
          <div className="grid grid-cols-2 gap-4">
            <Field
              label="หมวดหมู่"
              name="category"
              required
              defaultValue={product?.category}
              error={state.fieldErrors?.category}
            />
            <Field
              label="จุดสั่งซื้อ"
              name="reorderPoint"
              type="number"
              min={0}
              required
              defaultValue={product?.reorderPoint}
              error={state.fieldErrors?.reorderPoint}
            />
          </div>
          <Field
            label="ราคาต่อหน่วย (บาท)"
            required
            name="price"
            type="number"
            min={0}
            step="0.01"
            defaultValue={product?.price}
            error={state.fieldErrors?.price}
          />

          {isEdit && (
            <p className="text-xs text-muted-foreground">
              คงเหลือปัจจุบัน {formatNumber(product.quantity)} {product.unit} — ปรับผ่านหน้า &quot;รับสินค้าเข้า&quot;
              หรือ &quot;เบิกจ่ายสินค้า&quot; เท่านั้น
            </p>
          )}

          {!state.success && state.message && !state.fieldErrors && (
            <p className="text-sm text-status-danger">{state.message}</p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              ยกเลิก
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "กำลังบันทึก..." : isEdit ? "บันทึกการแก้ไข" : "เพิ่มสินค้า"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function Field({
  label,
  name,
  error,
  ...props
}: { label: string; name: string; error?: string[] } & React.ComponentProps<typeof Input>) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} aria-invalid={!!error} {...props} />
      {error && <span className="text-xs text-status-danger">{error[0]}</span>}
    </div>
  )
}
