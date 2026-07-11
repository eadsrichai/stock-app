"use server"

import { z } from "zod"
import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/prisma"
import { TransactionType } from "@/lib/generated/prisma/enums"
import type { ActionState } from "./types"

const stockSchema = z.object({
  productId: z.coerce.number({ error: "กรุณาเลือกสินค้า" }).int().positive("กรุณาเลือกสินค้า"),
  quantity: z.coerce
    .number({ error: "กรุณากรอกจำนวนเป็นตัวเลข" })
    .int("จำนวนต้องเป็นจำนวนเต็ม")
    .positive("จำนวนต้องมากกว่า 0"),
  note: z.string().trim().optional(),
})

function revalidateStockPaths() {
  revalidatePath("/")
  revalidatePath("/products")
  revalidatePath("/stock-in")
  revalidatePath("/stock-out")
  revalidatePath("/history")
}

export async function stockIn(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = stockSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    return {
      success: false,
      message: "กรุณาตรวจสอบข้อมูลที่กรอก",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    }
  }
  const { productId, quantity, note } = parsed.data

  try {
    await prisma.$transaction(async (tx) => {
      const product = await tx.product.update({
        where: { id: productId },
        data: { quantity: { increment: quantity } },
      })
      await tx.stockTransaction.create({
        data: {
          productId: product.id,
          type: TransactionType.IN,
          quantity,
          note: note || null,
        },
      })
    })
  } catch {
    return { success: false, message: "เกิดข้อผิดพลาด ไม่สามารถบันทึกการรับเข้าได้" }
  }

  revalidateStockPaths()
  return { success: true, message: "บันทึกรับเข้าเรียบร้อยแล้ว" }
}

export async function stockOut(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = stockSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    return {
      success: false,
      message: "กรุณาตรวจสอบข้อมูลที่กรอก",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    }
  }
  const { productId, quantity, note } = parsed.data

  try {
    await prisma.$transaction(async (tx) => {
      // อัปเดตแบบมีเงื่อนไข quantity >= จำนวนที่เบิก ในคำสั่ง UPDATE เดียว
      // เพื่อกันเบิกเกินและกัน race condition (Postgres ล็อกแถวระหว่าง UPDATE)
      const result = await tx.product.updateMany({
        where: { id: productId, quantity: { gte: quantity } },
        data: { quantity: { decrement: quantity } },
      })
      if (result.count === 0) {
        throw new Error("INSUFFICIENT_STOCK")
      }
      await tx.stockTransaction.create({
        data: {
          productId,
          type: TransactionType.OUT,
          quantity,
          note: note || null,
        },
      })
    })
  } catch (error) {
    if (error instanceof Error && error.message === "INSUFFICIENT_STOCK") {
      return {
        success: false,
        message: "จำนวนคงเหลือไม่เพียงพอ",
        fieldErrors: { quantity: ["จำนวนคงเหลือไม่เพียงพอ"] },
      }
    }
    return { success: false, message: "เกิดข้อผิดพลาด ไม่สามารถบันทึกการเบิกจ่ายได้" }
  }

  revalidateStockPaths()
  return { success: true, message: "บันทึกเบิกจ่ายเรียบร้อยแล้ว" }
}
