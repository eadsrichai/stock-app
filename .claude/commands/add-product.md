---
description: เพิ่มสินค้าใหม่เข้าคลังผ่าน Prisma โดยระบุ SKU, ชื่อ, หมวดหมู่, หน่วยนับ, จุดสั่งซื้อ, ราคา
argument-hint: <SKU> <ชื่อสินค้า> <หมวดหมู่> <หน่วยนับ> <จุดสั่งซื้อ> <ราคา>
allowed-tools: Bash(pnpm exec tsx:*), Read, Write, Edit
---

เพิ่มสินค้าใหม่ลงฐานข้อมูล StockApp

Arguments: $ARGUMENTS

ทำตามลำดับนี้:

1. แยก arguments ตามลำดับ: SKU, ชื่อสินค้า, หมวดหมู่, หน่วยนับ, จุดสั่งซื้อ (reorderPoint), ราคา (price)
   ถ้าข้อมูลไม่ครบหรือกำกวม ให้ถามผู้ใช้ก่อน อย่าเดาค่า
2. อ่าน `prisma/schema.prisma` เพื่อยืนยันชื่อฟิลด์/ชนิดข้อมูลของ model `Product` ให้ตรงกันก่อนเขียนสคริปต์
3. เขียนสคริปต์ tsx ชั่วคราว (เช่น `scripts/.tmp-add-product.ts`) ที่ใช้ Prisma client ตาม pattern ใน `lib/prisma.ts`
   (driver adapter `@prisma/adapter-pg`, import จาก `@/lib/generated/prisma/client` ตาม Gotchas ใน CLAUDE.md)
   สร้าง product ด้วย `quantity: 0` เสมอ (ตามข้อตัดสินใจ: quantity ปรับผ่าน Stock In/Out เท่านั้น)
4. รันสคริปต์ด้วย `pnpm exec tsx scripts/.tmp-add-product.ts`
5. ถ้าเจอ unique constraint violation บน SKU (Prisma error code P2002) ให้แจ้งผู้ใช้เป็นภาษาไทยว่า SKU ซ้ำ และไม่สร้างรายการซ้ำ
6. เมื่อสำเร็จ แสดงผล id / sku / name / category / unit / reorderPoint / price ของสินค้าที่สร้าง
7. ลบไฟล์สคริปต์ชั่วคราวทิ้งหลังใช้งานเสร็จ
