import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

// health check ต้องเช็ก DB สด ๆ ทุกครั้ง — ห้าม cache
export const dynamic = "force-dynamic"

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`
    return NextResponse.json({ status: "ok", database: "connected" })
  } catch (error) {
    console.error("Health check ล้มเหลว — ต่อฐานข้อมูลไม่ได้", error)
    return NextResponse.json(
      { status: "error", database: "disconnected" },
      { status: 503 },
    )
  }
}
