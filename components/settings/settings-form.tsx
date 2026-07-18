"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"
import { authClient } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"

export function SettingsForm({ name, email }: { name: string; email: string }) {
  const router = useRouter()

  const [displayName, setDisplayName] = useState(name)
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileError, setProfileError] = useState("")

  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [savingPassword, setSavingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState("")

  async function handleProfileSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setProfileError("")

    const trimmed = displayName.trim()
    if (!trimmed) {
      setProfileError("กรุณากรอกชื่อที่แสดง")
      return
    }

    setSavingProfile(true)
    const { error } = await authClient.updateUser({ name: trimmed })
    setSavingProfile(false)

    if (error) {
      setProfileError("บันทึกข้อมูลไม่สำเร็จ กรุณาลองใหม่อีกครั้ง")
      return
    }

    toast.success("บันทึกข้อมูลส่วนตัวเรียบร้อย")
    router.refresh()
  }

  async function handlePasswordSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setPasswordError("")

    if (newPassword.length < 8) {
      setPasswordError("รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร")
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน")
      return
    }

    setSavingPassword(true)
    const { error } = await authClient.changePassword({
      currentPassword,
      newPassword,
      revokeOtherSessions: false,
    })
    setSavingPassword(false)

    if (error) {
      setPasswordError(
        error.code === "INVALID_PASSWORD"
          ? "รหัสผ่านปัจจุบันไม่ถูกต้อง"
          : "เปลี่ยนรหัสผ่านไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
      )
      return
    }

    toast.success("เปลี่ยนรหัสผ่านเรียบร้อย")
    setCurrentPassword("")
    setNewPassword("")
    setConfirmPassword("")
  }

  return (
    <div className="flex flex-col gap-5">
      <Card className="rounded-2xl border border-border">
        <CardHeader>
          <CardTitle className="text-[15px] font-bold">ข้อมูลส่วนตัว</CardTitle>
          <CardDescription>แก้ไขชื่อที่แสดงในระบบ</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleProfileSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="displayName">ชื่อที่แสดง</Label>
              <Input
                id="displayName"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                disabled={savingProfile}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email">อีเมล</Label>
              <Input id="email" type="email" value={email} disabled readOnly />
              <span className="text-[11.5px] text-muted-foreground">อีเมลไม่สามารถเปลี่ยนได้</span>
            </div>

            {profileError && <p className="text-sm text-status-danger">{profileError}</p>}

            <Button type="submit" className="w-fit gap-2" disabled={savingProfile}>
              {savingProfile && <Loader2 className="size-4 animate-spin" />}
              {savingProfile ? "กำลังบันทึก..." : "บันทึกการเปลี่ยนแปลง"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border border-border">
        <CardHeader>
          <CardTitle className="text-[15px] font-bold">เปลี่ยนรหัสผ่าน</CardTitle>
          <CardDescription>อัปเดตรหัสผ่านเพื่อความปลอดภัยของบัญชี</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="currentPassword">รหัสผ่านปัจจุบัน</Label>
              <Input
                id="currentPassword"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                disabled={savingPassword}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="newPassword">รหัสผ่านใหม่</Label>
              <Input
                id="newPassword"
                type="password"
                autoComplete="new-password"
                placeholder="อย่างน้อย 8 ตัวอักษร"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                disabled={savingPassword}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="confirmPassword">ยืนยันรหัสผ่านใหม่</Label>
              <Input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                disabled={savingPassword}
              />
            </div>

            {passwordError && <p className="text-sm text-status-danger">{passwordError}</p>}

            <Button type="submit" className="w-fit gap-2" disabled={savingPassword}>
              {savingPassword && <Loader2 className="size-4 animate-spin" />}
              {savingPassword ? "กำลังเปลี่ยน..." : "เปลี่ยนรหัสผ่าน"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
