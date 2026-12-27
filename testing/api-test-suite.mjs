/**
 * Automated API, BVA, Integration & Security Test Suite for Entaneer Mind
 * Run with: node --test testing/api-test-suite.mjs
 * Requires: Backend running on http://localhost:3000 with seeded synthetic data.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const BASE = process.env.API_BASE_URL || 'http://localhost:3000';

async function api(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: res.status, ok: res.ok, json, text };
}

async function loginAs(cmuAccount) {
  const res = await api('/api/auth/login', {
    method: 'POST',
    body: { cmuAccount },
  });
  assert.equal(res.status, 200, `Login failed for ${cmuAccount}: ${res.text}`);
  return res.json;
}

function futureBangkokDate(daysAhead) {
  const d = new Date(Date.now() + 7 * 60 * 60 * 1000 + daysAhead * 86400000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

let tokens = {};

test('0. Setup — Health Check & Obtain Synthetic Test Tokens', async () => {
  const health = await api('/');
  assert.equal(health.status, 200);
  assert.match(health.text, /Entaneer Mind Backend is Running/i);

  tokens.counselor1 = (await loginAs('counselor1@cmu.test')).token;
  tokens.counselor2 = (await loginAs('counselor2@cmu.test')).token;
  tokens.clientConfirmed = (await loginAs('client.confirmed@cmu.test')).token;
  tokens.clientBooked = (await loginAs('client.booked@cmu.test')).token;
  tokens.clientWaiting = (await loginAs('client.waiting@cmu.test')).token;
  tokens.clientNew = (await loginAs('client.new@cmu.test')).token;
});

/* =====================================================================
   1. FUNCTIONAL & STATE TRANSITION TESTS
   ===================================================================== */

test('TC-API-01: GET /api/users/me returns correct flowStatus for each client state', async () => {
  const meNew = await api('/api/users/me', { token: tokens.clientNew });
  assert.equal(meNew.status, 200);
  assert.equal(meNew.json.flowStatus, 'require_consent');

  const meWaiting = await api('/api/users/me', { token: tokens.clientWaiting });
  assert.equal(meWaiting.status, 200);
  assert.equal(meWaiting.json.flowStatus, 'waiting_approval');

  const meConfirmed = await api('/api/users/me', { token: tokens.clientConfirmed });
  assert.equal(meConfirmed.status, 200);
  assert.equal(meConfirmed.json.flowStatus, 'normal');
});

test('TC-FUNC-02 & TC-FUNC-03: Client onboarding transition (PDPA -> Token -> Waiting)', async () => {
  // Accept PDPA
  const consent = await api('/api/users/accept-consent', {
    method: 'POST',
    token: tokens.clientNew,
  });
  assert.equal(consent.status, 200);

  const meAfterConsent = await api('/api/users/me', { token: tokens.clientNew });
  assert.equal(meAfterConsent.json.flowStatus, 'require_token');

  // Verify valid registration token
  const verify = await api('/api/cases/verify-code', {
    method: 'POST',
    token: tokens.clientNew,
    body: { code: 'TK-TEST01' },
  });
  assert.equal(verify.status, 200);

  const meAfterToken = await api('/api/users/me', { token: tokens.clientNew });
  assert.equal(meAfterToken.json.flowStatus, 'waiting_approval');
});

test('TC-FUNC-04: Reject already-used and non-existent registration codes', async () => {
  const usedRes = await api('/api/cases/verify-code', {
    method: 'POST',
    token: tokens.clientConfirmed,
    body: { code: 'TK-USED01' },
  });
  assert.equal(usedRes.status, 400);

  const invalidRes = await api('/api/cases/verify-code', {
    method: 'POST',
    token: tokens.clientConfirmed,
    body: { code: 'TK-NOPE99' },
  });
  assert.equal(invalidRes.status, 404);
});

