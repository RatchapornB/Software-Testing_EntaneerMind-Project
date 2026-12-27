# 261449 Software Testing 2/2569

# Assignment 1 (A1): Test plan

For **EntaneerMind**

---

Marks: 8  
Due date: Sun 27 December, 2026  
People: Group project with each member submits his/her SUT’s test plan.  
Submit: **one PDF per group member** on the LMS  
Latest revision: Sun 27 Dec, 2026. 7:30pm

| Student names from the same group project | Student code | SUT name |
| :--- | :--- | :--- |
| Ratchaporn Buanut | 660610790 | EntaneerMind |
| Saranpong Maneesophon | 630612191 | TEMBO - A Matching System for a Student and Campus Activity |
| Pimpitcha Kanitpanyajaroen | 640610654 | TEMBO - A Matching System for a Student and Campus Activity |

## Tasks

### 1. Context and scope

**EntaneerMind** คือ เว็บแอปพลิเคชันระบบนัดหมายและบริหารจัดการคิวรับคำปรึกษาด้านสุขภาพจิตสำหรับนักศึกษาและบุคลากรคณะวิศวกรรมศาสตร์ มหาวิทยาลัยเชียงใหม่ ผู้ใช้งานหลักแบ่งเป็น 2 บทบาท ได้แก่ **Client** (นักศึกษา/ผู้รับคำปรึกษาที่ล็อกอินเพื่อดูตารางว่าง จองคิว ยกเลิกนัด และดูประวัติ) และ **Counselor** (นักจิตวิทยา/ผู้ให้คำปรึกษาที่จัดการห้อง ตารางเวลา เปิด/อัปเดตเคส และบันทึกผลคำปรึกษาพร้อมคะแนนอารมณ์) ระบบพัฒนาด้วย React 19 + Vite (Frontend) และ Express + TypeScript + Prisma + PostgreSQL (Backend) โดยแผนการทดสอบฉบับนี้อ้างอิงซอร์สโค้ดเวอร์ชัน v1.0.0 จาก Test Repository: https://github.com/RatchapornB/Software-Testing_EntaneerMind-Project (Tag a1, ต้นฉบับ SUT: https://github.com/fordsaranpong/Entaneer-back และ https://github.com/fordsaranpong/Entaneer-font)

Table 1: Test items and scope

