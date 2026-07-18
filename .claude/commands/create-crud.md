---
description: สร้าง CRUD ครบชุด (server actions + zod + query + หน้า list + dialog form) จากชื่อ Prisma model
argument-hint: <PrismaModelName>
---

# /create-crud — สร้าง CRUD scaffold จาก Prisma model

สร้างโค้ด CRUD ครบชุดสำหรับ model **`$ARGUMENTS`** ตาม convention ของโปรเจกต์ StockApp

## ขั้นตอนบังคับ (ทำตามลำดับ)

### 1. อ่าน context ก่อนเขียนโค้ดเสมอ
- อ่าน @prisma/schema.prisma → หา `model $ARGUMENTS` เพื่อรู้ field, type, unique, relation, และมี `deletedAt` หรือไม่
- อ่าน @CLAUDE.md → ยึด convention/gotchas (Prisma 7 driver adapter, import จาก `@/lib/generated/prisma/client`, ห้าม semicolon ฯลฯ)
- ถ้าไม่พบ `model $ARGUMENTS` ใน schema → **หยุด** แล้วบอกผู้ใช้ให้เพิ่ม model + migrate ก่อน อย่าเดา field

ถ้ายังไม่มีไฟล์เหล่านี้ ให้อ่านตัวอย่างที่มีอยู่เพื่อ match รูปแบบ:
- `lib/actions/products.ts` และ `lib/actions/types.ts` (ActionState / ActionResult ปัจจุบัน)
- `app/products/page.tsx` และ `components/products/` (โครง RSC + dialog form ที่ใช้อยู่จริง)

> ให้ยึดรูปแบบไฟล์ที่ **มีอยู่จริงในโปรเจกต์** เป็นหลัก ถ้าชนกับ path ด้านล่างให้ทำตามของจริง แล้วแจ้งผู้ใช้

### 2. สร้าง/แก้ไฟล์ตามนี้ (ใช้ `<model_lower>` = ชื่อ model ตัวพิมพ์เล็ก)

**a. Zod schema** — เพิ่มใน `lib/validations.ts`
- export `create<Model>Schema` และ `update<Model>Schema` (update มี `id`)
- map ชนิดข้อมูลจาก Prisma → zod ให้ตรง (Int→`z.coerce.number().int()`, Decimal→`z.coerce.number()`, String unique→ยังเป็น string, optional→`.optional()`)
- ข้อความ error ทุกอันเป็น **ภาษาไทย** (เช่น `"กรุณากรอกชื่อ"`)

**b. Server Actions** — `lib/actions/<model_lower>.ts`
- ขึ้นต้นไฟล์ด้วย `"use server"`
- import `prisma` จาก `@/lib/prisma` (singleton — อย่าสร้าง PrismaClient ใหม่)
- export `create<Model>`, `update<Model>`, `delete<Model>` — คืนค่า `ActionResult`/`ActionState` จาก `lib/actions/types.ts` (ถ้าโปรเจกต์วางไว้ที่ `lib/types.ts` ให้ใช้ที่นั่นตามจริง)
- validate input ด้วย zod จากข้อ (a) ก่อนแตะ DB; ถ้า fail คืน error ไทยจาก `flatten()`
- **delete**: ถ้า model มีฟิลด์ `deletedAt` → ทำ **soft-delete** (`update` set `deletedAt: new Date()`), ถ้าไม่มี → hard `delete`
- ครอบ error ของ Prisma (เช่น unique `P2002`, restrict `P2003`/`P2014`) แล้วคืนข้อความ **ภาษาไทย** ที่เข้าใจง่าย
- หลัง mutation สำเร็จทุกครั้ง เรียก `revalidatePath("/<model_lower>")`

**c. Read query** — เพิ่มใน `lib/queries.ts`
- export `get<Model>s()` (list) ผ่าน `prisma`
- ถ้า model มี `deletedAt` → ใส่ `where: { deletedAt: null }` เสมอ
- เรียงล่าสุดก่อน (`orderBy` ตามฟิลด์วันที่ที่มี เช่น `createdAt: "desc"`)

**d. หน้า list** — `app/<model_lower>/page.tsx`
- เป็น **React Server Component**, ใส่ `export const dynamic = "force-dynamic"`
- ครอบด้วย `AppShell` (`@/components/layout/app-shell` — เช็คชื่อ export จริง)
- ดึงข้อมูลจาก `get<Model>s()` แล้ว render เป็นตาราง + ปุ่มเปิด dialog เพิ่ม/แก้ไข
- เพิ่มเมนูใน `components/layout/nav-items.ts` ถ้าเหมาะ (ถามผู้ใช้ก่อนถ้าไม่แน่ใจกลุ่มเมนู)

**e. Dialog form** — `components/<model_lower>/`
- client component (`"use client"`) ใช้ shadcn `Dialog` + form
- เรียก server action จากข้อ (b), แสดง toast **ภาษาไทย** เมื่อสำเร็จ/ผิดพลาด
- ปุ่ม submit disable ระหว่าง pending

### 3. หลังสร้างเสร็จ
- รัน `pnpm lint` และแก้ให้ผ่าน
- สรุปไฟล์ที่สร้าง/แก้ให้ผู้ใช้เป็น bullet list

## กฎเหล็ก (ห้ามละเมิด)
- **ห้ามมี semicolon** ในไฟล์ `.ts`/`.tsx` ทุกไฟล์
- **UI/ข้อความทั้งหมดเป็นภาษาไทย** (label, error, toast, empty state)
- ทุก mutation ต้อง `revalidatePath` หลังทำสำเร็จ
- **ใช้ design token เท่านั้น** (เช่น `bg-primary`, `text-muted-foreground`) — **ห้าม hardcode สี hex** และต้องรองรับ dark mode
- import alias `@/*`; import `prisma` จาก `@/lib/prisma` ที่เดียว
- อย่าแก้ `lib/generated/prisma/` ด้วยมือ
