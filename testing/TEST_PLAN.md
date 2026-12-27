# Test Plan — Entaneer Mind (Entaneer Mind Friend)

> **อ้างอิงมาตรฐาน:** ISO/IEC/IEEE 29119-3 (Tailored) & ISTQB CTFL v4.0.1  
> **รายวิชา:** 261449 Software Testing for CPE (Semester 2/2569)  
> **เอกสารฉบับที่:** 1.0 | **วันที่จัดทำ:** 26 ธันวาคม 2569

---

## 1. Context of Testing

### 1.1 Test Items (ระบบภายใต้การทดสอบ — SUT)
ระบบ **Entaneer Mind** เป็นเว็บแอปพลิเคชันสำหรับจองคิวให้คำปรึกษาและดูแลสุขภาพจิตของนักศึกษา คณะวิศวกรรมศาสตร์ มหาวิทยาลัยเชียงใหม่ ประกอบด้วย 2 ส่วนหลัก:
1. **Backend API (`Entaneer-back-master`)**: Node.js + Express 4 + TypeScript + Prisma ORM 5 + PostgreSQL (Port `3000`)
2. **Frontend Web App (`Entaneer-font-master`)**: React 19 + TypeScript + Vite + Tailwind CSS v4 (Port `3001`)
3. **Scheduled Background Service**: `sessionCleanup.ts` (Cron job ล้าง slot ที่หมดอายุเวลา `00:05` Asia/Bangkok)

### 1.2 Test Objectives (วัตถุประสงค์การทดสอบ)
- ตรวจสอบความถูกต้องของฟังก์ชันหลัก (Functional Suitability) ฝั่งนักศึกษา (`client`) และผู้ให้คำปรึกษา (`counselor`) ตาม Workflow และ Business Rules
- ตรวจสอบการเชื่อมต่อ (Integration) และ Data Contract ระหว่าง Frontend, Backend API และฐานข้อมูล PostgreSQL
- ค้นหาข้อบกพร่องด้าน Boundary/Validation (EP, BVA, Decision Table, State Transition) และด้านความปลอดภัย (OWASP Top 10: Authentication, RBAC, IDOR)
- ประเมินความพร้อมของระบบเพื่อสรุปข้อเสนอแนะสำหรับการส่งมอบ (Release Recommendation)

### 1.3 Scope of Testing

#### In Scope (ขอบเขตที่จะทดสอบ)
| โมดูล / คุณลักษณะ | เหตุผลที่นำเข้าขอบเขต |
| :--- | :--- |
| **Authentication & Client Onboarding Flow** (Login/JWT, Urgency, PDPA Consent, Registration Token, Waiting Approval) | เป็นด่านแรกที่ควบคุมการเข้าถึงระบบและข้อมูลอ่อนไหวตาม PDPA |
| **Client Booking, History & Cancellation** (เลือกห้อง/ผู้ให้คำปรึกษา, ดู slot ว่าง, จองคิว, ประวัติ, ยกเลิกนัด, โปรไฟล์) | เป็น Core Business Flow ที่นักศึกษาใช้งานมากที่สุดและมีกฎจำกัดสิทธิ์ (1 นัด/คน, ยกเลิก > 24 ชม.) |
| **Counselor Schedule & Room Portal** (สร้าง/ลบห้อง, สลับว่าง/ปิด, ยกเลิกนัด, Bulk Week, `/api/slots`) | หากผิดพลาดจะทำให้เกิด Double Booking หรือเวลาเพี้ยน (Timezone) |
| **Counselor Case Notes, Problem Tags & Audit Trail** (บันทึก Mood Scale 1–5, Keywords/Note/Follow-up, ค้นหาด้วย Case Code, ประวัติแก้ไข) | เก็บข้อมูลสุขภาพจิตอ่อนไหว ต้องถูกต้องและตรวจสอบย้อนหลังได้ |
| **Counselor User Management & Registration Tokens** (สร้าง/กรอง/ลบ Token `TK-XXXXXX`, เพิ่ม/ลบผู้ใช้, เปลี่ยน Role) | เกี่ยวข้องกับการควบคุมสิทธิ์ (RBAC) และความสมบูรณ์ของข้อมูล |
| **Counselor Dashboard & Full Report** (สถิติรายวัน, รายงานตามช่วงวันที่, Export PDF) | ใช้ประกอบการตัดสินใจและรายงานผลของคณะ |
| **Quality Characteristics (ISO/IEC 25010)**: Functional Suitability, Security (AuthN/AuthZ/IDOR), Reliability (Data Integrity/Error Handling), Usability/Accessibility เบื้องต้น | ครอบคลุมความเสี่ยงหลักของระบบข้อมูลสุขภาพจิต |
| **Platforms**: REST API (`localhost:3000`) และ Desktop Browser (Chromium / Chrome บน Windows) | สภาพแวดล้อมหลักที่นักศึกษาและเจ้าหน้าที่ใช้งาน |

