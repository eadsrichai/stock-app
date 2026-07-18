"use client"

import { useState } from "react"
import Link from "next/link"
import { Loader2, MailCheck, ArrowLeft } from "lucide-react"
import { authClient } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("")
  const [error, setError] = useState("")
  const [isPending, setIsPending] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError("")
    setIsPending(true)

    const { error } = await authClient.requestPasswordReset({
      email,
      redirectTo: "/reset-password",
    })

    if (error) {
      setError("ส่งคำขอไม่สำเร็จ กรุณาลองใหม่อีกครั้ง")
      setIsPending(false)
      return
    }

    setSent(true)
    setIsPending(false)
  }

  if (sent) {
    return (
      <Card className="w-full">
        <CardHeader className="items-center gap-2 text-center">
          <div className="flex size-11 items-center justify-center rounded-full bg-status-success-bg">
            <MailCheck className="size-5.5 text-status-success" />
          </div>
          <CardTitle className="text-xl">ตรวจสอบอีเมลของคุณ</CardTitle>
          <CardDescription>
            หากมีบัญชีที่ใช้อีเมล <span className="font-medium text-foreground">{email}</span>{" "}
            เราได้ส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ไปให้แล้ว
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline" className="w-full gap-2">
            <Link href="/login">
              <ArrowLeft className="size-4" />
              กลับไปหน้าเข้าสู่ระบบ
            </Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="w-full">
      <CardHeader className="gap-1.5 text-center">
        <CardTitle className="text-xl">ลืมรหัสผ่าน</CardTitle>
        <CardDescription>กรอกอีเมลที่ลงทะเบียนไว้ เพื่อรับลิงก์ตั้งรหัสผ่านใหม่</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="email">อีเมล</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={isPending}
            />
          </div>

          {error && <p className="text-sm text-status-danger">{error}</p>}

          <Button type="submit" className="mt-1 gap-2" disabled={isPending}>
            {isPending && <Loader2 className="size-4 animate-spin" />}
            {isPending ? "กำลังส่ง..." : "ส่งลิงก์ตั้งรหัสผ่านใหม่"}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            <Link href="/login" className="font-medium text-primary hover:underline">
              กลับไปหน้าเข้าสู่ระบบ
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  )
}
