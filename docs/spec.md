# StockApp — Specification

ระบบคลังสินค้าเบิกจ่าย (Warehouse Stock Management) — เอกสารข้อกำหนดและแผนพัฒนา

---

## 1. ภาพรวมระบบ (System Overview)

**StockApp** คือระบบจัดการคลังสินค้าเบิกจ่ายสำหรับทีมคลัง ใช้ติดตามสินค้าคงคลัง บันทึกการรับเข้า–เบิกจ่าย และเห็นภาพรวมสต็อกพร้อมแจ้งเตือนสินค้าใกล้หมดแบบเรียลไทม์

### เป้าหมาย
- จัดการรายการสินค้า (Product) พร้อม SKU แบบครบวงจร
- บันทึกการเคลื่อนไหวสต็อกทุกครั้ง (รับเข้า / เบิกจ่าย) และตรวจสอบย้อนหลังได้
- ป้องกันการเบิกจ่ายเกินจำนวนที่มีในคลัง
- แสดง Dashboard สรุปสถานะและแจ้งเตือนสินค้าที่ถึงจุดสั่งซื้อ

### ขอบเขต MVP (Scope)
- **มีระบบ Auth (Better Auth)**: login / register / forgot-password / reset-password + guard ทุกหน้าด้วย proxy (Next.js 16)
- **UI ภาษาไทยทั้งหมด**
- Single warehouse (คลังเดียว)

### นอกขอบเขต MVP (Out of Scope)
- **Role / Permission** — ยังไม่มีการแบ่งสิทธิ์ผู้ใช้ในเวอร์ชันแรก (ออกแบบเผื่อเพิ่มภายหลัง) ทุกผู้ใช้ที่ login แล้วมีสิทธิ์เท่ากัน

### Tech Stack
| ส่วน | เทคโนโลยี |
|------|-----------|
| Framework | Next.js 16 (App Router) + TypeScript |
| ORM / DB | Prisma + PostgreSQL |
| Styling | Tailwind CSS v4 + shadcn/ui |
| Package Manager | pnpm |
| Container | Docker (multi-stage, standalone output) |
| CI/CD | GitHub Actions + ghcr.io |
| Deploy | VPS Ubuntu + Nginx + Let's Encrypt |

### สถาปัตยกรรมโดยรวม
```
Browser (Thai UI)
   │
   ▼
Next.js App Router  ──►  Server Actions  ──►  Prisma  ──►  PostgreSQL
   │                          │
   ├─ /            Dashboard   ├─ product CRUD
   ├─ /products    จัดการสินค้า  ├─ stockIn
   ├─ /stock-in    รับเข้า       └─ stockOut (guard: กันเบิกเกิน ด้วย $transaction)
   ├─ /stock-out   เบิกจ่าย
   └─ /history     ประวัติ
```

---

## 2. Data Model

### Product
| Field | Type | หมายเหตุ |
|-------|------|----------|
| `id` | String / Int (PK) | Primary key |
| `sku` | String **unique** | รหัสสินค้า ห้ามซ้ำ |
| `name` | String | ชื่อสินค้า |
| `category` | String | หมวดหมู่ (ใช้กรอง/จัดกลุ่ม) |
| `unit` | String | หน่วยนับ เช่น ชิ้น / กล่อง / แพ็ค |
| `quantity` | Int | จำนวนคงเหลือปัจจุบัน (อัปเดตจาก transaction) |
| `reorderPoint` | Int | จุดสั่งซื้อขั้นต่ำ — กำหนดต่อสินค้า |
| `price` | Decimal / Float | ราคา/ต้นทุน (ใช้คำนวณมูลค่าสต็อก) |
| `createdAt` | DateTime | สร้างเมื่อ |
| `updatedAt` | DateTime | แก้ไขล่าสุด |

### StockTransaction
| Field | Type | หมายเหตุ |
|-------|------|----------|
| `id` | String / Int (PK) | Primary key |
| `productId` | FK → Product | สินค้าที่เกี่ยวข้อง |
| `type` | `TransactionType` (enum) | `IN` = รับเข้า, `OUT` = เบิกจ่าย |
| `quantity` | Int | จำนวนที่เคลื่อนไหว (> 0) |
| `note` | String? | หมายเหตุ/อ้างอิง (optional) |
| `createdAt` | DateTime | บันทึกเมื่อ |

### Enum
```prisma
enum TransactionType {
  IN
  OUT
}
```

### ความสัมพันธ์
- `Product 1 ── * StockTransaction` (สินค้าหนึ่งตัวมีได้หลายรายการเคลื่อนไหว)
- ลบสินค้า → พิจารณา cascade หรือ block ถ้ามี transaction (ดู acceptance criteria)

