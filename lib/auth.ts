import { betterAuth } from "better-auth"
import { prismaAdapter } from "better-auth/adapters/prisma"
import { prisma } from "@/lib/prisma"

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  session: {
    // เก็บ session (รวม role) ไว้ใน cookie cache 5 นาที — ให้ proxy อ่าน role ได้โดยไม่ต้อง query DB
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,
    },
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "user",
        // ห้าม client กำหนด role เองตอนสมัคร/แก้โปรไฟล์ (กันยกระดับสิทธิ์)
        input: false,
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    sendResetPassword: async ({ user, url }) => {
      // Dev mode — log reset link ใน console แทนการส่งอีเมลจริง
      console.log("\n========================================")
      console.log("[Better Auth] รีเซ็ตรหัสผ่าน")
      console.log(`อีเมล: ${user.email}`)
      console.log(`ลิงก์รีเซ็ต: ${url}`)
      console.log("========================================\n")
    },
  },
})
