#!/usr/bin/env bash
#
# setup-vps.sh — สคริปต์ตั้งค่าเริ่มต้นสำหรับ VPS CentOS 7 ใหม่เอี่ยม
# ต้องรันด้วยสิทธิ์ root (หรือ sudo)
#
# หมายเหตุความต่างของ CentOS 7 (อ่านก่อนรัน):
#   - กลุ่มที่ให้สิทธิ์ sudo บน CentOS คือ "wheel" ไม่ใช่ "sudo" แบบ Debian/Ubuntu
#   - firewall แบบ native ของ CentOS 7 คือ firewalld (มีมาให้อยู่แล้ว ไม่ต้องลง EPEL)
#   - fail2ban ไม่มีใน repo มาตรฐาน ต้องเปิด EPEL ก่อน
#
# คำเตือนสำคัญ: ก่อน restart sshd ต้องวาง public key จริงลงใน authorized_keys
#   ให้เรียบร้อยก่อน มิฉะนั้นจะล็อกตัวเองออกจากเซิร์ฟเวอร์
#   (เพราะสคริปต์ปิด PasswordAuthentication)

# -e = หยุดทันทีเมื่อคำสั่งใดล้มเหลว, -u = error เมื่อใช้ตัวแปรที่ไม่ถูกกำหนด
# -o pipefail = ให้ค่าล้มเหลวจาก pipe ส่งต่อออกมาด้วย
set -euo pipefail

# ---------- ค่าตั้งต้น ----------
DEPLOY_USER="deploy"
# วาง public key จริงตรงนี้ก่อนใช้งานจริง (แทนที่ค่า placeholder ด้านล่าง)
SSH_PUBLIC_KEY="ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIPgapQQmU9+XHFDXJo/sYZeNOpZtRcQKNMHrPCtK0eK/ deploy@stock-app"

# ---------- ตรวจสอบสิทธิ์ root ----------
# ต้องเป็น root เพราะสคริปต์แก้ระบบทั้ง user, firewall และ sshd
if [[ "${EUID}" -ne 0 ]]; then
  echo "[ERROR] กรุณารันสคริปต์นี้ด้วยสิทธิ์ root (sudo bash setup-vps.sh)" >&2
  exit 1
fi

echo "==> เริ่มตั้งค่า VPS (CentOS 7)"

# =====================================================================
# 1) สร้าง user ชื่อ deploy และเพิ่มเข้ากลุ่ม wheel (= กลุ่ม sudo ของ CentOS)
# =====================================================================
echo "==> [1/7] สร้าง user '${DEPLOY_USER}' และเพิ่มเข้ากลุ่ม wheel"
if id "${DEPLOY_USER}" &>/dev/null; then
  echo "    user '${DEPLOY_USER}' มีอยู่แล้ว ข้ามการสร้าง"
else
  # -m สร้าง home directory, -s ตั้ง shell เริ่มต้นเป็น bash
  useradd -m -s /bin/bash "${DEPLOY_USER}"
  echo "    สร้าง user '${DEPLOY_USER}' เรียบร้อย"
fi
# เพิ่มเข้ากลุ่ม wheel (บน CentOS กลุ่ม wheel คือกลุ่มที่ได้สิทธิ์ sudo ผ่าน /etc/sudoers)
usermod -aG wheel "${DEPLOY_USER}"
echo "    เพิ่ม '${DEPLOY_USER}' เข้ากลุ่ม wheel เรียบร้อย"

# =====================================================================
# 2) สร้างโฟลเดอร์ .ssh และวาง public key ลงใน authorized_keys
# =====================================================================
echo "==> [2/7] ตั้งค่า SSH key ให้ user '${DEPLOY_USER}'"
SSH_DIR="/home/${DEPLOY_USER}/.ssh"
AUTH_KEYS="${SSH_DIR}/authorized_keys"
mkdir -p "${SSH_DIR}"
# เขียน public key ลง authorized_keys (เขียนทับของเดิม)
echo "${SSH_PUBLIC_KEY}" > "${AUTH_KEYS}"
echo "    วาง public key ลง ${AUTH_KEYS} เรียบร้อย"

# =====================================================================
# 3) ตั้ง permission และ ownership ให้ถูกต้อง
#    (sshd จะปฏิเสธ key ถ้า permission หลวมเกินไป)
# =====================================================================
echo "==> [3/7] ตั้ง permission ให้ .ssh (700) และ authorized_keys (600)"
chmod 700 "${SSH_DIR}"           # เจ้าของอ่าน/เขียน/เข้าได้เท่านั้น
chmod 600 "${AUTH_KEYS}"         # เจ้าของอ่าน/เขียนได้เท่านั้น
# ให้ user deploy เป็นเจ้าของทั้งโฟลเดอร์และไฟล์
chown -R "${DEPLOY_USER}:${DEPLOY_USER}" "${SSH_DIR}"
echo "    ตั้ง permission และ ownership เรียบร้อย"