---

## 3. ฟีเจอร์ทั้งหมด + Acceptance Criteria

### F1 — จัดการสินค้า (Product CRUD)
- **Create**: เพิ่มสินค้าใหม่ด้วย SKU, ชื่อ, หมวดหมู่, หน่วย, ราคา, reorderPoint
- **Read**: แสดงรายการสินค้าแบบตาราง + ค้นหา + กรองตามหมวดหมู่
- **Update**: แก้ไขข้อมูลสินค้า
- **Delete**: ลบสินค้า

**Acceptance Criteria**
- [x] SKU ต้องไม่ซ้ำ — ถ้าซ้ำแสดง error ภาษาไทย ไม่บันทึก
- [x] ฟิลด์บังคับ (sku, name) ว่างไม่ได้ — validate ทั้ง client + server
- [x] `quantity` เริ่มต้น = 0 เมื่อสร้างสินค้าใหม่ (ปรับผ่าน Stock In เท่านั้น)
- [x] ตารางแสดง badge "ใกล้หมด" เมื่อ `quantity ≤ reorderPoint`
- [x] ค้นหาด้วยชื่อ/SKU และกรองหมวดหมู่ทำงานถูกต้อง

### F2 — รับสินค้าเข้าคลัง (Stock In)
- เลือกสินค้า + ระบุจำนวน + หมายเหตุ → เพิ่มจำนวนคงเหลือ

**Acceptance Criteria**
- [x] `quantity` > 0 เท่านั้น
- [x] บันทึกเสร็จ → `Product.quantity` เพิ่มตามจำนวน และสร้าง `StockTransaction{type: IN}`
- [x] อัปเดตยอดและสร้าง transaction อยู่ใน `prisma.$transaction` เดียวกัน
- [x] แสดง toast ยืนยันผลภาษาไทย

### F3 — เบิกจ่ายสินค้า (Stock Out) + กันเบิกเกิน
- เลือกสินค้า + ระบุจำนวน + หมายเหตุ → ลดจำนวนคงเหลือ

**Acceptance Criteria**
- [x] `quantity` > 0 เท่านั้น
- [x] **กันเบิกเกิน**: ถ้าจำนวนที่เบิก > จำนวนคงเหลือ → ปฏิเสธ + error ภาษาไทย ("จำนวนคงเหลือไม่เพียงพอ")
- [x] เช็กยอด + ตัดยอด + สร้าง transaction ภายใน `prisma.$transaction` เดียวกัน (กัน race condition)
- [x] เบิกพอดี/น้อยกว่า → `Product.quantity` ลดถูกต้อง สร้าง `StockTransaction{type: OUT}`

### F4 — Dashboard + แจ้งเตือนสินค้าใกล้หมด
- การ์ดสรุป + รายการใกล้หมด + ความเคลื่อนไหวล่าสุด

**Acceptance Criteria**
- [x] การ์ดสรุป: จำนวน SKU ทั้งหมด, มูลค่าสต็อกรวม (Σ quantity × price), จำนวนรายการใกล้หมด
- [x] รายการใกล้หมด: แสดงสินค้าที่ `quantity ≤ reorderPoint`
- [x] ความเคลื่อนไหวล่าสุด: Stock In/Out ล่าสุด ~10 รายการ (เรียงใหม่→เก่า)
- [x] ตัวเลขทุกการ์ดถูกต้องตรงกับข้อมูลจริงใน DB

### F5 — ประวัติการเคลื่อนไหว (History)
- ตารางรายการเคลื่อนไหวทั้งหมด + ตัวกรอง

**Acceptance Criteria**
- [x] แสดงทุก transaction เรียงใหม่→เก่า
- [x] กรองตาม: สินค้า, ประเภท (IN/OUT), ช่วงวันที่
- [x] แต่ละแถวแสดง: วันที่, สินค้า, ประเภท, จำนวน, หมายเหตุ

---

## 4. แผนการพัฒนา (5 Phases)

### Phase 1 — Foundation (วันที่ 1)
วางรากฐานโปรเจกต์ให้รันได้และมีข้อมูลทดสอบ