| ID | User story or feature | In or out of scope | Reason or note |
| :--- | :--- | :---: | :--- |
| F1 | การดูตารางว่างและจองคิวรับคำปรึกษา (GET /api/bookings/counselors, GET /api/bookings/sessions, POST /api/bookings/book) | In | ฟีเจอร์หลักของระบบ มีกฎด้านสิทธิ์ รูปแบบข้อมูล สถานะรอบเวลา การใช้เคสเดิม และการออกรหัสคิว |
| F2 | การยกเลิกนัดหมายและดูประวัติการจองของ Client (POST /api/sessions/:sessionId/cancel, GET /api/sessions/history) | In | กระทบสถานะรอบเวลา (booked → available) และต้องกันไม่ให้ยกเลิกคิวของผู้อื่น |
| F3 | การยืนยัน Registration Code เพื่อเปิดเคสใหม่ (POST /api/cases/verify-code) | In | ใช้รหัสแบบใช้ครั้งเดียว (single-use) ต้องทำงานแบบ atomic transaction เพื่อกันการเปิดเคสซ้ำ |
| F4 | การบันทึก/แก้ไข Case Note, คะแนนอารมณ์ (1–10) และประวัติการแก้ไข (editCaseNote, SessionHistory) | In | เป็นข้อมูลอ่อนไหวด้านสุขภาพจิต ต้องตรวจขอบเขตค่า moodScale และบังคับลง Audit Log ทุกครั้ง |
| F5 | การจัดการห้อง ตารางเวลา และการล้างรอบที่หมดอายุอัตโนมัติ (/api/session-portal/*, cleanupExpiredSessions) | In | ควบคุมรอบเวลาที่เปิดให้จองและงาน Cron ลบตารางที่เลยเวลาแล้ว |
| F6 | การเข้าสู่ระบบ การตรวจสิทธิ์ JWT และความยินยอม PDPA (/api/auth/login, /api/auth/register, authMiddleware) | In | ป้องกันการเข้าถึงข้อมูลเคสข้ามบทบาท (client vs counselor) และบังคับความยินยอม PDPA |
| F7 | ระบบยืนยันตัวตนภายนอก CMU Entra ID OAuth (login.microsoftonline.com, api.cmu.ac.th) | Out | เป็นบริการ Third-party ภายนอกที่ไม่สามารถควบคุมได้ จะทดสอบเฉพาะฝั่ง Callback โดยใช้ข้อมูลจำลอง (Mock) |
| F8 | การส่งอีเมลแจ้งเตือนผ่านเซิร์ฟเวอร์ SMTP จริง (Nodemailer) และ Google Calendar Sync (@react-oauth/google) | Out | เป็นบริการภายนอกและไม่มีบัญชี Production สำหรับทดสอบ จะใช้ Stub/Mock แทนการยิงออกภายนอก |

**Assumptions and constraints**

* การทดสอบทั้งหมดทำบนสภาพแวดล้อม Local, CI และ Staging เท่านั้น ห้ามทดสอบกับฐานข้อมูลหรือระบบ Production จริง
* ข้อมูลผู้ใช้ บัญชี @cmu.ac.th รหัสนักศึกษา เบอร์โทร และข้อความคำปรึกษาทั้งหมดต้องเป็นข้อมูลสังเคราะห์ (Synthetic data) ตามหลัก PDPA
* ระบบไม่มีฟีเจอร์ AI/LLM ในตัวแอปพลิเคชัน จึงไม่มีความเสี่ยงระดับ Product ด้าน AI-enabled feature (แต่ยังคงมีกระบวนการตรวจทานผลลัพธ์จากเครื่องมือ AI ที่ใช้ช่วยออกแบบเทสต์)
* โปรเจกต์ Backend ปัจจุบันยังไม่มีชุด Automated Test ติดตั้งไว้ใน package.json ดังนั้นใน A2–A3 จะติดตั้ง Jest + Supertest (API/Unit) และ Playwright (E2E) เพิ่มเติม
* บริการภายนอก (CMU OAuth, SMTP, Notification Webhook) จะถูกจำลอง (Mock/Stub) ในการรันอัตโนมัติเพื่อให้เทสต์ทำงานซ้ำได้สม่ำเสมอ (Deterministic)

### 2. Product risks

Product risks จำนวน 10 ข้อ (รวม Non-functional 4 ข้อ ด้าน Security, Performance และ Usability/Accessibility) เรียงตามระดับความเสี่ยง Level = Likelihood × Impact จากสูงไปต่ำ (ดูรายละเอียดพร้อมบรรทัดโค้ดอ้างอิงใน `docs/risks.md`)

Table 2: Risk register

| ID | Risk (as a failure) | Linked items | Likelihood (1–3) | Impact (1–3) | Level | Mitigation: test level, type and technique |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| R1 | ผู้ไม่หวังดีปลอม JWT Token เพื่อเข้าถึงบันทึกคำปรึกษาของผู้อื่นได้ หากไม่ได้ตั้งค่า JWT_SECRET และระบบตกไปใช้ค่าคงที่เริ่มต้น (secret-key-sud-yod) | F6, F4 | 3 | 3 | 9 | API/System; Security; ตรวจการตั้งค่า Secret, ทดสอบ forged token และสแกนด้วย OWASP ZAP |
| R2 | บุคคลอื่นสวมรอยล็อกอินเป็น Client หรือ Counselor ด้วยอีเมล @cmu.ac.th โดยไม่ต้องยืนยันรหัสผ่านผ่าน endpoint /api/auth/login | F6, F4 | 3 | 3 | 9 | API; Security & Functional; Access control testing, Negative auth tests |
| R3 | ผู้รับคำปรึกษา 2 คนจองช่วงเวลา available เดียวกันพร้อมกัน ทำให้เกิดการจองซ้อน หรือรหัส sessionToken ชนกันจนระบบล้มเหลว | F1 | 2 | 3 | 6 | API/Integration; Functional & Concurrency; State transition + Parallel API booking tests |
| R4 | ผู้ใช้สิทธิ์ client ที่ยังไม่ได้กดยอมรับ PDPA (isConsentAccepted = false) สามารถยิง API จองคิวได้สำเร็จโดยไม่ถูกบล็อก | F1, F6 | 2 | 3 | 6 | API/System; Functional & Compliance; Decision table (role × consent state) |
| R5 | ผู้ใช้ยกเลิกนัดหมายของคนอื่นได้ หรือยกเลิกรอบนัดที่เลยเวลา/เสร็จสิ้นไปแล้ว ทำให้ข้อมูลประวัติการรักษาและสถานะรอบผิดเพี้ยน | F2 | 2 | 3 | 6 | API/Integration; Functional & Security; Ownership authorization + State transition testing |
| R6 | การส่งคำขอใช้ RegistrationCode เดียวกันพร้อมกัน 2 ครั้งผ่านการตรวจสอบ isUsed = false ทั้งคู่ ทำให้เกิดเคสซ้ำจากรหัสใช้ครั้งเดียว | F3 | 2 | 3 | 6 | API/Integration; Functional & Concurrency; Concurrent transaction + BVA/negative code tests |
| R7 | ผู้ใช้จองช่วงเวลาในอดีตที่เลยเวลาไปแล้วได้ เนื่องจาก bookSession() ไม่เช็ก timeStart > now และ Cron ล้างรอบรันแค่วันละ 1 ครั้ง (00:05 น.) | F1, F5 | 2 | 2 | 4 | Unit & API; Functional; Boundary Value Analysis (past/now/future timestamps) + Cleanup unit test |
| R8 | ข้อมูลอินพุตไม่ถูกต้อง เช่น studentId ไม่ครบ 9 หลัก, phone ไม่ครบ 10 หลัก หรือ moodScale นอกช่วง 1–10 ถูกบันทึกเข้าระบบหรือคืน 500 แทน 400 | F1, F4 | 2 | 2 | 4 | Unit & API; Functional; Equivalence Partitioning (EP) & Boundary Value Analysis (BVA) |
| R9 | หน้าค้นหาตารางว่าง (GET /api/bookings/sessions) และการจองคิวตอบสนองช้ากว่า 2 วินาที (p95) หรือ DB connection เต็มเมื่อมีนักศึกษาเข้าพร้อมกัน 50 คนช่วงสอบ | F1 | 2 | 2 | 4 | System; Performance; Load testing ด้วย k6 (50 VUs) วัด p95 latency และ error rate |
| R10 | หน้าจองคิวและหน้าต่างยอมรับ PDPA ไม่ผ่านเกณฑ์การเข้าถึง WCAG 2.1 AA (ขาด label, คอนทราสต์ต่ำ หรือใช้คีย์บอร์ดไม่ได้) ทำให้ผู้ใช้บางกลุ่มจองคิวไม่ได้ | F1, F6 | 1 | 3 | 3 | System/UI; Usability & Accessibility; Automated audit ด้วย axe/Lighthouse + Keyboard exploratory check |

### 3. Test strategy

ใช้แนวทาง Risk-based Testing โดยให้ความสำคัญสูงสุดและทดสอบเร็วที่สุดกับความเสี่ยงระดับสูง (R1–R6: Security, Access Control, Concurrency และ PDPA Compliance) โครงสร้าง Test Pyramid เน้นฐานที่รวดเร็วและเสถียร ได้แก่ Unit Tests (~50%) สำหรับตรรกะคำนวณและตรวจสอบอินพุต, API/Integration Tests (~35%) สำหรับทดสอบ Endpoint จริงร่วมกับ PostgreSQL, และ System/UI E2E Tests (~15%) สำหรับเส้นทางหลักของผู้ใช้ ส่วนการทดสอบ Non-functional (k6, OWASP ZAP, axe/Lighthouse) และ Exploratory Testing จะดำเนินการในรอบ A4

Table 3: Approach by test level

| Test level | What is tested | Techniques | Automated or manual | Tools | Risks covered |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Unit | Validation rules (studentId, phone, moodScale), queueToken/sessionToken logic, bangkokDayRangeUTC, cleanupExpiredSessions | EP, BVA, Branch coverage | Automated in CI | Jest, ts-jest (coverage) | R7, R8 |
| API / integration | Endpoints /api/auth/*, /api/bookings/*, /api/sessions/*, /api/cases/*, Role guard, Concurrency, DB transactions | State transition, Decision table, Negative/Auth testing, Parallel requests | Automated in CI | Jest, Supertest, Prisma (Test DB) | R1, R2, R3, R4, R5, R6, R7, R8 |
| System / UI (E2E) | เส้นทางหลัก Client จองคิว → ดูประวัติ → ยกเลิก และ Counselor บันทึก Case Note | Scenario / Use-case testing, Smoke testing | Automated in CI (Staging/Local) | Playwright | R3, R4, R5, R10 |
| Non-functional | Load test ช่วงคนเข้าพร้อมกัน 50 VUs, Security baseline scan (headers/JWT/auth), WCAG 2.1 AA accessibility | Load/Stress testing, Baseline DAST scan, Accessibility audit | Automated (scheduled / A4 run) | k6, OWASP ZAP, Lighthouse / axe | R1, R2, R9, R10 |
| Exploratory | การใช้งานจริงบนหน้าจอมือถือ/เดสก์ท็อป, การสลับภาษา, ข้อความ Error ที่เข้าใจง่าย และการกดปุ่มซ้ำเร็ว ๆ | Time-boxed session-based exploratory (30 นาที/รอบ) | Manual | Browser DevTools, Test charter notes | R3, R5, R10 |

**การใช้เครื่องมือ AI ในการทดสอบและการตรวจสอบ:** ทีมจะใช้เครื่องมือ AI (เช่น ChatGPT / Gemini / Claude) ช่วยร่างแนวคิด Test Cases, ตัวอย่างข้อมูลสังเคราะห์ และโครงร่างสคริปต์ทดสอบ (Jest / Playwright) เพื่อลดเวลาการทำงานซ้ำ ๆ แต่ก่อนนำผลลัพธ์จาก AI ไปใช้งานจริง สมาชิกผู้รับผิดชอบต้องตรวจสอบความถูกต้องของ Test Oracle, ขอบเขตตัวเลข และเงื่อนไขทุกข้อเทียบกับซอร์สโค้ดจริงของ EntaneerMind รวมถึงรันทดสอบจริงและตรวจ Coverage เพื่อยืนยันว่าเทสต์ตรวจจับบั๊กได้จริง ไม่ใช่เทสต์ที่ผ่านหลอก

### 4. Entry and exit criteria

Table 4: Criteria

| Type | Criterion | How it is measured | Checked in |
| :--- | :--- | :--- | :--- |
| Entry | โค้ด Backend (npm run build) และ Frontend (npm run build) คอมไพล์ผ่านโดยไม่มี TypeScript error และ PostgreSQL Test DB พร้อมใช้งาน | ผลรัน GitHub Actions CI เป็นสีเขียว (Build + DB migrate ผ่าน) | A2, A3, A4 |
| Entry | Smoke test เส้นทางหลัก (GET / health check + login + list sessions) ผ่าน 100% บน Staging/Test environment | ผลรัน Smoke suite ใน CI ผ่านทุกข้อ | A3, A4 |
| Exit | Branch coverage ≥ 80% ในโมดูลหลักที่เลือกทดสอบ (bookingController, sessionController, caseController, authMiddleware, sessionCleanup) | รายงาน Jest coverage (--coverage) ใน CI | A2, A4 |
| Exit | อัตราการผ่านของ Automated Test (Pass rate) = 100% สำหรับ Test cases ที่ผูกกับความเสี่ยงระดับ High (Level ≥ 6: R1–R6) และ ≥ 95% สำหรับชุดทดสอบทั้งหมด | ผลสรุปการรัน Jest + Playwright ใน CI | A3, A4 |
| Exit | ไม่มี Defect ระดับ Critical หรือ High ที่ยังเปิดค้างอยู่ (Open = 0) และ Defect ระดับ Medium ต้องมีบันทึกการรับทราบ/แผนแก้ไข | รายการ GitHub Issues ที่กรองด้วยป้าย severity:critical และ severity:high | A4 |
| Exit | ผ่านเกณฑ์ Non-functional: API booking p95 latency ≤ 2 วินาที (ที่ 50 VUs, error rate < 1%), ไม่มี High alert จาก OWASP ZAP และไม่มี Critical/Serious issue จาก axe | รายงานสรุปจาก k6, OWASP ZAP และ Lighthouse/axe | A4 |
| Suspend / resume | Suspend: หยุดการทดสอบทันทีเมื่อ Build พัง, Database migration ล้มเหลว, หรือ Staging server ล่มเกิน 15 นาที / Resume: กลับมาทดสอบต่อเมื่อแก้ไขปัญหาแล้ว Build และ Smoke test กลับมามีสถานะสีเขียว | สถานะ CI pipeline และ Health check endpoint (GET /) | A3, A4 |

### 5. Test environment and test data

Table 5: Environments

| Environment | Purpose | Who sets it up | Test data and how it is reset |
| :--- | :--- | :--- | :--- |
| Local | รัน Unit tests, API tests และพัฒนาสคริปต์เทสต์บนเครื่องก่อน Push | Tester (660610790) | ใช้ฐานข้อมูล PostgreSQL แยกสำหรับเทสต์ (entaneer_test ผ่าน docker-compose.test.yml) + Seed script (testing/seed.cjs) สร้างข้อมูลสังเคราะห์ และรีเซ็ตตารางก่อนเริ่มแต่ละ Test suite |
| CI (GitHub Actions) | รัน Lint, Build, Unit tests, API tests และ Coverage gate อัตโนมัติทุกครั้งที่ Push / Pull Request | Automation Lead (660610790) | ใช้ PostgreSQL service container ใหม่ทุกครั้งที่รัน Job (prisma migrate deploy + seed ข้อมูลสังเคราะห์) ทำให้สภาพแวดล้อมสะอาด 100% ทุกรอบ |
| Staging | รัน Playwright E2E, k6 Load test, OWASP ZAP และ Exploratory testing แบบครบระบบ (Frontend + Backend + DB) | Owner (630612191, 640610654) ร่วมกับ Tester (660610790) | รีเซ็ตฐานข้อมูลด้วยสคริปต์ prisma migrate reset --force + seed ข้อมูลจำลองก่อนเริ่มรันเทสต์แต่ละรอบ |

**Test data, PDPA & secret handling**

* ข้อมูลสังเคราะห์เท่านั้น (PDPA Compliant): สร้างบัญชีทดสอบปลอมทั้งหมด เช่น test.client1@cmu.ac.th (studentId: 660000001, phone: 0800000001), test.client2@cmu.ac.th (studentId: 660000002), และ test.counselor1@cmu.ac.th พร้อมห้องทดสอบ (Room-T1), รอบเวลาจำลอง, RegistrationCode จำลอง (TEST-CODE-001) และข้อความคำปรึกษาปลอม ห้ามใช้ข้อมูลจริงของนักศึกษาโดยเด็ดขาด
* การจัดการ Secrets: ห้ามเขียน DATABASE_URL, JWT_SECRET, CMU_CLIENT_SECRET หรือรหัส SMTP ลงใน Test Plan, ซอร์สโค้ด, Git history หรือส่งให้เครื่องมือ AI โดยเด็ดขาด — ในเครื่อง Local เก็บไว้ในไฟล์ .env (ซึ่งอยู่ใน .gitignore) และบน CI เก็บไว้ใน GitHub Actions Secrets

### 6. Schedule, roles and defect management

การประมาณเวลาใช้หลัก 3-Point Estimation: E = (O + 4M + P) / 6 (หน่วยเป็นชั่วโมงทำงาน: Optimistic O, Most likely M, Pessimistic P)

Table 6: Schedule

| Milestone | Estimation (3-point method) | Main testing work | Lead |
| :--- | :--- | :--- | :--- |
| A2 Test design | O=8h, M=12h, P=20h → E = 12.7h | ออกแบบ Black-box (EP, BVA, Decision Table, State Transition) & White-box tests, เขียน Unit/API tests ให้ได้ Branch coverage ≥ 80%, เติม docs/rtm.csv ให้สมบูรณ์ | 660610790 (Test Analyst) |
| A3 Automation and CI | O=10h, M=14h, P=22h → E = 14.7h | เขียน Playwright UI E2E + Supertest API automation, ตั้งค่า GitHub Actions CI pipeline + coverage gate, บันทึกและแก้ flaky tests | 660610790 (Automation Lead) |
| A4 Execution and completion report | O=8h, M=11h, P=18h → E = 11.7h | รันชุดทดสอบทั้งหมด, รัน k6 load test, OWASP ZAP security scan และ axe/Lighthouse, สรุป Defect report และเขียน Test Completion Report + Release Recommendation | 660610790 (Test Lead) |

**Defect management**

* เครื่องมือติดตามบั๊ก: บันทึก Defect ทั้งหมดใน GitHub Issues ของ Repository
* ป้ายกำกับ (Labels): ความรุนแรง (severity:critical, severity:high, severity:medium, severity:low) และประเภท (type:functional, type:security, type:performance, type:usability, type:data)
* ข้อมูลบังคับในทุก Defect Report: หัวข้อที่ชัดเจน, รหัส Test Case/Risk ที่เกี่ยวข้อง, ขั้นตอนการทำซ้ำ (Steps to reproduce), ผลลัพธ์ที่คาดหวัง (Expected result), ผลลัพธ์ที่เกิดขึ้นจริง (Actual result), สภาพแวดล้อม/เวอร์ชัน (Environment & commit hash) และหลักฐานประกอบ (Screenshot, API response log หรือ stack trace)
* การยืนยันการแก้ไข (Verification): เมื่อเจ้าของระบบ (630612191, 640610654) แก้ไขโค้ดและเปิด Pull Request แล้ว ผู้ทดสอบ (660610790) จะเป็นผู้รัน Regression test ยืนยันซ้ำก่อนปิด Issue

### 7. Traceability seed

ตารางเชื่อมโยงเริ่มต้นระหว่างฟีเจอร์ในขอบเขต (Table 1), ความเสี่ยง (Table 2) และเทคนิคการทดสอบที่วางแผนไว้ (บันทึกใน Repository เป็นไฟล์ `docs/rtm.csv`)

Table 7: Traceability seed

| Item | Risks | Planned technique | Test case IDs (filled in A2) | Status (filled in A4) |
| :--- | :--- | :--- | :--- | :--- |
| F1 | R3, R4, R7, R8, R9, R10 | State transition, Decision table, EP, BVA, Concurrency API test, k6 load test, axe/Lighthouse | | |
| F2 | R5 | Ownership authorization test, State transition, Exploratory | | |
| F3 | R6 | Concurrent transaction test, BVA, Negative input testing | | |
| F4 | R1, R2, R8 | EP, BVA (moodScale 1–10), Security / Auth testing | | |
| F5 | R7 | Unit test (cleanupExpiredSessions), BVA (date/time cutoff) | | |
| F6 | R1, R2, R4, R10 | Security / JWT token testing, OWASP ZAP baseline scan, Decision table, Accessibility audit | | |

### 8. Peer review

Table 8: Peer review record

| # | Reviewer comment | Section | Accepted or rejected | Change made or reason |
| :--- | :--- | :---: | :---: | :--- |
| 1 | ควรระบุเวอร์ชันและลิงก์ Repository ทั้ง Test Repo และต้นฉบับ SUT (Backend/Frontend) ให้ชัดเจนใน Section 1 เพื่อให้อ้างอิงโค้ดใน A2 ได้ตรงกัน | 1 | Accepted | เพิ่ม URL ของ Software-Testing_EntaneerMind-Project พร้อมลิงก์ต้นฉบับ Entaneer-back และ Entaneer-font รวมถึงระบุเวอร์ชัน v1.0.0 และ Tag a1 |
| 2 | เกณฑ์ Exit Criteria ใน Section 4 ควรเพิ่มเกณฑ์สำหรับ Non-functional (k6, OWASP ZAP, axe) เพื่อให้สอดคล้องกับความเสี่ยง R9 และ R10 | 4 | Accepted | เพิ่มแถว Exit Criteria ที่ระบุตัวเลขวัดผลได้จริง (p95 ≤ 2s ที่ 50 VUs, ไม่มี High alert จาก ZAP, ไม่มี Critical/Serious issue จาก axe) |
| 3 | ควรเพิ่มระบบ CMU Entra ID OAuth เข้ามาในขอบเขต (In scope) ด้วย | 1 | Rejected | คงไว้เป็น Out เพราะเป็นระบบภายนอกของมหาวิทยาลัยที่เราควบคุมไม่ได้และไม่มีบัญชีทดสอบแบบ Automated; จะทดสอบเฉพาะฝั่ง Callback ด้วย Mock แทน |

Reviewing group: Group members (630612191, 640610654 — SUT Owners) + AI-assisted checklist review (Gemini)

## Appendix A: Links and change log

* Repository: https://github.com/RatchapornB/Software-Testing_EntaneerMind-Project, tag a1 (ต้นฉบับ SUT: https://github.com/fordsaranpong/Entaneer-back, https://github.com/fordsaranpong/Entaneer-font)
* SUT under test: EntaneerMind Web Application (Local/Staging http://localhost:5173 + API http://localhost:3000), version 1.0.0
* Files: `docs/test-plan.md`, `docs/risks.md`, `docs/rtm.csv`

Table A.1 Change log

| Date | Tag | Section | What changed and why |
| :--- | :--- | :--- | :--- |
| 27 Dec | a1 | All | First version of EntaneerMind Test Plan (Sections 1–8 and Appendices A–C) |

## Appendix B: AI use statement

Table B.1 Student #1 : Ratchaporn Buanut (660610790)

| Which tools used | What for | What was checked or changed |
| :--- | :--- | :--- |
| Gemini (Antigravity) | ช่วยไล่สำรวจโครงสร้างโค้ด Entaneer-back และ Entaneer-font, ร่างรายการความเสี่ยง (Table 2), โครงสร้างแผนการทดสอบ (Table 1–7) และทำ Checklist peer review | ตรวจสอบทุกฟีเจอร์และทุกความเสี่ยง (R1–R10) เทียบกับไฟล์โค้ดจริง (authController.ts, authMiddleware.ts, bookingController.ts, caseController.ts, sessionController.ts, sessionCleanup.ts) ยืนยันว่าไม่มีฟีเจอร์ AI ในระบบและไม่มีข้อมูลส่วนบุคคลจริงตาม PDPA พร้อมตรวจเช็กเกณฑ์คะแนนครบทุกข้อ |

## Appendix C: Contribution

Table C.1 Tester’s role(s): Ratchaporn Buanut (660610790)

| Section(s) | What I did | Evidence (commits, issues, review comments) |
| :--- | :--- | :--- |
| Sections 1–8, Appendix A–B | ศึกษาซอร์สโค้ด EntaneerMind, กำหนดขอบเขต (Scope), วิเคราะห์ความเสี่ยง 10 ข้อ, วางกลยุทธ์การทดสอบ, เกณฑ์ Entry/Exit, แผนสภาพแวดล้อม/ข้อมูล PDPA, ตารางเวลา 3-point, สร้าง docs/test-plan.md, docs/risks.md, docs/rtm.csv และติด tag a1 | Commit tag a1 บน Software-Testing_EntaneerMind-Project (docs/test-plan.md, docs/risks.md, docs/rtm.csv) |

Table C.2: Another member’s role(s): Saranpong Maneesophon (630612191), Pimpitcha Kanitpanyajaroen (640610654)

| Section(s) | What I did | Evidence (commits, issues, review comments) |
| :--- | :--- | :--- |
| Sections 1, 2, 5 | ให้ข้อมูลขอบเขตระบบ EntaneerMind, Repository ซอร์สโค้ด, สถาปัตยกรรมฐานข้อมูล และข้อจำกัดของระบบภายนอก (CMU Entra ID / SMTP) | Source repository (Entaneer-back, Entaneer-font) และการยืนยันขอบเขตกับผู้ทดสอบ |
