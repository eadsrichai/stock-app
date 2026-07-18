import { describe, it, expect } from "vitest"
import { formatNumber, formatCurrency, formatDate } from "@/lib/format"

describe("formatNumber", () => {
  it("ใส่ตัวคั่นหลักพันให้ตัวเลข", () => {
    expect(formatNumber(1234567)).toBe("1,234,567")
  })

  it("รับค่าที่เป็น string ได้", () => {
    expect(formatNumber("1000")).toBe("1,000")
  })

  it("เลขหลักเดียวไม่มีตัวคั่น", () => {
    expect(formatNumber(0)).toBe("0")
  })
})

describe("formatCurrency", () => {
  it("แสดงทศนิยม 2 ตำแหน่งเสมอ", () => {
    expect(formatCurrency(1000)).toBe("1,000.00")
  })

  it("ปัดทศนิยมให้เหลือ 2 ตำแหน่ง", () => {
    expect(formatCurrency(12.5)).toBe("12.50")
  })
})

describe("formatDate", () => {
  it("คืนค่าเป็นสตริงที่ไม่ว่างจาก Date", () => {
    const result = formatDate(new Date("2026-07-18T00:00:00Z"))
    expect(typeof result).toBe("string")
    expect(result.length).toBeGreaterThan(0)
  })
})