#### Out of Scope (ขอบเขตที่ *ไม่* ทดสอบ พร้อมเหตุผล)
| รายการที่อยู่นอกขอบเขต | เหตุผล |
| :--- | :--- |
| **CMU Microsoft Entra ID / CMU MIS API ภายนอกจริง** | เป็นระบบบุคคลที่สาม (Third-party) ที่ต้องใช้บัญชีจริงและไม่สามารถควบคุมได้ — จะทดสอบโดยใช้ Token/Mock Account ในสภาพแวดล้อม Local แทน |
| **Google Calendar API ภายนอกจริง** | เป็น Third-party API ที่ต้องใช้บัญชี Google OAuth จริง — จะตรวจสอบเฉพาะ Payload และการจัดการกรณี Error |
| **SMTP Email Delivery จริง และ Webhook ภายนอก** | หลีกเลี่ยงการส่งอีเมล/ข้อความสแปมออกภายนอก — ตรวจเฉพาะการทำงานที่ไม่บล็อกระบบเมื่อไม่มี SMTP/Webhook |
| **Legacy Admin Pages (`AdminHome.tsx`, `UserManagement.tsx`)** | โค้ด Backend ไม่มีบทบาท `admin` และไม่มี route `/api/admin/*` แล้ว (ถูกควบรวมเข้าฝั่ง `counselor`) |
| **Production Load Testing บน Neon.tech จริง** | ห้ามทดสอบโหลดหรือ Security Scan บน Production ตามนโยบายรายวิชาและ PDPA |

### 1.4 Assumptions and Constraints
- **Assumptions**:
  - ฐานข้อมูลทดสอบรันบน Local PostgreSQL (Docker) แยกจากฐานข้อมูลจริงของกลุ่มเจ้าของโปรเจกต์ 100%
  - ข้อมูลที่ใช้ในการทดสอบเป็น **Synthetic Test Data** ทั้งหมด ไม่มีข้อมูลส่วนบุคคลของนักศึกษาจริง
  - โค้ดที่ได้รับจากกลุ่มเพื่อนในโฟลเดอร์ `EntaneerMind Project` เป็น Baseline Version สำหรับการทดสอบ (SUT ไม่ถูกแก้โค้ดเองโดยไม่แจ้งเจ้าของระบบ)
- **Constraints**:
  - ระยะเวลาทดสอบเป็นไปตามตารางส่งงานรายวิชา 261449 (A1–A5)
  - ห้ามรัน Security Scanner (เช่น OWASP ZAP) กับ URL ภายนอก ต้องรันเฉพาะ `localhost` เท่านั้น

