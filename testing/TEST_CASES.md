# Test Cases & Traceability Matrix — Entaneer Mind

> **ระบบภายใต้การทดสอบ (SUT):** Entaneer Mind (`Entaneer-back-master` + `Entaneer-font-master`)  
> **เทคนิคที่ครอบคลุม:** Functional (Use-Case & State Transition), Boundary Value Analysis (BVA), Equivalence Partitioning (EP), Decision Table, API & FE↔BE Integration, Security (OWASP / RBAC / IDOR)

---

## 1. Requirements & Risk Traceability Matrix

| Req ID | ฟีเจอร์ / Business Rule | Risk Ref | Test Cases ที่ครอบคลุม |
| :--- | :--- | :--- | :--- |
| **REQ-01** | Authentication (CMU OAuth / Login / JWT Middleware) | PR-01 | TC-FUNC-01, TC-API-01, TC-SEC-01, TC-SEC-02, TC-SEC-03 |
| **REQ-02** | Client Onboarding Flow (`Urgency -> PDPA -> Token -> Waiting -> Home`) | PR-03 | TC-FUNC-02, TC-FUNC-03, TC-FUNC-04, TC-INT-01, TC-INT-02 |
| **REQ-03** | Client Booking & 1 Active Booking Limit | PR-04 | TC-FUNC-05, TC-BVA-01, TC-BVA-02, TC-DT-01, TC-API-02, TC-INT-06 |
| **REQ-04** | Client History & Cancellation Policy (> 24 Hours) | PR-04, PR-03 | TC-FUNC-06, TC-DT-02, TC-INT-04, TC-SEC-05 |
| **REQ-05** | Client Profile View & Update Persistence | PR-06 | TC-FUNC-07, TC-BVA-03, TC-INT-05 |
| **REQ-06** | Counselor Schedule Portal & Slot Management (09:00–16:00) | PR-05 | TC-FUNC-08, TC-BVA-04, TC-BVA-05, TC-DT-03, TC-API-03 |
| **REQ-07** | Counselor Case Notes, Problem Tags & Edit History | PR-02, PR-07 | TC-FUNC-09, TC-BVA-06, TC-API-04, TC-INT-07, TC-SEC-04 |
| **REQ-08** | Counselor Registration Tokens (`TK-XXXXXX`) | PR-03 | TC-FUNC-10, TC-BVA-07, TC-INT-03 |
| **REQ-09** | Counselor User Management & Role Transitions | PR-01, PR-06 | TC-FUNC-11, TC-DT-04, TC-INT-08, TC-SEC-06 |
| **REQ-10** | Counselor Dashboard & Full Report (PDF) | PR-03 | TC-FUNC-12, TC-BVA-08, TC-INT-09 |
| **REQ-11** | Expired Session Cleanup Service (`00:05` Asia/Bangkok) | PR-05 | TC-API-05 |

---

## 2. Functional & State Transition Test Cases

### State Transition Model — Client Onboarding (`flowStatus`)
`[Unauthenticated]` → *(Login)* → `[require_consent]` → *(Submit Urgency + Accept PDPA)* → `[require_token]` → *(Verify Valid RegistrationCode)* → `[waiting_approval]` → *(Counselor Confirms Case)* → `[normal (ClientHome)]`

