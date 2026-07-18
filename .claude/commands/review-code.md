---
description: รีวิวไฟล์ที่ระบุ — Correctness / Convention / Error Handling / Performance / Security แล้วสรุปด้วยระดับความรุนแรง
argument-hint: @path/to/file.ts [@อีกไฟล์...]
---

# /review-code — รีวิวโค้ดตาม convention StockApp

รีวิวไฟล์: **$ARGUMENTS**

## วิธีทำ
1. อ่านไฟล์ที่ระบุใน `$ARGUMENTS` (ผู้ใช้แนบผ่าน `@`) ให้ครบ
2. อ้างอิง @CLAUDE.md, @prisma/schema.prisma และ @docs/spec.md เป็นเกณฑ์ตัดสิน
3. ตรวจครบทั้ง 5 มิติด้านล่าง อ้าง `file:line` ทุกจุดที่ชี้

## มิติที่ต้องตรวจ

### 1. Correctness (ความถูกต้อง)
- logic ตรงกับ acceptance criteria ใน spec ไหม
- Stock Out กันเบิกเกินภายใน `prisma.$transaction` จริงไหม (กัน race condition)
- ทุกการปรับ `quantity` สร้าง `StockTransaction` คู่กันใน `$transaction` เดียวไหม
- edge case: จำนวน ≤ 0, ค่าว่าง, ไม่พบ record, การแปลง Decimal

### 2. Convention (ยึดตาม CLAUDE.md)
- **ห้ามมี semicolon** ในไฟล์ `.ts`/`.tsx`
- Server Action คืนค่า **`ActionResult`** จาก `lib/actions/types.ts`
- **`deletedAt` filter**: query ของ model ที่มี soft-delete ต้อง `where: { deletedAt: null }` (ถ้า model นั้นมีฟิลด์นี้)
- import `prisma` จาก `@/lib/prisma` ที่เดียว, import จาก `@/lib/generated/prisma/client` (ไม่ใช่ `@prisma/client`)
- UI/error/toast ภาษาไทย, ใช้ design token ห้าม hardcode hex + รองรับ dark mode
- import alias `@/*`, `revalidatePath` หลัง mutation สำเร็จ

### 3. Error Handling
- validate input (zod) ก่อนแตะ DB และคืน error ภาษาไทย
- ครอบ Prisma error สำคัญ: unique `P2002`, FK/restrict `P2003`/`P2014` → ข้อความไทยที่เข้าใจง่าย
- ไม่กลืน error เงียบ ๆ (empty catch), ไม่ leak stack/รายละเอียด DB ออก UI

### 4. Performance
- ไม่มี N+1 query (ใช้ `include`/`select` แทน loop query)
- `select` เฉพาะ field ที่ใช้, ใส่ pagination/limit เมื่อ list ยาว
- ใช้ index ที่มี (`category`, `productId`, `createdAt`) ให้เป็นประโยชน์
- ไม่ทำงานหนักซ้ำใน render / ไม่ query ใน loop

### 5. Security
- input ทุกตัวผ่าน validation ฝั่ง server (ไม่เชื่อ client)
- ไม่มี raw SQL ต่อ string จาก user input (SQL injection surface)
- ไม่ leak secret/credential, ไม่ log ข้อมูลอ่อนไหว
- action ที่ต้อง login ตรวจ session จริง (ตาม Better Auth guard)

## รูปแบบผลลัพธ์
สรุปเป็นรายการ จัดกลุ่มตามความรุนแรง โดยแต่ละข้ออ้าง `file:line` + เหตุผลสั้น ๆ + วิธีแก้:

- ✅ **ดีแล้ว** — จุดที่ทำถูกตาม convention/ปลอดภัย (ยืนยันให้เห็นว่าตรวจแล้ว)
- ⚠️ **ควรปรับ** — ไม่ผิดร้ายแรงแต่ควรปรับ (perf, ความอ่านง่าย, convention เล็กน้อย)
- ❌ **ต้องแก้ด่วน** — bug, ช่องโหว่, หรือผิด convention สำคัญ (semicolon, ไม่คืน ActionResult, ลืม `deletedAt` filter, เบิกเกินได้, ไม่อยู่ใน `$transaction`)

ปิดท้ายด้วยบรรทัดสรุป: จำนวนแต่ละระดับ + ถ้ามี ❌ ให้ระบุว่าต้องแก้อะไรก่อน
