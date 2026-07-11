---
description: สรุปรายงานสต็อกปัจจุบัน — มูลค่ารวม, สินค้าใกล้หมด/หมดสต็อก, ความเคลื่อนไหวล่าสุด
allowed-tools: Bash(docker exec:*), Bash(pnpm exec tsx:*)
---

สร้างรายงานสต็อกภาษาไทยจากข้อมูลจริงในฐานข้อมูล StockApp (container `stockapp-postgres` ตาม CLAUDE.md)

ทำตามลำดับนี้:

1. Query ตาราง `Product` เพื่อคำนวณ:
   - จำนวน SKU ทั้งหมด
   - มูลค่าสต็อกรวม (Σ quantity × price)
   - รายการที่ `quantity <= reorderPoint` แยกเป็น "ใกล้หมด" (quantity > 0) และ "หมดสต็อก" (quantity <= 0)
2. Query 10 รายการล่าสุดจากตาราง `StockTransaction` (join ชื่อสินค้า) เรียงตาม createdAt ใหม่→เก่า
3. เลือกวิธี query อย่างใดอย่างหนึ่ง:
   - `docker exec -i stockapp-postgres psql -U stockuser -d stockdb` แล้ว pipe SQL เข้าทาง stdin
     (ต้อง pipe ไม่ใช่ inline query เพราะ PowerShell จัดการ double-quote identifier ไม่ดี — ดู Gotchas ใน CLAUDE.md)
   - หรือเขียนสคริปต์ tsx สั้น ๆ ที่ใช้ Prisma client ตาม `lib/prisma.ts` แล้วลบทิ้งหลังใช้งาน
4. สรุปผลเป็นรายงานภาษาไทย แบ่งหัวข้อชัดเจน:
   - **สรุปภาพรวม** (จำนวน SKU, มูลค่ารวมพร้อม ฿ และคั่นหลักพัน, จำนวนรายการใกล้หมด/หมดสต็อก)
   - **สินค้าใกล้หมด/หมดสต็อก** (SKU, ชื่อ, คงเหลือ, จุดสั่งซื้อ)
   - **ความเคลื่อนไหวล่าสุด** (วันที่, สินค้า, ประเภท, จำนวน, หมายเหตุ)