| TC ID | ชื่อกรณีทดสอบ | Preconditions | ขั้นตอนการทดสอบ (Steps) | ข้อมูลทดสอบ (Test Data) | ผลลัพธ์ที่คาดหวัง (Expected Result) | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-FUNC-01** | เข้าสู่ระบบด้วย JWT ของ Client และโหลดหน้าหลัก | มีบัญชี `client.confirmed@cmu.test` ที่สถานะ `normal` | 1. Login ผ่าน `POST /api/auth/login` รับ JWT<br>2. เก็บ JWT ใน `localStorage.token` แล้วเปิด `localhost:3001` | `cmuAccount: "client.confirmed@cmu.test"` | ระบบเรียก `GET /api/users/me` ได้ `flowStatus: "normal"` และแสดงหน้า `ClientHome` พร้อมเมนู 4 รายการ | High |
| **TC-FUNC-02** | Onboarding Step 1–2: Client ใหม่ผ่าน Urgency และ PDPA | บัญชี `client.new@cmu.test` (`isConsentAccepted=false`) | 1. เปิดระบบด้วย Token ของ `client.new`<br>2. เลือกระดับความเร่งด่วน "ยังพอไหว" กดบันทึก<br>3. อ่าน PDPA และกด "ยอมรับและดำเนินการต่อ" | `urgencyLevel: "medium"`, `urgencyDetails: "เครียดเรื่องสอบ"` | 1. แสดง `UrgencyModal` แล้วเปลี่ยนเป็น `PDPAModal`<br>2. เรียก `POST /api/users/accept-consent` สำเร็จ (`isConsentAccepted=true`)<br>3. แสดง `TokenModal` ต่อทันที | High |
| **TC-FUNC-03** | Onboarding Step 3–4: ใช้ Registration Code ที่ถูกต้องและเข้าหน้า Waiting | Client ยอมรับ PDPA แล้ว และมีรหัส `TK-TEST01` (`isUsed=false`) | 1. กรอก `TK-TEST01` ใน `TokenModal` แล้วกดส่ง<br>2. ตรวจสอบสถานะใน DB และหน้าจอ | `code: "TK-TEST01"` | 1. `POST /api/cases/verify-code` ตอบ `200`<br>2. สร้าง `Case` สถานะ `waiting_confirmation`<br>3. `TK-TEST01` เปลี่ยนเป็น `isUsed=true`<br>4. แสดงหน้า `WaitingPage` | High |
| **TC-FUNC-04** | Onboarding Negative: ใช้ Registration Code ที่ถูกใช้แล้วหรือไม่มีอยู่ | มีรหัส `TK-USED01` (`isUsed=true`) | 1. ส่ง `TK-USED01` ที่ `POST /api/cases/verify-code`<br>2. ส่ง `TK-INVALID` ที่ `POST /api/cases/verify-code` | `TK-USED01`, `TK-INVALID` | 1. ตอบ `400 Code already used`<br>2. ตอบ `404 Invalid code`<br>ไม่มีการสร้าง `Case` ใหม่ | High |
| **TC-FUNC-05** | Client จองคิวรับคำปรึกษาสำเร็จ (Happy Path) | Client สถานะ `normal` ไม่มีนัดค้าง, ห้อง 1 มี slot ว่างในวันพรุ่งนี้เวลา 10:00 | 1. ไปหน้า `Book Session`<br>2. เลือกห้อง 1, เลือกวันพรุ่งนี้, คลิก slot `10:00`<br>3. กรอกเบอร์โทร 10 หลัก + เรื่องที่ปรึกษา<br>4. กด "ยืนยันนัดหมาย" | `phone: "0812345678"`, `description: "ปรึกษาเรื่องการเรียน"` | 1. `POST /api/bookings/book` ตอบ `200`<br>2. Slot เปลี่ยนเป็น `booked` มี `sessionToken` รูปแบบ `6X000N-001`<br>3. บันทึก `SessionHistory` (`CLIENT_BOOKED`)<br>4. พาไปหน้า `History` และเห็นรายการ `upcoming` | High |
| **TC-FUNC-06** | Client ดูประวัติและยกเลิกนัดหมาย | Client มีนัด `upcoming` อยู่ในระบบ | 1. เปิดหน้า `History`<br>2. กดปุ่มยกเลิก (ไอคอน X) และยืนยัน | `sessionId` ของนัดที่จอง | 1. `POST /api/sessions/:id/cancel` ตอบ `200`<br>2. สถานะใน `History` เปลี่ยนเป็น `cancelled`<br>3. Slot ใน DB กลับเป็น `available` และ `caseId = null` | High |
| **TC-FUNC-07** | Client ดูและแก้ไขโปรไฟล์ | Client เข้าสู่ระบบแล้ว | 1. เปิดหน้า `Profile`<br>2. กด "แก้ไข โปรไฟล์" แก้ชื่อ, เบอร์โทร, คณะ<br>3. กด "บันทึกการเปลี่ยนแปลง" และรีเฟรชหน้าเว็บ (F5) | `name: "สมชาย ทดสอบ"`, `phone: "0899998888"`, `department: "วิศวกรรมคอมพิวเตอร์"` | ข้อมูลที่บันทึกต้องอัปเดตลงฐานข้อมูล และหลังกด F5 ยังแสดงค่าใหม่ที่บันทึกไว้ | Medium |
| **TC-FUNC-08** | Counselor จัดการห้องและตารางเวลารายสัปดาห์ | Login เป็น `counselor1@cmu.test` | 1. ไปหน้า `Manage Schedule`<br>2. กด "เพิ่มห้อง" สร้างห้องใหม่พร้อมเลือกเจ้าของห้อง<br>3. คลิกช่องวันจันทร์ `09:00` เพื่อเปิด `ว่าง` และคลิกอีกครั้งเพื่อ `ปิด`<br>4. กด "เปิดทุกช่อง" (Bulk Week) | `roomName: "ห้องทดสอบ A"`, `weekStart: วันจันทร์ถัดไป` | 1. สร้างห้องสำเร็จ (`201`)<br>2. Toggle สลับ `available` ↔ `closed` สำเร็จ<br>3. Bulk Week เปิดครบ 30 ช่อง (5 วัน × 6 ช่วงเวลา) โดยไม่กระทบช่องที่ `booked` | High |
| **TC-FUNC-09** | Counselor บันทึก Case Note, จัดการ Problem Tag และดู Edit History | มี Session ที่ถูกจองในความดูแลของ `counselor1` | 1. เปิดหน้า `Case Notes` คลิกเลือกเคส<br>2. เลือก Mood = 4, พิมพ์ Tag ใหม่กด Enter, กรอก Summary/Interventions/Follow-up<br>3. กด `Save Case Note`<br>4. เปิดดู "ประวัติการแก้ไข" | `moodScale: 4`, `tag: "ความเครียดการเรียน"`, `summary: "ทดสอบสรุป"` | 1. บันทึกสำเร็จ (`200`)<br>2. ข้อมูลและ Tag คงอยู่หลังรีโหลด<br>3. มี Record ใหม่ใน `SessionHistory` (`COUNSELOR_NOTE_UPDATED`) แสดงชื่อผู้แก้และเวลา | High |
| **TC-FUNC-10** | Counselor สร้างและกรอง Registration Token | Login เป็น `counselor1@cmu.test` | 1. ไปที่ `Dashboard`<br>2. กด "สุ่ม Token ใหม่" → กด "ยืนยันและบันทึก"<br>3. ทดสอบสลับ Tab กรอง (`ทั้งหมด`/`ยังไม่ถูกใช้งาน`/`ถูกใช้งานแล้ว`) และรีเฟรชหน้า | Token รูปแบบ `TK-XXXXXX` | 1. `POST /api/counselor/tokens` ตอบ `201`<br>2. Token ใหม่ปรากฏในหมวด "ยังไม่ถูกใช้งาน" แม้หลังรีเฟรชหน้า | Medium |
| **TC-FUNC-11** | Counselor เพิ่มผู้ใช้ใหม่และเปลี่ยน Role | Login เป็น `counselor1@cmu.test` | 1. ไปหน้า `User Management` กด "เพิ่มผู้ใช้ใหม่" เพิ่ม `newstudent@cmu.test` เป็น `client`<br>2. กดเปลี่ยน Role เป็น `counselor`<br>3. กดลบผู้ใช้ | `cmuAccount: "newstudent@cmu.test"` | 1. เพิ่มสำเร็จ (`201`) พร้อม `isConsentAccepted=true` และ confirmed case<br>2. เปลี่ยน Role สำเร็จ (`200`)<br>3. ลบผู้ใช้สำเร็จ (`200`) | Medium |
| **TC-FUNC-12** | Counselor สร้างรายงาน Full Report และ Export PDF | Login เป็น `counselor1@cmu.test` มีข้อมูล Session ในเดือนปัจจุบัน | 1. ไปหน้า `Full Report`<br>2. เลือกช่วงวันที่ "เดือนนี้" กด "แสดงตัวอย่าง"<br>3. กด "บันทึกเป็น PDF" | `fromDate`: ต้นเดือน, `toDate`: วันนี้ | แสดงตัวเลขสถิติจริงตรงกับฐานข้อมูล (ไม่เป็น 0 ทั้งหมด ไม่เป็น `NaN%`) และเปิดหน้าต่าง Print Preview ได้ | High |