### 1.5 Stakeholders
| ผู้มีส่วนได้ส่วนเสีย | บทบาทและความสนใจ |
| :--- | :--- |
| **QA Team (กลุ่มผู้ทดสอบ)** | วางแผน ออกแบบ รันการทดสอบ บันทึก Defect และสรุปผล |
| **Development Team (กลุ่มเจ้าของโปรเจกต์ Entaneer Mind)** | รับ Defect Report เพื่อนำไปวิเคราะห์และแก้ไข |
| **Course Instructor (อ.ลัชนา ระมิงค์วงศ์)** | ประเมินคุณภาพ Test Plan, Test Suite, AI Verification Log และรายงานสรุปผล |

---

## 2. Testing Communication

| กิจกรรม / รายงาน | ผู้รับผิดชอบ | ผู้รับข้อมูล | ช่องทาง / รูปแบบ | ความถี่ |
| :--- | :--- | :--- | :--- | :--- |
| Test Plan Review & Sign-off | Test Lead | สมาชิกในกลุ่ม, อาจารย์ | Markdown / PDF บน Mango Canvas | 1 ครั้ง (ส่ง A1) |
| Test Progress & Blockers | Test Lead | สมาชิกในกลุ่ม | LINE / Discord / GitHub Issues | 2 ครั้ง/สัปดาห์ |
| Defect Report | Test Analyst / Automation Eng. | กลุ่มเจ้าของโปรเจกต์ | Issue Tracker / Defect Log Table | ทันทีเมื่อพบ Severity 1–2 |
| Test Completion Report & Demo | ทุกตำแหน่ง | อาจารย์ และกลุ่มเจ้าของโปรเจกต์ | รายงาน A4 + สไลด์นำเสนอ A5 | สิ้นสุดรอบการทดสอบ |

---

## 3. Risk Register (Risk-Based Testing)

เกณฑ์คะแนนความเสี่ยง: **Likelihood (1–3)** × **Impact (1–3)** = **Risk Score (1–9)**  
*(High: 6–9, Medium: 3–4, Low: 1–2)*

### 3.1 Product Risks (ความเสี่ยงของตัวระบบ)
| Risk ID | รายละเอียดความเสี่ยง | หมวดหมู่ | L | I | Score | ระดับ | แนวทางลดความเสี่ยง (Mitigation / Test Focus) |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **PR-01** | **Authentication Bypass & Privilege Escalation**: `/api/auth/login` และ `/api/auth/register` ไม่มีรหัสผ่านและเปิดให้ระบุ `roleName: "counselor"` ได้เอง | Security | 3 | 3 | **9** | **High** | เขียน Security Test Suite ตรวจ RBAC, Unauthorized Access, Privilege Escalation และรายงานเป็น Critical Defect |
| **PR-02** | **ข้อมูล Case Note และข้อมูลสุขภาพจิตหลุดข้ามสิทธิ์ (IDOR)**: Counselor อ่าน/แก้ไขเคสของคนอื่น หรือ Client ยกเลิกนัดของคนอื่น | Security / PDPA | 2 | 3 | **6** | **High** | ทดสอบ Cross-user access (Counselor A vs B, Client A vs B) ทุก Endpoint |
| **PR-03** | **FE↔BE Contract Mismatch / Missing Endpoints**: จุดเชื่อมต่อรายงานสถิติ, คิวรอการยืนยัน, Urgency และปุ่มลบ Token ไม่ตรงกันทำให้ฟีเจอร์พังหรือแสดง `0` / `NaN%` | Integration | 3 | 3 | **9** | **High** | ทำ API Contract & E2E Integration Testing ครบทุก Flow และตรวจ Response Schema |
| **PR-04** | **Business Rule Bypass ในการจองและยกเลิก**: จองซ้อนเกิน 1 นัดผ่าน API, ยกเลิกนัดที่เหลือน้อยกว่า 24 ชม., หรือ Race Condition ตอนจอง slot เดียวกันพร้อมกัน | Functional | 3 | 2 | **6** | **High** | ใช้ Decision Table, BVA และ Concurrency Test ยิงจอง slot เดียวกันพร้อมกัน |
| **PR-05** | **Timezone & Schedule Calculation Error**: `isValidSessionTime` ใช้ UTC แทน UTC+7 และ `sessionCleanup` คำนวณขอบเขตวันผิดพลาด | Functional / Reliability | 3 | 2 | **6** | **High** | ทำ BVA ทดสอบขอบเวลา `08:59`, `09:00`, `15:00`, `16:00` ทั้งแบบ `+07:00` และ `Z` |
| **PR-06** | **Data Loss ใน Client Profile และ User Suspend**: กดบันทึกโปรไฟล์หรือระงับผู้ใช้แต่ไม่ส่งเข้า DB | Functional | 3 | 2 | **6** | **High** | ทำ E2E Persistence Test (Save → Reload Page → ตรวจสอบค่าจาก DB) |
| **PR-07** | **Inconsistent Validation ระหว่าง API ซ้ำซ้อน**: เช่น Mood Scale 1–10 vs 1–5 ใน 2 endpoint แก้ไข Case Note | Maintainability / Functional | 2 | 2 | **4** | **Medium** | ทดสอบ BVA กับทั้ง `/api/cases/sessions/:id/note` และ `/api/sessions/:id/case-note` |

