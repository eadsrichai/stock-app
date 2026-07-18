# syntax=docker/dockerfile:1

# ---------- Base ----------
# Node 22 (Next 16 ต้องการ Node >= 20.9) บน Alpine เพื่อ image เล็ก
FROM node:22-alpine AS base
# เปิด corepack เพื่อใช้ pnpm ตาม packageManager/lockfile
RUN corepack enable
WORKDIR /app

# ---------- Dependencies ----------
# ติดตั้ง deps ทั้งหมด (รวม dev) แยก layer เพื่อ cache — เปลี่ยนโค้ดไม่ต้อง install ใหม่
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

# ---------- Builder ----------
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# generate Prisma client -> lib/generated/prisma (next build ไม่ทำให้อัตโนมัติ)
RUN pnpm exec prisma generate
# ปิด telemetry แล้ว build เป็น standalone (.next/standalone)
ENV NEXT_TELEMETRY_DISABLED=1
# DATABASE_URL แบบ placeholder เฉพาะตอน build — lib/prisma.ts โยน error ถ้าไม่มีค่านี้
# ทุกหน้าที่แตะ DB เป็น force-dynamic จึงไม่มีการต่อ DB จริงตอน build (ค่านี้ไม่หลุดไป stage runner)
ARG DATABASE_URL="postgresql://build:build@localhost:5432/build?schema=public"
ENV DATABASE_URL=$DATABASE_URL
RUN pnpm build

# ---------- Migrate ----------
# stage สำหรับ service migrate ใน compose — มี prisma CLI + tsx + schema + migrations + seed
# (stage runner เป็น standalone ไม่มีของพวกนี้) generate client เองเพื่อให้ seed.ts import ได้
FROM base AS migrate
COPY --from=deps /app/node_modules ./node_modules
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml prisma.config.ts ./
COPY prisma ./prisma
RUN pnpm exec prisma generate
# default command — ทับได้จาก compose
CMD ["sh", "-c", "pnpm exec prisma migrate deploy && pnpm exec prisma db seed"]

# ---------- Runner ----------
# runtime stage ผอม ๆ — ไม่มี pnpm/node_modules เต็มก้อน มีแค่ output ที่ trace มาแล้ว
FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
# รันด้วย non-root user เพื่อความปลอดภัย
RUN addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 nextjs

# standalone ไม่ได้ copy public/ และ .next/static/ ให้เอง ต้อง copy เพิ่ม
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
CMD ["node", "server.js"]
