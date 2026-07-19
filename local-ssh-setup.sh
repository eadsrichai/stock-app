#!/usr/bin/env bash
#
# local-ssh-setup.sh — ตั้งค่า SSH key + config บนเครื่อง local (Linux)
# สำหรับเชื่อมต่อ VPS ของ StockApp ผ่าน alias "stockapp"
#
# รันบนเครื่อง "ของคุณเอง" (ไม่ใช่บน server):  bash local-ssh-setup.sh
# สคริปต์นี้ปลอดภัยต่อการรันซ้ำ (idempotent) — ไม่ทับ key/config เดิม

set -euo pipefail

# ---------- ค่าตั้งต้น ----------
KEY_PATH="${HOME}/.ssh/stock_app_deploy"   # path ของ key pair
KEY_COMMENT="deploy@stock-app"             # comment ท้าย public key
SSH_CONFIG="${HOME}/.ssh/config"           # ไฟล์ config
ALIAS="stockapp"                           # alias ที่จะใช้ (ssh stockapp)
HOST_IP="202.28.55.176"                    # IP ของ VPS
HOST_USER="deploy"                         # user บน server
HOST_PORT="22"                             # พอร์ต SSH

echo "==> เริ่มตั้งค่า SSH ฝั่ง local (Linux)"

# ---------- เตรียมโฟลเดอร์ ~/.ssh ----------
# สร้างโฟลเดอร์ถ้ายังไม่มี และตั้ง permission 700 (เจ้าของเท่านั้น)
mkdir -p "${HOME}/.ssh"
chmod 700 "${HOME}/.ssh"

# =====================================================================
# 1) สร้าง SSH key pair แบบ ED25519 (ข้ามถ้ามีอยู่แล้ว)
# =====================================================================
echo "==> [1/3] สร้าง SSH key pair (ED25519)"
if [[ -f "${KEY_PATH}" ]]; then
  echo "    พบ key เดิมที่ ${KEY_PATH} แล้ว — ข้ามการสร้าง (กันเขียนทับ)"
else
  # -a 100 = จำนวนรอบ KDF เพิ่มความทนต่อการ brute-force passphrase
  ssh-keygen -t ed25519 -f "${KEY_PATH}" -C "${KEY_COMMENT}" -a 100
  echo "    สร้าง key เรียบร้อย"
fi
# ตั้ง permission ให้ private/public key ถูกต้อง (ssh ปฏิเสธถ้าหลวมเกินไป)
chmod 600 "${KEY_PATH}"
chmod 644 "${KEY_PATH}.pub"

# =====================================================================
# 2) แสดง public key เพื่อ copy ไปวางบน server
# =====================================================================
echo "==> [2/3] public key ของคุณ (copy ทั้งบรรทัดไปวางใน authorized_keys บน server):"
echo "--------------------------------------------------------------------"
cat "${KEY_PATH}.pub"
echo "--------------------------------------------------------------------"
echo "    วิธี copy อัตโนมัติ (ถ้ายังล็อกอินด้วย password ได้):"
echo "      ssh-copy-id -i ${KEY_PATH}.pub ${HOST_USER}@${HOST_IP}"

# =====================================================================
# 3) เพิ่ม alias 'stockapp' ลง ~/.ssh/config (ข้ามถ้ามีอยู่แล้ว)
# =====================================================================
echo "==> [3/3] ตั้งค่า alias '${ALIAS}' ใน ${SSH_CONFIG}"
# แตะไฟล์ให้มีอยู่ก่อน grep (กัน error กรณีไฟล์ยังไม่เคยมี)
touch "${SSH_CONFIG}"
if grep -qE "^Host[[:space:]]+${ALIAS}\b" "${SSH_CONFIG}"; then
  echo "    พบ alias '${ALIAS}' ใน config อยู่แล้ว — ข้าม (กันเพิ่มซ้ำ)"
else
  # append block ต่อท้าย — IdentitiesOnly กันไม่ให้ลองคีย์อื่นใน agent
  cat >> "${SSH_CONFIG}" <<EOF

# ===== StockApp VPS =====
Host ${ALIAS}
    HostName ${HOST_IP}
    User ${HOST_USER}
    Port ${HOST_PORT}
    IdentityFile ${KEY_PATH}
    IdentitiesOnly yes
EOF
  echo "    เพิ่ม alias '${ALIAS}' เรียบร้อย"
fi
chmod 600 "${SSH_CONFIG}"

echo ""
echo "==> เสร็จสิ้น! หลังวาง public key บน server แล้ว ทดสอบด้วย:  ssh ${ALIAS}"