### 3.2 Project Risks (ความเสี่ยงของโครงการทดสอบ)
| Risk ID | รายละเอียดความเสี่ยง | L | I | Score | แนวทางรับมือ |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **JR-01** | ไม่มี `.env` และไม่มีสิทธิ์เข้า Neon DB จริงของกลุ่มเพื่อน | 3 | 3 | **9** | ตั้ง Local PostgreSQL ด้วย Docker Compose พร้อม Seed Script ข้อมูลจำลอง |
| **JR-02** | ไม่มีเอกสาร SRS อย่างเป็นทางการ ทำให้กำหนด Test Oracle ยาก | 2 | 2 | **4** | ใช้ `README.md`, ข้อความใน UI, Prisma Schema และโค้ดจริงเป็น Implicit Oracle พร้อมระบุข้อสมมติฐานชัดเจน |
| **JR-03** | ผลจาก AI อาจสร้าง Test Case ที่ไม่ตรงกับ API จริงหรือหลอน (Hallucination) | 2 | 2 | **4** | ทวนสอบทุก Test Case กับซอร์สโค้ดและรันจริงบน SUT พร้อมบันทึกใน AI Usage Log |

---

## 4. Test Strategy (Test Approach)

### 4.1 Test Strategy Type
ใช้แนวทางผสมผสาน:
- **Analytical (Risk-Based)**: จัดลำดับทดสอบตาม Risk Score (PR-01 ถึง PR-07 ก่อน)
- **Model-Based**: ใช้ State Transition Model สำหรับ Client Onboarding Flow และ Session/Case Lifecycle
- **Methodical**: ใช้ Checklist ตาม OWASP Top 10 และ ISO/IEC 25010
- **Reactive**: ทำ Exploratory Testing บน UI จริงเพื่อหา Usability / Edge-case Defects

### 4.2 Test Levels, Types & Techniques
| Test Level | Test Type | Techniques | เครื่องมือ |
| :--- | :--- | :--- | :--- |
| **Component / API** | Functional, Validation, Security | Equivalence Partitioning (EP), Boundary Value Analysis (BVA), Decision Table | Node.js Test Runner (`node:test`) / Jest / Postman / pytest |
| **Integration** | API Contract, FE↔BE Integration, DB Persistence | Top-Down / Contract Testing, CRUD Persistence Check | Automated API Test Script + Prisma/PostgreSQL |
| **System (E2E)** | Functional, Usability, Accessibility | State Transition Testing, Use-Case Testing, Exploratory Testing | Playwright, Chrome DevTools, Lighthouse/axe |
| **Non-Functional** | Security, Basic Performance | OWASP Top 10 Check, Concurrent Booking Test | Custom Security Scripts, k6 / OWASP ZAP (Localhost เท่านั้น) |

