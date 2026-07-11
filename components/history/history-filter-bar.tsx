"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

type ProductOption = { id: number; sku: string; name: string }

export function HistoryFilterBar({ products }: { products: ProductOption[] }) {
  const router = useRouter()
  const searchParams = useSearchParams()

  function updateParams(next: Record<string, string | undefined>) {
    const params = new URLSearchParams(searchParams.toString())
    for (const [key, value] of Object.entries(next)) {
      if (value) params.set(key, value)
      else params.delete(key)
    }
    router.push(`/history${params.toString() ? `?${params.toString()}` : ""}`)
  }

  return (
    <div className="mb-4 grid grid-cols-1 gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="flex flex-col gap-1.5">
        <Label>สินค้า</Label>
        <Select
          value={searchParams.get("productId") ?? "all"}
          onValueChange={(value) => updateParams({ productId: value === "all" ? undefined : value })}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="ทุกสินค้า" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">ทุกสินค้า</SelectItem>
            {products.map((p) => (
              <SelectItem key={p.id} value={String(p.id)}>
                {p.sku} · {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>ประเภท</Label>
        <Select
          value={searchParams.get("type") ?? "all"}
          onValueChange={(value) => updateParams({ type: value === "all" ? undefined : value })}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="ทั้งหมด" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">ทั้งหมด</SelectItem>
            <SelectItem value="IN">รับเข้า</SelectItem>
            <SelectItem value="OUT">เบิกจ่าย</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="date-from">จากวันที่</Label>
        <Input
          id="date-from"
          type="date"
          defaultValue={searchParams.get("from") ?? ""}
          onChange={(e) => updateParams({ from: e.target.value || undefined })}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="date-to">ถึงวันที่</Label>
        <Input
          id="date-to"
          type="date"
          defaultValue={searchParams.get("to") ?? ""}
          onChange={(e) => updateParams({ to: e.target.value || undefined })}
        />
      </div>
    </div>
  )
}
