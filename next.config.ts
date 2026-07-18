import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // สร้าง standalone build สำหรับ Docker — รวม dependencies ที่จำเป็นไว้ใน .next/standalone
  output: "standalone",
}

export default nextConfig