### 4.3 Entry, Exit, Suspension & Resumption Criteria (Measurable)

#### Entry Criteria (เงื่อนไขเริ่มทดสอบ)
1. **Environment Ready**: Local PostgreSQL (Docker) รันสำเร็จ, รัน `prisma db push` และ Seed Synthetic Data ครบทุกบทบาท (`client` ≥ 3, `counselor` ≥ 2, `rooms` ≥ 2, `sessions` ≥ 6)
2. **Build & Smoke Passed**: Backend (`localhost:3000/`) ตอบ HTTP `200` และ Frontend (`localhost:3001`) โหลดหน้า Landing ได้โดยไม่มี Fatal Build Error (100% ของ Smoke Test ผ่าน)
3. **Testware Ready**: เอกสาร `TEST_PLAN.md` และ `TEST_CASES.md` ผ่านการตรวจทานจากสมาชิกในกลุ่มครบ 100%

#### Exit Criteria (เงื่อนไขสิ้นสุดการทดสอบ)
1. **Execution Coverage**: รัน Test Case ที่วางแผนไว้ครบ **100%** (ทุก Requirement ใน Traceability Matrix มีอย่างน้อย 1 Test Case)
2. **Defect Triage**: Defect ที่พบทั้งหมด **100%** ถูกบันทึกพร้อม Steps to Reproduce, Expected vs Actual Result, หลักฐาน (HTTP Log / Screenshot) และระบุ Severity/Priority
3. **Release Gate Assessment** (สำหรับรายงานข้อเสนอแนะส่งมอบ):
   - *Pass for Release*: 0 Open Severity-1 (Critical/Blocker) Defects และ ≤ 3 Open Severity-2 (Major) Defects ที่มี Workaround
   - *Hold / Conditional Release*: หากยังมี Severity-1 Open Defect (เช่น Auth Bypass หรือ Core Flow พัง) จะออก Release Recommendation เป็น **"Do Not Release จนกว่าจะแก้ไข Severity-1"**

#### Suspension & Resumption Criteria
- **Suspend เมื่อ**: ฐานข้อมูลหรือเซิร์ฟเวอร์ล่มจนรันเทสไม่ได้เกิน 30% ของชุดทดสอบ หรือมีการอัปเดตซอร์สโค้ดใหม่จากกลุ่มเพื่อนระหว่างรันเทส
- **Resume เมื่อ**: สภาพแวดล้อมกลับมาผ่าน Smoke Test 100% หรืออัปเดต Build ใหม่เรียบร้อยและเริ่มรัน Affected Tests ใหม่ตั้งแต่ต้น

### 4.4 Test Environment & Synthetic Test Data (PDPA Compliant)
- **Database**: PostgreSQL 16 บน Docker (`docker-compose.test.yml`, พอร์ต `5433`, DB: `entaneer_mind_test`)
- **Backend**: `http://localhost:3000` (`.env` ชี้ไปที่ Local Docker DB)
- **Frontend**: `http://localhost:3001` (`npm run dev`)
- **Synthetic Test Data** (ห้ามใช้ข้อมูลนักศึกษาจริง):
  - `counselor1@cmu.test` (Counselor หลัก, เจ้าของห้อง 1)
  - `counselor2@cmu.test` (Counselor คนที่ 2, เจ้าของห้อง 2 — สำหรับทดสอบ Cross-counselor IDOR)
  - `client.confirmed@cmu.test` (Client ที่ผ่าน PDPA + ยืนยันเคสแล้ว, รหัส `660610001`)
  - `client.waiting@cmu.test` (Client ที่กรอก Token แล้ว สถานะ `waiting_confirmation`, รหัส `660610002`)
  - `client.new@cmu.test` (Client ใหม่ ยังไม่รับ PDPA `isConsentAccepted = false`, รหัส `660610003`)
  - Registration Codes: `TK-TEST01` (ยังไม่ใช้), `TK-TEST02` (ยังไม่ใช้), `TK-USED01` (ถูกใช้แล้ว)

