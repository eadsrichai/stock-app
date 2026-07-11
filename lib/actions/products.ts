"use server"

import { z } from "zod"
import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/prisma"
import type { ActionState } from "./types"

const productSchema = z.object({
  sku: z.string().trim().min(1, "กรุณากรอก SKU"),
  name: z.string().trim().min(1, "กรุณากรอกชื่อสินค้า"),
  category: z.string().trim().min(1, "กรุณากรอกหมวดหมู่"),
  unit: z.string().trim().min(1, "กรุณากรอกหน่วยนับ"),
  reorderPoint: z.coerce
    .number({ error: "กรุณากรอกจุดสั่งซื้อเป็นตัวเลข" })
    .int("จุดสั่งซื้อต้องเป็นจำนวนเต็ม")
    .min(0, "จุดสั่งซื้อต้องไม่ติดลบ"),
  price: z.coerce
    .number({ error: "กรุณากรอกราคาเป็นตัวเลข" })
    .min(0, "ราคาต้องไม่ติดลบ"),
})

function revalidateProductPaths() {
  revalidatePath("/")
  revalidatePath("/products")
  revalidatePath("/stock-in")
  revalidatePath("/stock-out")
  revalidatePath("/history")
}

function isUniqueSkuViolation(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "P2002"
  )
}

export async function createProduct(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = productSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    return {
      success: false,
      message: "กรุณาตรวจสอบข้อมูลที่กรอก",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    }
  }

  try {
    await prisma.product.create({
      data: { ...parsed.data, price: parsed.data.price.toFixed(2), quantity: 0 },
    })
  } catch (error) {
    if (isUniqueSkuViolation(error)) {
      return {
        success: false,
        message: "SKU นี้ถูกใช้งานแล้ว",
        fieldErrors: { sku: ["SKU นี้ถูกใช้งานแล้ว กรุณาใช้รหัสอื่น"] },
      }
    }
    return { success: false, message: "เกิดข้อผิดพลาด ไม่สามารถเพิ่มสินค้าได้" }
  }

  revalidateProductPaths()
  return { success: true, message: "เพิ่มสินค้าเรียบร้อยแล้ว" }
}

export async function updateProduct(
  id: number,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = productSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    return {
      success: false,
      message: "กรุณาตรวจสอบข้อมูลที่กรอก",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    }
  }

  try {
    await prisma.product.update({
      where: { id },
      data: { ...parsed.data, price: parsed.data.price.toFixed(2) },
    })
  } catch (error) {
    if (isUniqueSkuViolation(error)) {
      return {
        success: false,
        message: "SKU นี้ถูกใช้งานแล้ว",
        fieldErrors: { sku: ["SKU นี้ถูกใช้งานแล้ว กรุณาใช้รหัสอื่น"] },
      }
    }
    return { success: false, message: "เกิดข้อผิดพลาด ไม่สามารถแก้ไขสินค้าได้" }
  }

  revalidateProductPaths()
  return { success: true, message: "บันทึกการแก้ไขเรียบร้อยแล้ว" }
}

export async function deleteProduct(id: number): Promise<ActionState> {
  try {
    await prisma.product.delete({ where: { id } })
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      ((error as { code?: string }).code === "P2003" ||
        (error as { code?: string }).code === "P2014")
    ) {
      return {
        success: false,
        message: "ไม่สามารถลบสินค้านี้ได้ เนื่องจากมีประวัติการเคลื่อนไหวอยู่",
      }
    }
    return { success: false, message: "เกิดข้อผิดพลาด ไม่สามารถลบสินค้าได้" }
  }

  revalidateProductPaths()
  return { success: true, message: "ลบสินค้าเรียบร้อยแล้ว" }
}