---

## 3. Boundary Value Analysis (BVA) & Equivalence Partitioning (EP)

| TC ID | ฟิลด์ / ฟังก์ชัน | Partition / ขอบเขตที่ทดสอบ | ค่าทดสอบ (Test Inputs) | Expected Result |
| :--- | :--- | :--- | :--- | :--- |
| **TC-BVA-01** | `phone` ใน `POST /api/bookings/book` (Regex `^\d{10}$`) | Valid: 10 หลัก<br>Invalid: 9 หลัก, 11 หลัก, มีตัวอักษร, ค่าว่าง | `"081234567"` (9), `"0812345678"` (10), `"08123456789"` (11), `"081-234-567"` | 10 หลัก → `200`<br>9 หลัก, 11 หลัก, มีขีด → `400 phone must be 10 digits` |
| **TC-BVA-02** | `studentId` ใน `POST /api/bookings/book` (Regex `^\d{9}$`) | Valid: 9 หลัก<br>Invalid: 8 หลัก, 10 หลัก, ตัวอักษร | `"66061000"` (8), `"660610001"` (9), `"6606100012"` (10), `"66061000A"` | 9 หลัก → `200`<br>8 หลัก, 10 หลัก, ตัวอักษร → `400 studentId must be 9 digits` |
| **TC-BVA-03** | `name` ใน `PUT /api/client/profile` (`length >= 2`) | Valid: ≥ 2 ตัวอักษร<br>Invalid: 0, 1 ตัวอักษร, ช่องว่างล้วน | `""`, `" "`, `"ก"` (1), `"กข"` (2) | `""`, `" "`, `"ก"` → `400 Name must be at least 2 characters long`<br>`"กข"` → `200` |
| **TC-BVA-04** | `timeStart` (ชั่วโมง) ใน `POST /api/slots` (09:00–15:00) | Valid: 09:00..15:00<br>Invalid: 08:00, 16:00, อดีต | วันพรุ่งนี้เวลา `08:00`, `09:00`, `15:00`, `16:00` (ทดสอบทั้ง `+07:00` และ `Z`) | ตามสเปกเวลาไทย: `09:00`, `15:00` → `201`; `08:00`, `16:00` → `400`<br>*(หมายเหตุ: คาดว่าจะพบ Timezone Bug เพราะโค้ดใช้ `getUTCHours()`)* |
| **TC-BVA-05** | `timeStart` (นาที) ใน `POST /api/slots` (top of hour) | Valid: `:00`<br>Invalid: `:01`, `:30`, `:59` | `10:00`, `10:01`, `10:30`, `10:59` | `:00` → `201`; ค่าอื่น → `400` |
| **TC-BVA-06** | `moodScale` ใน Case Note (เปรียบเทียบ 2 Endpoint) | Endpoint A (`/api/sessions/:id/case-note`): 1..5<br>Endpoint B (`/api/cases/sessions/:id/note`): 1..10 | `0`, `1`, `5`, `6`, `10`, `11`, `2.5`, `"abc"` | Endpoint A: `1, 5` → `200`; `0, 6, 2.5` → `400`<br>Endpoint B: `1, 5, 6, 10` → `200`; `0, 11, 2.5` → `400` *(บันทึกความไม่สอดคล้องของสเปก)* |
| **TC-BVA-07** | `code` ใน `POST /api/counselor/tokens` (`^TK-[A-Z0-9]{6}$`) | Valid: `TK-` + 6 ตัวพิมพ์ใหญ่/ตัวเลข<br>Invalid: 5 ตัว, 7 ตัว, ตัวพิมพ์เล็ก, ซ้ำ | `"TK-12345"` (5), `"TK-123456"` (6), `"TK-1234567"` (7), `"TK-abcdef"`, `"TK-TEST01"` (ซ้ำ) | 6 ตัวพิมพ์ใหญ่/เลข → `201`<br>5/7 ตัว/พิมพ์เล็ก → `400`<br>ซ้ำ → `409` |
| **TC-BVA-08** | ช่วงวันที่ใน `GET /api/counselor/report` และ `ReportGenerator` | Valid: `start == end`, `start < end`, ช่วงที่ไม่มีข้อมูล (0 session)<br>Invalid: `start > end`, รูปแบบผิด, ไม่ส่งค่า | `start=2026-12-01&end=2026-12-01`, `start=2020-01-01&end=2020-01-02` (0 session), `start=2026-12-31&end=2026-12-01`, `start=invalid` | ข้อมูล 0 session ต้องแสดง `0%` (ห้าม `NaN%`); `start > end` หรือ format ผิดควรคืน `400` |