### 4.5 Deliverables & Metrics
- **Deliverables**: `TEST_PLAN.md`, `TEST_CASES.md` (พร้อม Traceability Matrix), Automated API/UI Test Scripts, Defect Reports, Test Completion Report, AI Usage & Verification Log
- **Metrics**: Test Execution Rate (%), Test Pass/Fail Rate (%), Defect Density by Module, Defect Distribution by Severity, Requirements Coverage (%)

---

## 5. Testing Activities & Estimates

| กิจกรรม | รายละเอียดงาน | ประมาณการเวลา (Person-Hours) |
| :--- | :--- | :---: |
| 1. Test Analysis & Planning | วิเคราะห์โค้ด SUT, จัดทำ Risk Register และ Test Plan (A1) | 8 ชม. |
| 2. Environment & Seed Setup | ตั้ง Docker PostgreSQL, `.env`, Seed Data และ Smoke Verification | 4 ชม. |
| 3. Test Design | ออกแบบ EP, BVA, Decision Table, State Transition และ Traceability Matrix (A2) | 10 ชม. |
| 4. Test Automation & CI | พัฒนา Automated API Tests & Playwright UI Tests + GitHub Actions (A3) | 14 ชม. |
| 5. Non-Functional & Execution | รัน Security/Performance/Accessibility Tests และบันทึก Defect Reports (A4) | 10 ชม. |
| 6. Reporting & Presentation | สรุป Test Completion Report, Release Recommendation และเตรียมนำเสนอ (A5) | 6 ชม. |
| **รวมทั้งหมด** | | **52 ชม.** |

---

## 6. Staffing (บทบาทและความรับผิดชอบ — หมุนเวียนตามงาน)

*(กรุณากรอกชื่อสมาชิกในกลุ่มลงในตารางนี้ก่อนส่ง A1)*

| บทบาท | หน้าที่หลัก | A1 (Test Plan) | A2 (Test Suite) | A3 (Automation) | A4–A5 (Report) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Test Lead** | วางแผน ตารางเวลา คุม Criteria และสรุปรายงาน | *[ชื่อสมาชิก 1]* | *[ชื่อสมาชิก 2]* | *[ชื่อสมาชิก 3]* | *[ชื่อสมาชิก 1]* |
| **Test Analyst** | วิเคราะห์ความเสี่ยง ออกแบบ Test Cases และบันทึก Defect | *[ชื่อสมาชิก 2]* | *[ชื่อสมาชิก 3]* | *[ชื่อสมาชิก 1]* | *[ชื่อสมาชิก 2]* |
| **Automation Engineer** | เซ็ตอัปสภาพแวดล้อม เขียน Test Scripts และ CI Pipeline | *[ชื่อสมาชิก 3]* | *[ชื่อสมาชิก 1]* | *[ชื่อสมาชิก 2]* | *[ชื่อสมาชิก 3]* |

---

## 7. Schedule (อ้างอิงกำหนดการรายวิชา 261449)

| Milestone | Deliverable | กำหนดส่ง |
| :--- | :--- | :--- |
| **M1** | **A1**: ISO/IEC/IEEE 29119-3 Test Plan + AI Risk Comparison Log | 27 ธ.ค. 2569 |
| **M2** | **A2**: Black-box & White-box Test Suite + Traceability Matrix | 14 ก.พ. 2570 |
| **M3** | **A3**: UI (Playwright) & API Test Automation + CI Pipeline | 28 ก.พ. 2570 |
| **M4** | **A4**: Non-functional Testing & Test Completion Report + Defect Reports | 14 มี.ค. 2570 |
| **M5** | **A5**: Final Presentation & QA Demo | 11 มี.ค. 2570 |