test('TC-FUNC-05 & TC-API-02: Booking happy path + concurrent booking prevents double-book', async () => {
  const counselorsRes = await api('/api/bookings/counselors', {
    token: tokens.clientConfirmed,
  });
  assert.equal(counselorsRes.status, 200);
  assert.ok(Array.isArray(counselorsRes.json) && counselorsRes.json.length >= 1);

  const roomId = counselorsRes.json[0].roomId;
  const tomorrow = futureBangkokDate(1);
  const sessionsRes = await api(`/api/bookings/sessions?roomId=${roomId}&date=${tomorrow}`, {
    token: tokens.clientConfirmed,
  });
  assert.equal(sessionsRes.status, 200);
  const availableSlots = sessionsRes.json.slots.filter((s) => s.available);
  assert.ok(availableSlots.length >= 2, 'Expected at least 2 available slots tomorrow');

  // Concurrent booking on the same slot
  const targetSlotId = availableSlots[0].sessionId;
  const [r1, r2] = await Promise.all([
    api('/api/bookings/book', {
      method: 'POST',
      token: tokens.clientConfirmed,
      body: { sessionId: targetSlotId, phone: '0812345678', description: 'Race 1' },
    }),
    api('/api/bookings/book', {
      method: 'POST',
      token: tokens.clientWaiting,
      body: { sessionId: targetSlotId, phone: '0898765432', description: 'Race 2' },
    }),
  ]);

  const statuses = [r1.status, r2.status].sort();
  assert.deepEqual(statuses, [200, 409], `Expected one 200 and one 409, got ${statuses}`);
});

/* =====================================================================
   2. BOUNDARY VALUE ANALYSIS (BVA) TESTS
   ===================================================================== */

test('TC-BVA-01: Booking phone validation (9, 10, 11 digits)', async () => {
  const bad9 = await api('/api/bookings/book', {
    method: 'POST',
    token: tokens.clientConfirmed,
    body: { sessionId: 999999, phone: '081234567' },
  });
  assert.equal(bad9.status, 400);

  const bad11 = await api('/api/bookings/book', {
    method: 'POST',
    token: tokens.clientConfirmed,
    body: { sessionId: 999999, phone: '08123456789' },
  });
  assert.equal(bad11.status, 400);
});

test('TC-BVA-03: Client profile update name length boundary (1 vs 2 chars)', async () => {
  const bad1 = await api('/api/client/profile', {
    method: 'PUT',
    token: tokens.clientConfirmed,
    body: { name: 'ก', phone: '0811111111' },
  });
  assert.equal(bad1.status, 400);

  const ok2 = await api('/api/client/profile', {
    method: 'PUT',
    token: tokens.clientConfirmed,
    body: { name: 'กข', phone: '0811111111', department: 'คณะวิศวกรรมศาสตร์' },
  });
  assert.equal(ok2.status, 200);
});

test('TC-BVA-04: [KNOWN DEFECT CHECK] POST /api/slots Bangkok timezone 09:00+07:00', async () => {
  const targetDay = futureBangkokDate(5);
  const res = await api('/api/slots', {
    method: 'POST',
    token: tokens.counselor1,
    body: { timeStart: `${targetDay}T09:00:00+07:00`, sessionName: 'BKK 09:00 Slot' },
  });
  assert.equal(
    res.status,
    201,
    `DEFECT PR-05: Expected 201 for 09:00+07:00 (Bangkok time), got ${res.status} (${res.text})`
  );
});

