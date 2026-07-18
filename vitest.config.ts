import { defineConfig } from "vitest/config"
import { fileURLToPath } from "node:url"

export default defineConfig({
  test: {
    // รันเฉพาะ unit test (ไฟล์ *.test.ts) — ไม่แตะ node_modules
    include: ["**/*.test.ts"],
    exclude: ["node_modules/**", ".next/**"],
    environment: "node",
  },
  resolve: {
    // รองรับ import alias "@/*" ให้ตรงกับ tsconfig
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
})
