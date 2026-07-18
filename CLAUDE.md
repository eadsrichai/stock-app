# CLAUDE.md — StockApp

ระบบคลังสินค้าเบิกจ่าย (Warehouse Stock Management). UI ภาษาไทยทั้งหมด, ไม่มี auth ใน MVP, คลังเดียว.
ข้อกำหนดฉบับเต็มอยู่ที่ **`docs/spec.md`** — ใช้เป็นแหล่งความจริงของ feature/acceptance criteria และแผน 5 Phases.

---

## Tech Stack

| ส่วน | เทคโนโลยี |
|------|-----------|
| Framework | Next.js **16** (App Router, Turbopack) + React 19 + TypeScript |
| ORM / DB | Prisma **7** + PostgreSQL 18 |
| Styling | Tailwind CSS **v4** + shadcn/ui (Radix, preset `radix-nova`, base color neutral, icons `lucide`) |
| Package Manager | **pnpm** (v11) |
| Script runner | `tsx` (สำหรับ seed และสคริปต์ TS) |

---

## Common Commands

```bash
pnpm dev              # dev server (Turbopack)
pnpm build            # production build
pnpm start            # รัน production build
pnpm lint             # ESLint (Next 16 ใช้ `eslint` ตรง ๆ — ไม่มี `next lint` แล้ว)

# Database (Prisma 7)
pnpm exec prisma migrate dev --name <ชื่อ>   # สร้าง + apply migration
pnpm exec prisma generate                     # generate client -> lib/generated/prisma
pnpm exec prisma migrate reset                # ล้าง DB + apply ใหม่ + auto-seed
pnpm db:seed                                  # seed ข้อมูลตัวอย่าง (= tsx prisma/seed.ts)
pnpm exec prisma studio                       # เปิด GUI ดูข้อมูล

# เพิ่ม shadcn component
pnpm dlx shadcn@latest add <ชื่อ component>
```

---

## Project Structure

```
app/                      # App Router (page.tsx = Dashboard)
  (auth)/                  # route group หน้า auth (login/register/forgot/reset) — ไม่มี sidebar
  api/auth/[...all]/       # Better Auth Next.js handler (GET/POST)
  products/               # F1 จัดการสินค้า (CRUD + ค้นหา/กรอง)
  stock-in/                # F2 รับสินค้าเข้า
  stock-out/               # F3 เบิกจ่ายสินค้า
  history/                 # F5 ประวัติการเคลื่อนไหว
  reports/                 # รายงานสต็อก 14 วัน (รับเข้า/เบิกจ่าย/มูลค่า + กราฟ + top movers)
  users/                   # รายชื่อผู้ใช้ในระบบ (จากตาราง Better Auth user)
  settings/                # ตั้งค่าบัญชี (แก้ชื่อ + เปลี่ยนรหัสผ่าน) — server ดึง session, form เป็น client
components/
  ui/                     # shadcn components (button.tsx, ...)
  layout/                 # AppShell (sidebar 2 กลุ่ม + topbar, user-menu dropdown, mobile nav)
  products/               # ฟอร์ม/ปุ่ม/badge เฉพาะหน้าสินค้า
  stock/                  # ฟอร์ม Stock In / Stock Out
  history/                # filter bar หน้าประวัติ
  settings/               # ฟอร์มตั้งค่าบัญชี (client, ใช้ authClient)
lib/
  utils.ts                # cn() helper
  prisma.ts               # Prisma Client singleton (globalThis กัน hot-reload) — import จากที่นี่ที่เดียว
  format.ts                # ตัวช่วย format เลข/เงิน/วันที่ (th-TH)
  actions/                 # Server Actions ("use server") — products.ts, stock.ts, types.ts (ActionState)
  generated/prisma/       # Prisma Client ที่ถูก generate (gitignored — อย่าแก้มือ)
prisma/
  schema.prisma           # data model
  seed.ts                 # seed SKU-1001..1007
  migrations/              # migration history
.claude/commands/         # slash commands: /add-product, /stock-report, /db-reset
docs/spec.md              # สเปคฉบับเต็ม
project-ui/                # ต้นแบบดีไซน์ (PNTC Stock — teal/amber, Inter+Anuphan) อ้างอิงเท่านั้น ไม่ใช่ source of truth ของโค้ด
prisma.config.ts          # config ของ Prisma 7 (โหลด .env, ชี้ schema/seed)
.env                      # DATABASE_URL (gitignored)
```

---

## Conventions (สำคัญ — ต้องทำตาม)