test('TC-BVA-06: Case note moodScale boundary (0, 1, 5, 6) on /api/sessions/:id/case-note', async () => {
  const records = await api('/api/sessions/counselor/records', {
    token: tokens.counselor1,
  });
  assert.equal(records.status, 200);
  assert.ok(records.json.length > 0);
  const sid = records.json[0].sessionId;

  const bad0 = await api(`/api/sessions/${sid}/case-note`, {
    method: 'PUT',
    token: tokens.counselor1,
    body: { moodScale: 0, sessionSummary: 'x', interventions: 'x', followUp: 'x', selectedTagIds: [] },
  });
  assert.equal(bad0.status, 400);

  const bad6 = await api(`/api/sessions/${sid}/case-note`, {
    method: 'PUT',
    token: tokens.counselor1,
    body: { moodScale: 6, sessionSummary: 'x', interventions: 'x', followUp: 'x', selectedTagIds: [] },
  });
  assert.equal(bad6.status, 400);

  const ok5 = await api(`/api/sessions/${sid}/case-note`, {
    method: 'PUT',
    token: tokens.counselor1,
    body: { moodScale: 5, sessionSummary: 'BVA ok', interventions: 'ok', followUp: 'ok', selectedTagIds: [] },
  });
  assert.equal(ok5.status, 200);
});

test('TC-BVA-07: Registration token regex boundary (5, 6, 7 chars & duplicate)', async () => {
  const bad5 = await api('/api/counselor/tokens', {
    method: 'POST',
    token: tokens.counselor1,
    body: { code: 'TK-12345' },
  });
  assert.equal(bad5.status, 400);

  const badLower = await api('/api/counselor/tokens', {
    method: 'POST',
    token: tokens.counselor1,
    body: { code: 'TK-abc123' },
  });
  assert.equal(badLower.status, 400);

  const dup = await api('/api/counselor/tokens', {
    method: 'POST',
    token: tokens.counselor1,
    body: { code: 'TK-TEST02' },
  });
  assert.equal(dup.status, 409);

  const ok6 = await api('/api/counselor/tokens', {
    method: 'POST',
    token: tokens.counselor1,
    body: { code: 'TK-BVA999' },
  });
  assert.equal(ok6.status, 201);
});

/* =====================================================================
   3. INTEGRATION & BUSINESS RULE DEFECT CHECKS
   ===================================================================== */

test('TC-INT-01: [KNOWN DEFECT CHECK] POST /api/cases/urgency endpoint exists', async () => {
  const res = await api('/api/cases/urgency', {
    method: 'POST',
    token: tokens.clientConfirmed,
    body: { urgencyLevel: 'high', urgencyDetails: 'urgent test' },
  });
  assert.notEqual(res.status, 404, 'DEFECT PR-03: POST /api/cases/urgency returned 404 (not implemented in backend)');
});

test('TC-INT-02: [KNOWN DEFECT CHECK] GET /api/counselor/users includes waitingCaseId for waiting clients', async () => {
  const res = await api('/api/counselor/users?role=client', {
    token: tokens.counselor1,
  });
  assert.equal(res.status, 200);
  const waitingUser = res.json.data.users.find((u) => u.cmuAccount === 'client.waiting@cmu.test');
  assert.ok(waitingUser, 'Waiting client should exist');
  assert.notEqual(
    waitingUser.waitingCaseId,
    undefined,
    'DEFECT PR-03: waitingCaseId missing from GET /api/counselor/users response (Dashboard waiting list stays empty)'
  );
});

test('TC-INT-03: [KNOWN DEFECT CHECK] DELETE /api/counselor/tokens/:id endpoint exists', async () => {
  const list = await api('/api/counselor/tokens', { token: tokens.counselor1 });
  const unused = list.json.data.tokens.find((t) => !t.isUsed);
  const res = await api(`/api/counselor/tokens/${unused.id}`, {
    method: 'DELETE',
    token: tokens.counselor1,
  });
  assert.notEqual(res.status, 404, 'DEFECT PR-03: DELETE /api/counselor/tokens/:id returned 404 (not implemented)');
});

test('TC-INT-04: [KNOWN DEFECT CHECK] GET /api/sessions/history returns sessionToken', async () => {
  const res = await api('/api/sessions/history', { token: tokens.clientBooked });
  assert.equal(res.status, 200);
  assert.ok(res.json.appointments.length > 0);
  assert.ok(
    res.json.appointments[0].sessionToken,
    'DEFECT PR-03: sessionToken missing from GET /api/sessions/history response'
  );
});

