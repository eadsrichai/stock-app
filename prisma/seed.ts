import "dotenv/config"
import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient, TransactionType } from "../lib/generated/prisma/client"

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  throw new Error("DATABASE_URL ไม่ถูกตั้งค่า — ตรวจสอบไฟล์ .env")
}

const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

type SeedMovement = {
  type: TransactionType
  quantity: number
  note: string
}

type SeedProduct = {
  sku: string
  name: string
  category: string
  unit: string
  reorderPoint: number
  price: string
  movements: SeedMovement[]
}

// สินค้าตัวอย่าง SKU-1001 ถึง SKU-1007 หลายหมวดหมู่
// ยอดคงเหลือคำนวณจาก movements (IN - OUT) เพื่อให้ทุกยอดมี StockTransaction คู่กันเสมอ (audit)
// ตั้งใจให้ SKU-1002 / SKU-1003 / SKU-1005 ต่ำกว่าหรือเท่ากับ reorderPoint เพื่อทดสอบการแจ้งเตือน
const seedProducts: SeedProduct[] = [
  {
    sku: "SKU-1001",
    name: "กระดาษถ่ายเอกสาร A4 80 แกรม",
    category: "เครื่องเขียน",
    unit: "รีม",
    reorderPoint: 20,
    price: "120.00",
    movements: [
      { type: TransactionType.IN, quantity: 150, note: "ยอดยกมาต้นงวด" },
      { type: TransactionType.OUT, quantity: 30, note: "เบิกแผนกบัญชี" },
    ],
  },
  {
    sku: "SKU-1002",
    name: "ปากกาลูกลื่น สีน้ำเงิน",
    category: "เครื่องเขียน",
    unit: "กล่อง",
    reorderPoint: 15,
    price: "85.50",
    movements: [
      { type: TransactionType.IN, quantity: 20, note: "ยอดยกมาต้นงวด" },
      { type: TransactionType.OUT, quantity: 12, note: "เบิกฝ่ายขาย" },
    ],
  },
  {
    sku: "SKU-1003",
    name: "ตลับหมึกพิมพ์ HP 680 สีดำ",
    category: "อุปกรณ์สำนักงาน",
    unit: "ตลับ",
    reorderPoint: 10,
    price: "450.00",
    movements: [{ type: TransactionType.IN, quantity: 10, note: "ยอดยกมาต้นงวด" }],
  },
  {
    sku: "SKU-1004",
    name: "กล่องกระดาษลูกฟูก 3 ชั้น",
    category: "บรรจุภัณฑ์",
    unit: "ใบ",
    reorderPoint: 50,
    price: "12.75",
    movements: [{ type: TransactionType.IN, quantity: 300, note: "ยอดยกมาต้นงวด" }],
  },
  {
    sku: "SKU-1005",
    name: "น้ำยาถูพื้น กลิ่นตะไคร้ 5 ลิตร",
    category: "อุปกรณ์ทำความสะอาด",
    unit: "แกลลอน",
    reorderPoint: 12,
    price: "165.00",
    movements: [
      { type: TransactionType.IN, quantity: 18, note: "ยอดยกมาต้นงวด" },
      { type: TransactionType.OUT, quantity: 13, note: "เบิกทีมแม่บ้าน" },
    ],
  },
  {
    sku: "SKU-1006",
    name: "ไฟฉาย LED แบบชาร์จได้",
    category: "อุปกรณ์ไฟฟ้า",
    unit: "อัน",
    reorderPoint: 8,
    price: "220.00",
    movements: [{ type: TransactionType.IN, quantity: 25, note: "ยอดยกมาต้นงวด" }],
  },
  {
    sku: "SKU-1007",
    name: "ถุงมือยางอเนกประสงค์",
    category: "อุปกรณ์ทำความสะอาด",
    unit: "แพ็ค",
    reorderPoint: 20,
    price: "45.00",
    movements: [
      { type: TransactionType.IN, quantity: 60, note: "ยอดยกมาต้นงวด" },
      { type: TransactionType.OUT, quantity: 20, note: "เบิกแผนกครัว" },
    ],
  },
]

// เวลาเริ่มต้นสมมติ เพื่อให้ประวัติเรียงลำดับ เก่า -> ใหม่ ได้ชัดเจน (แต่ละรายการห่างกัน 1 ชั่วโมง)
const baseTime = new Date("2026-06-20T01:00:00.000Z").getTime()
const hourMs = 60 * 60 * 1000
let sequence = 0

function currentQuantity(movements: SeedMovement[]): number {
  return movements.reduce(
    (total, m) => (m.type === TransactionType.IN ? total + m.quantity : total - m.quantity),
    0,
  )
}

async function main() {
  // ล้างข้อมูลเดิมก่อน seed ใหม่ — ต้องลบ StockTransaction ก่อน Product เพราะ FK เป็น onDelete: Restrict
  await prisma.stockTransaction.deleteMany()
  await prisma.product.deleteMany()

  for (const p of seedProducts) {
    await prisma.product.create({
      data: {
        sku: p.sku,
        name: p.name,
        category: p.category,
        unit: p.unit,
        reorderPoint: p.reorderPoint,
        price: p.price,
        quantity: currentQuantity(p.movements),
        transactions: {
          create: p.movements.map((m) => ({
            type: m.type,
            quantity: m.quantity,
            note: m.note,
            createdAt: new Date(baseTime + sequence++ * hourMs),
          })),
        },
      },
    })
  }

  const products = await prisma.product.findMany({ orderBy: { sku: "asc" } })
  const transactionCount = await prisma.stockTransaction.count()
  const lowStock = products.filter((p) => p.quantity <= p.reorderPoint)

  console.log(`✓ Seed สำเร็จ: ${products.length} สินค้า, ${transactionCount} รายการเคลื่อนไหว`)
  console.log(`✓ สินค้าใกล้หมด (quantity ≤ reorderPoint): ${lowStock.length} รายการ`)
  for (const item of lowStock) {
    console.log(`  - ${item.sku} ${item.name} — คงเหลือ ${item.quantity}/${item.reorderPoint} ${item.unit}`)
  }
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (error) => {
    console.error(error)
    await prisma.$disconnect()
    process.exit(1)
  })
