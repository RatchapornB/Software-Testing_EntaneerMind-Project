# คู่มือการเซ็ตอัปและรันทดสอบ Entaneer Mind (Local Test Environment)

## 1. สิ่งที่เซ็ตอัปไว้ให้แล้ว
- `../docker-compose.test.yml` — PostgreSQL 16 Container (`entaneer-mind-test-db`) พอร์ต `5433`
- `../Entaneer-back-master/.env` — ตั้งค่าเชื่อมต่อ Local Test DB + JWT Secret
- `./seed.cjs` — สคริปต์สร้างข้อมูลจำลอง (Synthetic Data ตามหลัก PDPA)
- `./api-test-suite.mjs` — ชุดทดสอบอัตโนมัติ (API, BVA, Integration, Security)
- `./TEST_PLAN.md` — แผนการทดสอบตามมาตรฐาน ISO/IEC/IEEE 29119-3 (พร้อมใช้สำหรับ A1)
- `./TEST_CASES.md` — ตาราง Test Cases + Traceability Matrix

---

## 2. ขั้นตอนรันระบบใหม่ในครั้งถัดไป (PowerShell)

### 2.1 เปิดฐานข้อมูลทดสอบ (Docker)
```powershell
docker compose -f "d:\CPE-CMU66\Year4\Software Testing\EntaneerMind Project\docker-compose.test.yml" up -d
```

### 2.2 ซิงค์ Schema และ Seed ข้อมูลจำลอง (รันเมื่อต้องการรีเซ็ต DB)
```powershell
cd "d:\CPE-CMU66\Year4\Software Testing\EntaneerMind Project\Entaneer-back-master"
npx prisma db push
node ..\testing\seed.cjs
```

### 2.3 รัน Backend (Port 3000) และ Frontend (Port 3001)
เปิด Terminal แยก 2 หน้าต่าง:
```powershell
# Terminal 1: Backend
cd "d:\CPE-CMU66\Year4\Software Testing\EntaneerMind Project\Entaneer-back-master"
npm run dev

# Terminal 2: Frontend
cd "d:\CPE-CMU66\Year4\Software Testing\EntaneerMind Project\Entaneer-font-master"
npm run dev
```

### 2.4 รัน Automated API Test Suite
```powershell
node --test "d:\CPE-CMU66\Year4\Software Testing\EntaneerMind Project\testing\api-test-suite.mjs"
```

---

## 3. บัญชีทดสอบ (Synthetic Test Accounts) สำหรับ Manual / UI Testing
เนื่องจากหน้าเว็บจริงใช้ CMU OAuth ซึ่งต้องล็อกอินบัญชีจริง ในการเทสหน้าเว็บให้ขอ JWT จาก `POST http://localhost:3000/api/auth/login` แล้วเปิด URL `http://localhost:3001/login-success?token=<JWT>` หรือวางใน `localStorage.setItem('token', '<JWT>')`:

| บัญชี (`cmuAccount`) | Role | สถานะเริ่มต้น | ใช้ทดสอบ |
| :--- | :--- | :--- | :--- |
| `counselor1@cmu.test` | `counselor` | เจ้าของห้อง 1 | Dashboard, Schedule, Case Notes, Tokens, Users, Report |
| `counselor2@cmu.test` | `counselor` | เจ้าของห้อง 2 | Cross-counselor IDOR |
| `client.confirmed@cmu.test` | `client` | `normal` (พร้อมจอง) | จองคิว, ประวัติ, โปรไฟล์ |
| `client.booked@cmu.test` | `client` | `normal` (มีนัดแล้ว) | จำกัด 1 นัด, ยกเลิกนัด < 24 ชม., Case Note |
| `client.waiting@cmu.test` | `client` | `waiting_approval` | หน้า WaitingPage และปุ่มอนุมัติคิวฝั่ง Counselor |
| `client.new@cmu.test` | `client` | `require_consent` | Flow ตั้งแต่ Urgency → PDPA → Token (`TK-TEST01` / `TK-TEST02`) |

### ตัวอย่างคำสั่งขอ URL สำหรับเข้าหน้าเว็บทันที (PowerShell)
```powershell
$res = Invoke-RestMethod -Method Post -Uri "http://localhost:3000/api/auth/login" -ContentType "application/json" -Body '{"cmuAccount":"counselor1@cmu.test"}'
Write-Output "http://localhost:3001/login-success?token=$($res.token)"
```