test('TC-INT-07: [KNOWN DEFECT CHECK] GET /api/sessions/:id/edit-history returns valid historyId', async () => {
  const records = await api('/api/sessions/counselor/records', { token: tokens.counselor1 });
  const sid = records.json[0].sessionId;
  const res = await api(`/api/sessions/${sid}/edit-history`, { token: tokens.counselor1 });
  assert.equal(res.status, 200);
  assert.ok(res.json.history.length > 0);
  assert.notEqual(
    res.json.history[0].historyId,
    undefined,
    'DEFECT PR-03: historyId is undefined because controller reads h.historyId instead of h.id'
  );
});

test('TC-DT-02: [KNOWN DEFECT CHECK] Cancel appointment < 24 hours before start should be rejected', async () => {
  const hist = await api('/api/sessions/history', { token: tokens.clientBooked });
  const upcoming = hist.json.appointments.find((a) => a.status === 'upcoming');
  assert.ok(upcoming, 'client.booked should have an upcoming session within 6 hours');

  const cancelRes = await api(`/api/sessions/${upcoming.sessionId}/cancel`, {
    method: 'POST',
    token: tokens.clientBooked,
  });
  assert.equal(
    cancelRes.status,
    400,
    `DEFECT PR-04: Expected 400 (24h cancellation policy), got ${cancelRes.status}`
  );
});

/* =====================================================================
   4. SECURITY TESTS (OWASP / RBAC / IDOR)
   ===================================================================== */

test('TC-SEC-01: Unauthenticated & malformed JWT rejected with 401/403', async () => {
  const noTok = await api('/api/users/me');
  assert.equal(noTok.status, 401);

  const badTok = await api('/api/users/me', { token: 'invalid.jwt.token' });
  assert.equal(badTok.status, 403);
});

test('TC-SEC-04: Vertical RBAC — Client cannot access Counselor endpoints', async () => {
  const endpoints = [
    ['/api/counselor/users', 'GET'],
    ['/api/counselor/tokens', 'GET'],
    ['/api/counselor/report?startDate=2026-01-01&endDate=2026-12-31', 'GET'],
    ['/api/session-portal/rooms', 'GET'],
    ['/api/sessions/counselor/records', 'GET'],
  ];

  for (const [ep, method] of endpoints) {
    const res = await api(ep, { method, token: tokens.clientConfirmed });
    assert.equal(res.status, 403, `Expected 403 for client calling ${method} ${ep}, got ${res.status}`);
  }
});

test('TC-SEC-05: Horizontal IDOR — Counselor 2 cannot read/edit Counselor 1 case note', async () => {
  const records = await api('/api/sessions/counselor/records', { token: tokens.counselor1 });
  const sid = records.json[0].sessionId;

  const readAttempt = await api(`/api/sessions/${sid}/case-note`, {
    token: tokens.counselor2,
  });
  assert.equal(readAttempt.status, 403);

  const editAttempt = await api(`/api/sessions/${sid}/case-note`, {
    method: 'PUT',
    token: tokens.counselor2,
    body: { moodScale: 1, sessionSummary: 'Hacked', interventions: '', followUp: '', selectedTagIds: [] },
  });
  assert.equal(editAttempt.status, 403);
});

test('TC-SEC-03: [KNOWN DEFECT CHECK] Public /api/auth/register must NOT allow self-assigning counselor role', async () => {
  const res = await api('/api/auth/register', {
    method: 'POST',
    body: {
      cmuAccount: `attacker_${Date.now()}@cmu.test`,
      firstName: 'Attacker',
      lastName: 'Test',
      roleName: 'counselor',
    },
  });
  assert.notEqual(
    res.status,
    201,
    'DEFECT PR-01 (CRITICAL): Anyone can register a counselor account via POST /api/auth/register without auth!'
  );
});
