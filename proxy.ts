import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { getSessionCookie, getCookieCache } from "better-auth/cookies"

const publicPaths = ["/login", "/register", "/forgot-password", "/reset-password"]
const adminPaths = ["/users"]

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const sessionCookie = getSessionCookie(request)
  const isPublicPath = publicPaths.includes(pathname)

  // ยังไม่ login และพยายามเข้าหน้าที่ต้องยืนยันตัวตน -> ไป /login
  if (!sessionCookie && !isPublicPath) {
    return NextResponse.redirect(new URL("/login", request.url))
  }

  // login แล้วแต่ยังพยายามเข้า public path (login/register ฯลฯ) -> ไปหน้าแรก
  if (sessionCookie && isPublicPath) {
    return NextResponse.redirect(new URL("/", request.url))
  }

  // หน้า admin-only: เช็ค role จาก cookie cache (best-effort — ถ้า cache ว่างให้ page guard จัดการต่อ)
  const isAdminPath = adminPaths.some((p) => pathname === p || pathname.startsWith(`${p}/`))
  if (sessionCookie && isAdminPath) {
    const cached = await getCookieCache(request)
    const role = (cached?.user as { role?: string } | undefined)?.role
    if (cached && role !== "admin") {
      return NextResponse.redirect(new URL("/", request.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
}
