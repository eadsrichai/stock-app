import { cn } from "@/lib/utils"

type StockStatusBadgeProps = {
  quantity: number
  reorderPoint: number
  className?: string
}

function statusOf(quantity: number, reorderPoint: number) {
  if (quantity <= 0) {
    return { label: "หมดสต็อก", bg: "bg-status-danger-bg", fg: "text-status-danger-foreground", dot: "bg-status-danger" }
  }
  if (quantity <= reorderPoint) {
    return { label: "ใกล้หมด", bg: "bg-status-warning-bg", fg: "text-status-warning-foreground", dot: "bg-status-warning" }
  }
  return { label: "ปกติ", bg: "bg-status-success-bg", fg: "text-status-success-foreground", dot: "bg-status-success" }
}

export function StockStatusBadge({ quantity, reorderPoint, className }: StockStatusBadgeProps) {
  const status = statusOf(quantity, reorderPoint)
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap",
        status.bg,
        status.fg,
        className,
      )}
    >
      <span className={cn("size-1.5 shrink-0 rounded-full", status.dot)} />
      {status.label}
    </span>
  )
}

export { statusOf as stockStatusOf }