---

## 4. Decision Table Test Cases

### TC-DT-01: เงื่อนไขการจองคิว (`POST /api/bookings/book`)
| เงื่อนไข (Conditions) | Rule 1 | Rule 2 | Rule 3 | Rule 4 | Rule 5 |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Slot มีอยู่และสถานะ `available` | T | F (`booked`) | F (`closed`) | T | T |
| Client ยังไม่มีนัด `booked` ค้างอยู่ | T | T | T | **F (มีนัดแล้ว)** | T |
| ข้อมูล `phone` ถูกต้อง (10 หลัก) | T | T | T | T | F |
| **Expected Result** | `200 Booked` | `409 Already booked` | `409` / Reject | **ควรปฏิเสธ (1 นัด/คน)** *(คาดว่า BE ยอมให้ผ่าน — Defect!)* | `400 Invalid phone` |

### TC-DT-02: นโยบายการยกเลิกนัด (`POST /api/sessions/:id/cancel`)
| เงื่อนไข (Conditions) | Rule 1 | Rule 2 | Rule 3 | Rule 4 |
| :--- | :---: | :---: | :---: | :---: |
| เป็นเจ้าของนัด (`session.case.clientId == req.user.clientId`) | T | T | T | F |
| เวลาก่อนถึงนัดหมาย `> 24 ชั่วโมง` (ตาม README) | T (> 24 ชม.) | **F (= 23 ชม.)** | **F (เลยเวลานัดแล้ว)** | T |
| **Expected Result** | `200 Cancelled`, slot กลับเป็น `available` | **ควรปฏิเสธ `400` ตามนโยบาย > 24 ชม.** *(คาดว่า BE ยอมให้ยกเลิก — Defect!)* | **ควรปฏิเสธ `400`** *(คาดว่า BE ยอมให้ยกเลิก — Defect!)* | `403 Forbidden` |

