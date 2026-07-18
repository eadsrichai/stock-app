---
description: วางแผนเพิ่มฟีเจอร์ใหม่ — วิเคราะห์ผลกระทบต่อ model/spec แล้วเสนอ checklist รอยืนยันก่อนลงมือ
argument-hint: <คำอธิบายฟีเจอร์ที่ต้องการ>
---

# /add-feature — วางแผน + เพิ่มฟีเจอร์ใหม่

เพิ่มฟีเจอร์: **$ARGUMENTS**

## ขั้นตอนบังคับ (ทำตามลำดับ — ห้ามข้ามไป coding ก่อนยืนยัน)

### 1. วิเคราะห์ผลกระทบก่อนเสมอ
อ่านและอ้างอิงไฟล์เหล่านี้เพื่อเข้าใจของเดิมก่อนออกแบบ:
- @prisma/schema.prisma — ฟีเจอร์นี้กระทบ model ไหน? ต้องเพิ่ม/แก้ field, relation, enum หรือ migration ใหม่ไหม?
- @CLAUDE.md — convention/gotchas ที่ต้องยึด (Prisma 7 driver adapter, singleton `@/lib/prisma`, ห้าม semicolon ฯลฯ)
- @docs/spec.md — ฟีเจอร์นี้อยู่ใน scope/phase ไหน? ตรงกับ F1–F5 เดิมหรือเป็นของใหม่? ชนกับ "นอกขอบเขต MVP" หรือไม่?

> ถ้าฟีเจอร์ขัดกับ spec (เช่น แตะเรื่อง role/permission ที่ระบุว่า out of scope) → **ชี้ให้ผู้ใช้เห็นก่อน** อย่าเงียบแล้วทำ

### 2. แสดง Plan เป็น checklist แล้ว "หยุดรอยืนยัน"
เสนอแผนในรูปแบบนี้ แล้ว **ถามผู้ใช้ให้ยืนยัน (yes) ก่อนเริ่มเขียนโค้ด**:

```
## แผนเพิ่มฟีเจอร์: <ชื่อฟีเจอร์>

### กระทบ Data Model
- [ ] <model/field/migration ที่ต้องเพิ่ม-แก้ หรือ "ไม่กระทบ schema">

### ไฟล์ที่จะสร้าง/แก้
- [ ] lib/validations.ts — <zod schema>
- [ ] lib/actions/<...>.ts — Server Action (คืน ActionResult)
- [ ] lib/queries.ts — <read query>
- [ ] app/<route>/page.tsx — <หน้า>
- [ ] components/<...>/ — <UI/form>
- [ ] components/layout/nav-items.ts — <เมนู ถ้ามี>

### Acceptance criteria (จากฟีเจอร์นี้)
- [ ] <เงื่อนไขที่ต้องผ่าน เขียนเป็นข้อ ๆ>

### ⚠️ ต้องอัปเดตเอกสาร
- [ ] docs/spec.md — เพิ่ม/แก้ feature + acceptance criteria + phase
- [ ] CLAUDE.md — ถ้ามีข้อตัดสินใจใหม่/โครงสร้างเปลี่ยน
```

**เตือนผู้ใช้เสมอ**: ฟีเจอร์ใหม่ต้องสะท้อนใน `docs/spec.md` (source of truth) — อย่าลืมอัปเดตหลังทำเสร็จ

### 3. หลังยืนยันแล้วจึงลงมือ
- ถ้าต้องแก้ schema → `pnpm exec prisma migrate dev --name <ชื่อ>` แล้ว `pnpm exec prisma generate`
- เขียนโค้ดตาม plan ที่ยืนยัน
- ปิดงานด้วย `pnpm lint` + อัปเดต `docs/spec.md` (และ `CLAUDE.md` ถ้าจำเป็น) แล้วสรุปไฟล์ที่เปลี่ยน

## กฎเหล็ก (ห้ามละเมิด)
- **ห้ามมี semicolon** ในไฟล์ `.ts`/`.tsx`
- **TypeScript strict** — ไม่มี `any` ลอย, type ครบ, ไม่ปิด type error ด้วย `// @ts-ignore`
- ทุก mutation ผ่าน **Server Actions** (`"use server"`) และคืนค่า **`ActionResult`** จาก `lib/actions/types.ts`
- import `prisma` จาก `@/lib/prisma` ที่เดียว (Prisma 7 driver adapter)
- UI/error/toast **ภาษาไทยทั้งหมด**, ใช้ design token ห้าม hardcode hex, รองรับ dark mode
- ทุก mutation สำเร็จต้อง `revalidatePath`