- **ห้ามใส่ semicolon** ในไฟล์ TypeScript/JavaScript ทุกไฟล์ (ยกเว้น `next-env.d.ts` ที่ auto-generate)
- **UI ภาษาไทยทั้งหมด** — ข้อความ error, toast, label ทุกอย่างเป็นภาษาไทย
- **import alias `@/*`** ชี้ที่ root ของโปรเจกต์ (เช่น `@/lib/utils`, `@/components/ui/button`)
- **Dark/Light mode** ผ่าน `next-themes` (`attribute="class"`, default `system`) — `ThemeProvider` ครอบทั้งแอปใน `app/layout.tsx`,
  ปุ่มสลับอยู่ที่ `components/layout/theme-toggle.tsx` (มุมขวาบน). สี dark คุมผ่าน `.dark { ... }` ใน `app/globals.css`
  (sidebar คงเป็นโทนมืดเสมอทั้งสองธีมตามดีไซน์ต้นแบบ) — ต้องเก็บค่าสี dark ให้ครบทุกครั้งที่เพิ่มสี/component ใหม่
- ยึดตาม `docs/spec.md` เสมอ; ถ้ามีข้อตัดสินใจใหม่ให้บันทึกไว้ที่นี่

---

## Database

- Postgres รันใน Docker container **`stockapp-postgres`** (`postgres:18`)
- **host port `5434`** → container 5432 (ระวัง: ไม่ใช่ 5432 มาตรฐาน)
- credentials: user `stockuser` / pass `stockpass` / db `stockdb`
- `DATABASE_URL="postgresql://stockuser:stockpass@localhost:5434/stockdb?schema=public"` (ใน `.env`)
- query ตรงผ่าน CLI: `docker exec -i stockapp-postgres psql -U stockuser -d stockdb`
  (ใช้ pipe stdin เมื่อ SQL มี double-quote identifier เพราะ PowerShell ทำ quote พัง)

### Data Model (สรุป — ดูเต็มใน schema.prisma)

- `Product` (id, sku unique, name, category, unit, quantity, reorderPoint, price, timestamps)
- `StockTransaction` (id, productId, type `IN`/`OUT`, quantity, note?, createdAt)
- `enum TransactionType { IN, OUT }`

### ข้อตัดสินใจที่ยึดถือ

- **`quantity` เป็น source of truth** — ปรับผ่าน Stock In/Out เท่านั้น ห้ามแก้มือ
- **ทุกการปรับสต็อกต้องสร้าง `StockTransaction` คู่กันเสมอ** (เพื่อ audit) — ให้อยู่ใน `prisma.$transaction` เดียวกัน
- **Stock Out ต้องกันเบิกเกิน** ภายใน `$transaction` (กัน race condition) — error ไทย "จำนวนคงเหลือไม่เพียงพอ"
- **`onDelete: Restrict`** บน StockTransaction → Product — ลบสินค้าที่มีประวัติ transaction ไม่ได้ (ป้องกัน audit trail หาย). F1 Delete ต้อง handle error นี้ด้วยข้อความไทย
- `id` = `Int autoincrement`; `price` = `Decimal(12,2)`; `quantity`/`reorderPoint` default `0`
- "ใกล้หมด" = `quantity <= reorderPoint` (รวม boundary เท่ากับ)

---

## Gotchas (เจอมาแล้ว — อย่าพลาดซ้ำ)

- **Prisma 7 ใช้ driver adapter** — import จาก **`@/lib/generated/prisma/client`** (ไม่ใช่ `@prisma/client`)
  และต้องส่ง adapter เสมอ:
  ```ts
  import { PrismaPg } from "@prisma/adapter-pg"
  import { PrismaClient } from "@/lib/generated/prisma/client"
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) })
  ```
  (`new PrismaClient()` เปล่า ๆ typecheck ไม่ผ่าน). Singleton อยู่ที่ `lib/prisma.ts` (globalThis กัน hot-reload) — ทั้งแอป import `prisma` จากที่นี่ที่เดียว
- **Prisma 7 datasource url อยู่ใน `prisma.config.ts`** (อ่านจาก `process.env` ผ่าน `dotenv`) ไม่ได้อยู่ใน `schema.prisma`
- **pnpm บล็อก build script** ของ native deps — ถ้าเจอ `ERR_PNPM_IGNORED_BUILDS` ให้ตั้ง `allowBuilds: { <pkg>: true }` ใน `pnpm-workspace.yaml` แล้ว `pnpm install` ใหม่ (ตอนนี้ approve ไว้แล้ว: sharp, unrs-resolver, @prisma/engines, prisma, esbuild)
- **shadcn CLI v3** ค้างที่ interactive prompt แม้ใส่ `--yes` — ต้องระบุ `--template next --base radix --preset nova` ให้ครบ ไม่งั้นค้างที่ prompt เลือก preset/monorepo
- **PowerShell** ไม่รองรับ `&&`, `\` ต่อบรรทัด, และ `head/tail` — ใช้ `;`+`if ($?)`, บรรทัดเดียว, `Select-Object -First/-Last`
