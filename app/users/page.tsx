import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { formatDate } from "@/lib/format"
import { Card } from "@/components/ui/card"

export const dynamic = "force-dynamic"

const roleLabels: Record<string, string> = {
  admin: "ผู้ดูแลระบบ",
  user: "ผู้ใช้งาน",
  staff: "พนักงาน",
}

export default async function UsersPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect("/login")
  if (session.user.role !== "admin") redirect("/")

  const users = await prisma.user.findMany({ orderBy: { createdAt: "asc" } })

  return (
    <div>
      <h1 className="text-2xl font-bold">ผู้ใช้งาน</h1>
      <p className="mb-6 mt-1 text-[13.5px] text-muted-foreground">
        บัญชีผู้ใช้ทั้งหมดในระบบ ({users.length} คน)
      </p>

      <Card className="overflow-hidden rounded-2xl border border-border py-0">
        <div className="overflow-x-auto">
          <div className="min-w-[640px]">
            <div className="grid grid-cols-[1.4fr_1.4fr_110px_140px] gap-2.5 bg-secondary/60 px-5 py-3.5 text-[11.5px] font-bold whitespace-nowrap text-muted-foreground">
              <span>ผู้ใช้</span>
              <span>อีเมล</span>
              <span>บทบาท</span>
              <span>สมัครเมื่อ</span>
            </div>

            {users.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-muted-foreground">
                ยังไม่มีผู้ใช้งานในระบบ
              </p>
            ) : (
              users.map((u) => (
                <div
                  key={u.id}
                  className="grid grid-cols-[1.4fr_1.4fr_110px_140px] items-center gap-2.5 border-t border-border px-5 py-3.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-teal-light to-brand-teal text-[13px] font-bold text-white">
                      {u.name.trim().charAt(0).toUpperCase() || "U"}
                    </div>
                    <span className="truncate text-[13.5px] font-bold">{u.name}</span>
                  </div>
                  <span className="truncate text-[13px] text-muted-foreground">{u.email}</span>
                  <span className="w-fit rounded-lg bg-secondary px-2.5 py-1 text-[11.5px] font-bold text-secondary-foreground">
                    {roleLabels[u.role] ?? u.role}
                  </span>
                  <span className="text-[13px] whitespace-nowrap text-muted-foreground">
                    {formatDate(u.createdAt)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </Card>
    </div>
  )
}