### TC-DT-03: การจัดการ Slot ใน Session Portal (`toggleSlot` & `bulkWeek`)
| เงื่อนไข | Rule 1 (ไม่มี slot) | Rule 2 (`available`) | Rule 3 (`closed`) | Rule 4 (`booked`) |
| :--- | :---: | :---: | :---: | :---: |
| `PUT /api/session-portal/slots/toggle` | สร้างใหม่เป็น `available` | เปลี่ยนเป็น `closed` | เปลี่ยนเป็น `available` | `409 Slot is booked` |
| `PUT /api/session-portal/week/bulk` (`makeAvailable=false`) | สร้างเป็น `closed` | เปลี่ยนเป็น `closed` | คงเดิม (`closed`) | **ข้าม (ไม่ทับนัดที่จองแล้ว)** |

### TC-DT-04: การเปลี่ยนบทบาทผู้ใช้ (`PATCH /api/counselor/users/:userId/role`)
| เงื่อนไข | Rule 1 (แก้ตัวเอง) | Rule 2 (Role เดิม) | Rule 3 (Counselor → Client มี active sessions) | Rule 4 (Counselor → Client ไม่มี active sessions) | Rule 5 (Client → Counselor มี active cases) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Expected Result** | `400 Cannot change your own role` | `400 User already has role` | `400 Cannot demote counselor with active sessions` | `200` ลบ `Counselor` สร้าง `Client` | `200` ยกเลิก active cases, ลบ `Client`, สร้าง `Counselor` |

