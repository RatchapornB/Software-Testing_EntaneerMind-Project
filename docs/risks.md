# Product Risk Register — EntaneerMind (A1)

อ้างอิงซอร์สโค้ด: `https://github.com/RatchapornB/Software-Testing_EntaneerMind-Project` (`v1.0.0`, tag `a1` — ต้นฉบับ `Entaneer-back` / `Entaneer-font`)

เกณฑ์การให้คะแนน:
- **Likelihood (1–3):** 1 = ต่ำ, 2 = ปานกลาง, 3 = สูง
- **Impact (1–3):** 1 = ต่ำ, 2 = ปานกลาง, 3 = สูง
- **Level:** `Likelihood × Impact` (เรียงจากสูงไปต่ำ)

| ID | Risk (as a failure) | Linked items | Likelihood (1–3) | Impact (1–3) | Level | Mitigation: test level, type and technique | Code evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| R1 | ผู้ไม่หวังดีปลอม JWT Token เพื่อเข้าถึงบันทึกคำปรึกษาของผู้อื่นได้ หากไม่ได้ตั้งค่า `JWT_SECRET` และระบบตกไปใช้ค่าคงที่เริ่มต้น (`secret-key-sud-yod`) | F6, F4 | 3 | 3 | 9 | API/System; Security; ตรวจการตั้งค่า Secret, ทดสอบ forged token และสแกนด้วย OWASP ZAP | `src/middleware/authMiddleware.ts:5`, `src/controllers/authController.ts:7` |
| R2 | บุคคลอื่นสวมรอยล็อกอินเป็น Client หรือ Counselor ด้วยอีเมล `@cmu.ac.th` โดยไม่ต้องยืนยันรหัสผ่านผ่าน endpoint `/api/auth/login` | F6, F4 | 3 | 3 | 9 | API; Security & Functional; Access control testing, Negative auth tests | `src/controllers/authController.ts:55-90` |
| R3 | ผู้รับคำปรึกษา 2 คนจองช่วงเวลา `available` เดียวกันพร้อมกัน ทำให้เกิดการจองซ้อน หรือรหัส `sessionToken` ชนกันจนระบบล้มเหลว | F1 | 2 | 3 | 6 | API/Integration; Functional & Concurrency; State transition + Parallel API booking tests | `src/controllers/bookingController.ts:277-299` |
| R4 | ผู้ใช้สิทธิ์ `client` ที่ยังไม่ได้กดยอมรับ PDPA (`isConsentAccepted = false`) สามารถยิง API จองคิวได้สำเร็จโดยไม่ถูกบล็อก | F1, F6 | 2 | 3 | 6 | API/System; Functional & Compliance; Decision table (role × consent state) | `src/controllers/bookingController.ts:173-209`, `src/middleware/authMiddleware.ts:120` |
| R5 | ผู้ใช้ยกเลิกนัดหมายของคนอื่นได้ หรือยกเลิกรอบนัดที่เลยเวลา/เสร็จสิ้นไปแล้ว ทำให้ข้อมูลประวัติการรักษาและสถานะรอบผิดเพี้ยน | F2 | 2 | 3 | 6 | API/Integration; Functional & Security; Ownership authorization + State transition testing | `src/controllers/sessionController.ts:131-165` |
| R6 | การส่งคำขอใช้ `RegistrationCode` เดียวกันพร้อมกัน 2 ครั้งผ่านการตรวจสอบ `isUsed = false` ทั้งคู่ ทำให้เกิดเคสซ้ำจากรหัสใช้ครั้งเดียว | F3 | 2 | 3 | 6 | API/Integration; Functional & Concurrency; Concurrent transaction + BVA/negative code tests | `src/controllers/caseController.ts:73-98` |
| R7 | ผู้ใช้จองช่วงเวลาในอดีตที่เลยเวลาไปแล้วได้ เนื่องจาก `bookSession()` ไม่เช็ก `timeStart > now` และ Cron ล้างรอบรันแค่วันละ 1 ครั้ง (00:05 น.) | F1, F5 | 2 | 2 | 4 | Unit & API; Functional; Boundary Value Analysis (past/now/future timestamps) + Cleanup unit test | `src/controllers/bookingController.ts:273-295`, `src/services/sessionCleanup.ts:3-34` |
| R8 | ข้อมูลอินพุตไม่ถูกต้อง เช่น `studentId` ไม่ครบ 9 หลัก, `phone` ไม่ครบ 10 หลัก หรือ `moodScale` นอกช่วง 1–10 ถูกบันทึกเข้าระบบหรือคืน 500 แทน 400 | F1, F4 | 2 | 2 | 4 | Unit & API; Functional; Equivalence Partitioning (EP) & Boundary Value Analysis (BVA) | `src/controllers/bookingController.ts:194-200`, `src/controllers/caseController.ts:134-139` |
| R9 | หน้าค้นหาตารางว่าง (`GET /api/bookings/sessions`) และการจองคิวตอบสนองช้ากว่า 2 วินาที (p95) หรือ DB connection เต็มเมื่อมีนักศึกษาเข้าพร้อมกัน 50 คนช่วงสอบ | F1 | 2 | 2 | 4 | System; Performance; Load testing ด้วย k6 (50 VUs) วัด p95 latency และ error rate | `src/controllers/bookingController.ts:90-165, 173-385` |
| R10 | หน้าจองคิวและหน้าต่างยอมรับ PDPA ไม่ผ่านเกณฑ์การเข้าถึง WCAG 2.1 AA (ขาด label, คอนทราสต์ต่ำ หรือใช้คีย์บอร์ดไม่ได้) ทำให้ผู้ใช้บางกลุ่มจองคิวไม่ได้ | F1, F6 | 1 | 3 | 3 | System/UI; Usability & Accessibility; Automated audit ด้วย axe/Lighthouse + Keyboard exploratory check | `Entaneer-font/src/components/PDPAModal.tsx`, `Client/*` |