# =====================================================================
# 4) ตั้งค่า firewall ด้วย firewalld (native ของ CentOS 7)
# =====================================================================
echo "==> [4/7] ตั้งค่า firewalld"
# ติดตั้งเผื่อกรณี minimal image ที่ไม่มีมาให้ (ปกติ CentOS 7 มีอยู่แล้ว)
yum install -y firewalld
# เปิดใช้งาน + start ทันที (enable ให้ start อัตโนมัติเมื่อ reboot ด้วย)
systemctl enable --now firewalld
# เพิ่ม service แบบถาวร (--permanent) ลง default zone (public)
#   ssh   = พอร์ต 22, http = พอร์ต 80, https = พอร์ต 443
firewall-cmd --permanent --add-service=ssh
firewall-cmd --permanent --add-service=http
firewall-cmd --permanent --add-service=https
# โหลดกฎใหม่ให้ค่า --permanent มีผลกับ runtime
firewall-cmd --reload
echo "    เปิดใช้งาน firewalld พร้อม service ssh, http, https เรียบร้อย"

# =====================================================================
# 5) ติดตั้งและตั้งค่า fail2ban สำหรับป้องกัน brute-force SSH
# =====================================================================
echo "==> [5/7] ติดตั้งและตั้งค่า fail2ban"
# เปิด EPEL repository (แหล่งของ fail2ban บน CentOS 7)
yum install -y epel-release
yum install -y fail2ban
# เขียนค่าลง jail.local (ไม่แก้ jail.conf โดยตรง เพราะจะถูกเขียนทับตอน update)
cat > /etc/fail2ban/jail.local <<'EOF'
# ตั้งค่า jail สำหรับ sshd
# maxretry = พยายามผิดกี่ครั้งจึงแบน
# bantime  = แบนนานกี่วินาที (3600 = 1 ชั่วโมง)
# findtime = นับ maxretry ภายในช่วงกี่วินาที (600 = 10 นาที)
# banaction = ใช้ firewalld ในการแบน IP (เข้ากับ firewall ของ CentOS 7)
[DEFAULT]
banaction = firewallcmd-rich-rules

[sshd]
enabled  = true
maxretry = 5
bantime  = 3600
findtime = 600
EOF
echo "    เขียนค่า [sshd] ลง /etc/fail2ban/jail.local เรียบร้อย"

# =====================================================================
# 6) ปรับความปลอดภัยของ sshd_config
#    - ปิด login เป็น root โดยตรง
#    - ปิดการล็อกอินด้วยรหัสผ่าน (บังคับใช้ key เท่านั้น)
#    - เปิดการยืนยันตัวตนด้วย public key
# =====================================================================
echo "==> [6/7] ปรับ /etc/ssh/sshd_config"
SSHD_CONFIG="/etc/ssh/sshd_config"
# สำรองไฟล์เดิมไว้ก่อนแก้ (กันพลาด)
cp -n "${SSHD_CONFIG}" "${SSHD_CONFIG}.bak"

# ฟังก์ชันช่วยตั้งค่า: ถ้ามีบรรทัดนั้นอยู่ (รวมที่ถูก comment) ให้แทนที่
# ถ้าไม่มีเลยให้เพิ่มต่อท้ายไฟล์
set_sshd_option() {
  local key="$1" value="$2"
  if grep -Eq "^[#[:space:]]*${key}\b" "${SSHD_CONFIG}"; then
    sed -ri "s|^[#[:space:]]*${key}\b.*|${key} ${value}|" "${SSHD_CONFIG}"
  else
    echo "${key} ${value}" >> "${SSHD_CONFIG}"
  fi
}

set_sshd_option "PermitRootLogin" "no"          # ปิด login root โดยตรง
set_sshd_option "PasswordAuthentication" "no"   # ปิดล็อกอินด้วยรหัสผ่าน
set_sshd_option "PubkeyAuthentication" "yes"    # เปิดยืนยันตัวตนด้วย key
echo "    ปรับ PermitRootLogin=no, PasswordAuthentication=no, PubkeyAuthentication=yes"

# ตรวจ syntax ของ sshd_config ก่อน restart (กันตั้งค่าพังแล้ว service ไม่ขึ้น)
sshd -t
echo "    ตรวจสอบ syntax sshd_config ผ่าน"

# =====================================================================
# 7) restart sshd และ enable fail2ban
# =====================================================================
echo "==> [7/7] restart sshd และเปิดใช้งาน fail2ban"
systemctl restart sshd
echo "    restart sshd เรียบร้อย"
systemctl enable --now fail2ban   # enable + start ในคำสั่งเดียว
echo "    เปิดใช้งาน fail2ban เรียบร้อย"

echo ""
echo "==> เสร็จสิ้นการตั้งค่า VPS"
echo "    อย่าลืม: ตรวจสอบว่าวาง public key จริงลง ${AUTH_KEYS} แล้ว"
echo "    และทดสอบ 'ssh ${DEPLOY_USER}@<server-ip>' ในหน้าต่างใหม่ก่อนปิด session ปัจจุบัน"