---

## 5. API & Integration Test Cases (เน้นจุดเชื่อมต่อ FE↔BE)

| TC ID | จุดเชื่อมต่อ / API | สิ่งที่ตรวจสอบ | Expected Result (ตามสเปก / UI ที่คาดหวัง) |
| :--- | :--- | :--- | :--- |
| **TC-API-01** | `GET /api/users/me` | ตรวจ `flowStatus` ตามสถานะใน DB ครบ 4 สถานะ | คืน `require_consent`, `require_token`, `waiting_approval`, `normal` ถูกต้องตามเงื่อนไข |
| **TC-API-02** | `POST /api/bookings/book` (Concurrency) | ยิง Request จอง `sessionId` เดียวกันพร้อมกัน 2 คน (Promise.all) | ต้องสำเร็จเพียง **1 คน** (`200`) และอีกคนต้องได้ `409 Session already booked` (Atomic Transaction) |
| **TC-API-03** | `POST /api/slots` (Overlap Check) | สร้าง slot ซ้ำเวลาเดิมของ Counselor เดียวกัน | ตอบ `409 Time slot conflicts with existing slot` |
| **TC-API-04** | `GET /api/sessions/case-note/by-code/:caseCode` | ค้นหาด้วย `sessionToken` ที่ถูกต้อง vs ไม่มีอยู่ | เจอ → คืนข้อมูล Case Note ครบ (`200`); ไม่เจอ → `404` |
| **TC-API-05** | `cleanupExpiredSessions()` | สร้าง slot ย้อนหลัง 2 วัน (สถานะ `available`, `closed`, `booked`) แล้วรันฟังก์ชัน | ลบเฉพาะ `available`/`closed` ที่ `caseId=null`; ห้ามลบ slot ที่ `booked` หรืออนาคต |
| **TC-INT-01** | FE `UrgencyModal` → `POST /api/cases/urgency` | ส่งข้อมูลจากหน้า Urgency Modal | ควรบันทึก `priority` ลง DB ได้สำเร็จ *(ตรวจสอบ 404 Defect)* |
| **TC-INT-02** | FE `App.tsx` ↔ `GET /api/counselor/users?role=client` | ดึงรายชื่อรอคิว (`waitingCaseId`) มาแสดงใน `CounselorDashboard` | Response ควรมี `waitingCaseId` เพื่อให้ตารางรอคิวแสดงและกดยืนยันได้ *(ตรวจสอบ Missing Field Defect)* |
| **TC-INT-03** | FE `CounselorDashboard` → `DELETE /api/counselor/tokens/:id` | กดปุ่มลบ Token ที่ยังไม่ถูกใช้ | ควรลบออกจาก DB ได้จริง (`200`) *(ตรวจสอบ 404 Defect)* |
| **TC-INT-04** | FE `ClientHistory` ↔ `GET /api/sessions/history` | แสดงคอลัมน์ `Session Token` ในตารางประวัติ | Response ควรส่ง `sessionToken` กลับมา ไม่ใช่ `—` ตลอด *(ตรวจสอบ Missing Field Defect)* |
| **TC-INT-05** | FE `ClientProfile` ↔ `PUT /api/client/profile` | กดบันทึกโปรไฟล์แล้วรีเฟรช | ควรยิง `PUT /api/client/profile` และข้อมูลต้องคงอยู่หลังรีโหลด *(ตรวจสอบ Unwired API Defect)* |
| **TC-INT-06** | FE `BookingPage` ↔ `POST /api/bookings/book` | จองคิวที่ 2 ผ่าน API ขณะมีคิวแรกอยู่แล้ว | Backend ควรบังคับกฎ 1 Active Booking ให้ตรงกับข้อความเตือนบน UI |
| **TC-INT-07** | FE `CaseNotePage` ↔ `GET /api/sessions/:id/edit-history` | แสดงรายการ Edit History (`key={h.historyId}`) | Backend ควรคืน `historyId` เป็นตัวเลขจริง (ไม่เป็น `undefined`) |
| **TC-INT-08** | FE `CounselorUserManagement` (ปุ่ม Suspend) | กดระงับผู้ใช้แล้วรีเฟรชหน้า | สถานะระงับควรบันทึกใน DB และคงอยู่หลังรีโหลด |
| **TC-INT-09** | FE `ReportGenerator` & `CounselorDashboard` ↔ `GET /api/counselor/report` | แสดงสถิติ `totalSessions`, `completedSessions`, `topTags`, `byDepartment`, `counselorWorkload`, `monthlySessions` | โครงสร้าง JSON ของ BE กับตัวแปรที่ FE อ่านต้องตรงกัน และแสดงตัวเลขตรงตาม DB *(ตรวจสอบ Schema Mismatch Defect)* |