- [x] ตั้งโปรเจกต์ Next.js 16 (App Router) + TypeScript ด้วย pnpm
- [x] ติดตั้ง & ตั้งค่า Tailwind CSS v4 + shadcn/ui
- [x] ติดตั้ง Prisma + สร้าง schema: `Product`, `StockTransaction`, `enum TransactionType{IN,OUT}`
- [x] ตั้งค่า `.env` → `DATABASE_URL` เชื่อมต่อ PostgreSQL
- [x] รัน migration ครั้งแรก (`prisma migrate dev`)
- [x] เขียน `prisma/seed.ts` seed ข้อมูลตัวอย่าง **SKU-1001 ถึง SKU-1007** (หลายหมวด, บางตัวตั้งใจให้ต่ำกว่า reorderPoint)
- [x] รัน seed + ยืนยันข้อมูลเข้า DB
- [x] วาง `CLAUDE.md` (สมองของโปรเจกต์): โครงสร้าง, คำสั่งที่ใช้บ่อย, convention, tech stack

### Phase 2 — Core Features (วันที่ 2)
พัฒนาฟีเจอร์หลักให้ครบตาม acceptance criteria

- [x] Layout + sidebar navigation ภาษาไทย
- [x] CRUD สินค้าครบวงจร (Create / Read / Update / Delete) + ค้นหา + กรองหมวดหมู่
- [x] Server Action `stockIn` — เพิ่มยอด + สร้าง transaction ใน `$transaction`
- [x] Server Action `stockOut` — กันเบิกเกินด้วย `prisma.$transaction`
- [x] หน้า Stock In / Stock Out (ฟอร์ม + validation + toast)
- [x] Dashboard: การ์ดสรุป + รายการใกล้หมด + ความเคลื่อนไหวล่าสุด
- [x] หน้า History + ตัวกรอง (สินค้า / ประเภท / ช่วงวันที่)
- [x] Custom Slash Commands สำหรับงานที่ทำบ่อย (เช่น `/add-product`, `/stock-report`, `/db-reset`)
- [x] ระบบ Auth (Better Auth): login / register / forgot-password / reset-password + guard ทุกหน้าด้วย proxy (Next.js 16)

### Phase 3 — Agentic Quality (วันที่ 3)
ยกระดับคุณภาพด้วยเครื่องมือ agentic

- [ ] Sub-agent: **code-reviewer** — รีวิว diff หา bug/simplification
- [ ] Sub-agent: **test-writer** — เขียน/เติม test ให้ server actions และ business logic
- [ ] Sub-agent: **security-auditor** — ตรวจช่องโหว่ (input validation, SQL injection surface, secrets)
- [ ] MCP integration: **PostgreSQL MCP** — query DB ตรงจากผู้ช่วย
- [ ] MCP integration: **GitHub MCP** — จัดการ issue/PR
- [ ] Hooks: รัน **lint / format / test อัตโนมัติ** หลังแก้ไขโค้ด (post-edit hook)

### Phase 4 — Team & Containerization (วันที่ 4)
เตรียมทำงานเป็นทีมและ containerize

- [ ] แชร์ `.claude/` config (agents, commands, hooks) ผ่าน Git ให้ทีมใช้ร่วมกัน
- [ ] Git workflow: commit message convention (Conventional Commits)
- [ ] PR template + code review checklist
- [ ] `Dockerfile` multi-stage build ใช้ Next.js **standalone output**
- [ ] `docker-compose.yml` — service `app` + `postgres` (+ volume, healthcheck)
- [ ] CI ด้วย GitHub Actions: `build` + `push` image ไป **ghcr.io**

### Phase 5 — Production (วันที่ 5)
Deploy ขึ้น production พร้อมความปลอดภัยและการดูแล

- [ ] Deploy บน VPS Ubuntu: SSH hardening (disable root/password login, key-only), UFW firewall
- [ ] Nginx reverse proxy → Next.js app
- [ ] HTTPS ด้วย Let's Encrypt (certbot, auto-renew)
- [ ] CD อัตโนมัติ: pull image ใหม่จาก ghcr.io + **zero-downtime restart**
- [ ] Backup/Rollback strategy: dump PostgreSQL ตามรอบ + rollback ไป image เดิมได้
- [ ] Monitoring: health check endpoint + alert เมื่อ service ล่ม

---

## ภาคผนวก — ข้อตัดสินใจ (Decisions)
- มูลค่าสต็อกคำนวณจาก `price` (ต้นทุน/ราคาต่อหน่วย) × `quantity`
- `quantity` ของสินค้าเป็น source of truth ที่ปรับผ่าน Stock In/Out เท่านั้น (ไม่แก้มือ)
- ทุกการปรับสต็อกต้องเกิดคู่กับ `StockTransaction` เสมอ เพื่อ audit ย้อนหลัง
- Seed data ครอบคลุม SKU-1001 … SKU-1007 โดยมีบางรายการต่ำกว่า `reorderPoint` เพื่อทดสอบการแจ้งเตือน
