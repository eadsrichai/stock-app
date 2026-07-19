<#
    local-ssh-setup.ps1 — ตั้งค่า SSH key + config บนเครื่อง local (Windows 10/11)
    สำหรับเชื่อมต่อ VPS ของ StockApp ผ่าน alias "stockapp"

    ต้องมี OpenSSH Client (Windows 10/11 มีมาให้ — ถ้าไม่มีติดตั้งจาก
    Settings > Optional Features > OpenSSH Client)

    วิธีรัน (บนเครื่องของคุณเอง ไม่ใช่บน server):
        powershell -ExecutionPolicy Bypass -File local-ssh-setup.ps1

    สคริปต์ปลอดภัยต่อการรันซ้ำ (idempotent) — ไม่ทับ key/config เดิม
#>

# หยุดทันทีเมื่อเจอ error (เทียบเท่า set -e ของ bash)
$ErrorActionPreference = "Stop"

# ---------- ค่าตั้งต้น ----------
$SshDir    = Join-Path $env:USERPROFILE ".ssh"
$KeyPath   = Join-Path $SshDir "stock_app_deploy"     # path ของ key pair
$KeyComment = "deploy@stock-app"                      # comment ท้าย public key
$SshConfig = Join-Path $SshDir "config"               # ไฟล์ config
$Alias     = "stockapp"                               # alias (ssh stockapp)
$HostIp    = "202.28.55.176"                          # IP ของ VPS
$HostUser  = "deploy"                                 # user บน server
$HostPort  = "22"                                     # พอร์ต SSH

Write-Host "==> เริ่มตั้งค่า SSH ฝั่ง local (Windows)"

# ฟังก์ชันช่วยตั้ง permission แบบ Windows: ตัด inherit + ให้เฉพาะเจ้าของอ่าน/เขียน
function Set-OwnerOnlyAcl($path) {
    icacls $path /inheritance:r | Out-Null
    icacls $path /grant:r "$($env:USERNAME):(R,W)" | Out-Null
}

# ---------- เตรียมโฟลเดอร์ .ssh ----------
if (-not (Test-Path $SshDir)) {
    New-Item -ItemType Directory -Path $SshDir | Out-Null
}

# =====================================================================
# 1) สร้าง SSH key pair แบบ ED25519 (ข้ามถ้ามีอยู่แล้ว)
# =====================================================================
Write-Host "==> [1/3] สร้าง SSH key pair (ED25519)"
if (Test-Path $KeyPath) {
    Write-Host "    พบ key เดิมที่ $KeyPath แล้ว - ข้ามการสร้าง (กันเขียนทับ)"
} else {
    # -a 100 = จำนวนรอบ KDF เพิ่มความทนต่อการ brute-force passphrase
    ssh-keygen -t ed25519 -f $KeyPath -C $KeyComment -a 100
    Write-Host "    สร้าง key เรียบร้อย"
}
# ตั้ง permission ให้ private key (OpenSSH บน Windows ปฏิเสธถ้า permission หลวม)
Set-OwnerOnlyAcl $KeyPath

# =====================================================================
# 2) แสดง public key เพื่อ copy ไปวางบน server
# =====================================================================
Write-Host "==> [2/3] public key ของคุณ (copy ทั้งบรรทัดไปวางใน authorized_keys บน server):"
Write-Host "--------------------------------------------------------------------"
Get-Content "$KeyPath.pub"
Write-Host "--------------------------------------------------------------------"
Write-Host "    วิธี copy อัตโนมัติ (Windows ไม่มี ssh-copy-id ใช้คำสั่งนี้แทน):"
Write-Host "      Get-Content `"$KeyPath.pub`" | ssh $HostUser@$HostIp `"mkdir -p ~/.ssh && chmod 700 ~/.ssh && cat >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys`""

# =====================================================================
# 3) เพิ่ม alias 'stockapp' ลง ~/.ssh/config (ข้ามถ้ามีอยู่แล้ว)
# =====================================================================
Write-Host "==> [3/3] ตั้งค่า alias '$Alias' ใน $SshConfig"
# สร้างไฟล์ config ถ้ายังไม่มี
if (-not (Test-Path $SshConfig)) {
    New-Item -ItemType File -Path $SshConfig | Out-Null
}
# เช็คว่ามี alias นี้อยู่แล้วหรือยัง (กันเพิ่มซ้ำ)
$existing = Select-String -Path $SshConfig -Pattern "^Host\s+$Alias\b" -Quiet
if ($existing) {
    Write-Host "    พบ alias '$Alias' ใน config อยู่แล้ว - ข้าม (กันเพิ่มซ้ำ)"
} else {
    # IdentitiesOnly กันไม่ให้ลองคีย์อื่นใน agent
    $configBlock = @"

# ===== StockApp VPS =====
Host $Alias
    HostName $HostIp
    User $HostUser
    Port $HostPort
    IdentityFile ~/.ssh/stock_app_deploy
    IdentitiesOnly yes
"@
    # เขียนเป็น UTF8 กัน BOM ทำให้ OpenSSH อ่าน config เพี้ยน
    Add-Content -Path $SshConfig -Value $configBlock -Encoding utf8
    Write-Host "    เพิ่ม alias '$Alias' เรียบร้อย"
}
Set-OwnerOnlyAcl $SshConfig

Write-Host ""
Write-Host "==> เสร็จสิ้น! หลังวาง public key บน server แล้ว ทดสอบด้วย:  ssh $Alias"
