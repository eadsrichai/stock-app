import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { SettingsForm } from "@/components/settings/settings-form"

export const dynamic = "force-dynamic"

export default async function SettingsPage() {
  const session = await auth.api.getSession({ headers: await headers() })

  if (!session) {
    redirect("/login")
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold">ตั้งค่าบัญชี</h1>
      <p className="mb-6 mt-1 text-[13.5px] text-muted-foreground">
        จัดการข้อมูลส่วนตัวและความปลอดภัยของบัญชี
      </p>

      <SettingsForm name={session.user.name} email={session.user.email} />
    </div>
  )
}