---

## 6. Security Test Cases (OWASP Top 10 — Localhost Only)

| TC ID | หมวด OWASP / ประเภท | วิธีการทดสอบ | Expected Result (Secure Behavior) |
| :--- | :--- | :--- | :--- |
| **TC-SEC-01** | Broken Authentication (Unauthenticated Access) | เรียก Protected Endpoints (`/api/users/me`, `/api/counselor/users`, `/api/sessions/history`) โดยไม่แนบ Header `Authorization` หรือแนบ Token ปลอม/หมดอายุ | ไม่มี Token → `401 Access denied`<br>Token ปลอม/หมดอายุ → `403 Invalid token` |
| **TC-SEC-02** | Broken Authentication (Passwordless Login / Account Takeover) | ส่ง `POST /api/auth/login` ด้วย `{ "cmuAccount": "counselor1@cmu.test" }` โดยไม่ต้องยืนยันตัวตนผ่าน CMU OAuth หรือรหัสผ่าน | **ใน Production ควรปิดหรือจำกัดสิทธิ์** — หากได้ JWT ของ Counselor ทันที ให้บันทึกเป็น **Severity-1 Critical Security Defect** |
| **TC-SEC-03** | Broken Access Control (Privilege Escalation via Register) | ส่ง `POST /api/auth/register` โดยระบุ `"roleName": "counselor"` | ไม่ควรอนุญาตให้ผู้ใช้ทั่วไปสมัครเป็น `counselor` เองได้ — หากสร้างได้ให้บันทึกเป็น **Severity-1 Critical Security Defect** |
| **TC-SEC-04** | Broken Access Control (Vertical RBAC) | ใช้ JWT ของ `client` ยิง Endpoint เฉพาะ Counselor (`GET /api/counselor/users`, `POST /api/counselor/tokens`, `GET /api/counselor/report`, `PUT /api/session-portal/slots/toggle`) | ทุก Endpoint ต้องตอบ `403 Access denied - Insufficient permissions` |
| **TC-SEC-05** | IDOR (Horizontal Access Control — Client & Counselor) | 1. `client1` ยิง `POST /api/sessions/:sessionId/cancel` โดยใช้ `sessionId` ที่ `client2` จอง<br>2. `counselor2` ยิง `GET/PUT /api/sessions/:sessionId/case-note` หรือ `DELETE /api/slots/:sessionId` ของ `counselor1` | ทั้ง 2 กรณีต้องตอบ `403 Forbidden` และข้อมูลต้องไม่ถูกเปลี่ยนแปลง |
| **TC-SEC-06** | Self-Protection & Input Sanitization | 1. Counselor ลบตัวเอง (`DELETE /api/counselor/users/:ownId`) หรือเปลี่ยน Role ตัวเอง<br>2. ส่ง Payload ที่มี `<script>alert(1)</script>` ใน `description` / `counselorNote` / `roomName` แล้วตรวจการแสดงผลใน Report HTML/PDF | 1. ตอบ `400 Cannot delete yourself / change your own role`<br>2. ใน Report PDF (สร้าง HTML ด้วย template string ใน `ReportGenerator.tsx`) ต้องไม่รันสคริปต์ XSS *(ตรวจ Stored XSS Risk ใน `generatePDFReport`!)* |
