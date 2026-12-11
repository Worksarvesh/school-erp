// Dev-only latency measurement against a locally running API (APP_ENV=development,
// LOG_REQUEST_TIMING=true, stdout saved to a file). Run from apps/api:
//   node --env-file=../../.env scripts/measure-latency.mjs <api-log-file> [label]
// Signs in as the seeded Sunrise Principal and the two perf users (created once by the Principal,
// found by name on later runs), times each request warm (5 back to back after one warm-up) and
// cold (3 times, each after a 16 s pause), then reads round trips from the API's timing log by
// request id. Prints usernames only: never passwords, tokens or codes.
import { readFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const API = process.env.PERF_API_URL ?? 'http://localhost:3000/v1';
const PASSWORD = process.env.SEED_DEMO_PASSWORD;
const OTP_CODE = process.env.OTP_FIXED_CODE ?? '999999';
const SUNRISE = '0197de00-0000-7000-8000-000000000001';
const PRINCIPAL_EMAIL = 'principal.sunrise@demo.school-erp.test';
const PRINCIPAL_PHONE = '+919000010101';
const ADMIN_NAME = 'Perf Test Admin';
const STUDENT_NAME = 'Perf Test Student';
const [logFile, label = 'run'] = process.argv.slice(2);
if (!PASSWORD || !logFile) {
  console.error('usage: node --env-file=../../.env scripts/measure-latency.mjs <api-log> [label]');
  process.exit(1);
}

let seq = 0;
async function call(method, path, { token, body, tag } = {}) {
  const requestId = `perf-${label}-${tag ?? 'setup'}-${++seq}`;
  const send = () =>
    fetch(`${API}${path}`, {
      method,
      headers: {
        'X-Request-Id': requestId,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  let started = performance.now();
  let res;
  try {
    res = await send();
  } catch (error) {
    // After a long pause fetch may reuse a keep-alive socket the API already closed: retry once.
    if (error?.cause?.code !== 'ECONNRESET') throw error;
    started = performance.now();
    res = await send();
  }
  const ms = performance.now() - started;
  const json = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(`${method} ${path} -> ${res.status} ${json?.error?.code ?? ''}`);
  }
  return { json, ms, requestId };
}

const items = (json) => (Array.isArray(json) ? json : (json?.items ?? []));
// Untimed sign-ins retry once: the remote pooler sometimes stalls for a few seconds.
const login = async (identifier, password) => {
  const send = () => call('POST', '/auth/login', { body: { identifier, password } });
  return (await send().catch(send)).json;
};

/** Signs in a perf user; on first use replaces the temporary password with SEED_DEMO_PASSWORD. */
async function signInIssued(username, temporaryPassword) {
  const first = await login(username, temporaryPassword ?? PASSWORD);
  if (first.mustChangePassword) {
    await call('POST', '/me/password', {
      token: first.accessToken,
      body: { currentPassword: temporaryPassword, newPassword: PASSWORD },
    });
    return login(username, PASSWORD);
  }
  return first;
}

async function findByName(token, schoolIds, path, name) {
  for (const schoolId of schoolIds) {
    const found = items((await call('GET', `/schools/${schoolId}/${path}`, { token })).json).find(
      (row) => row.fullName === name,
    );
    if (found) {
      return { schoolId, row: found };
    }
  }
  return null;
}

async function setup() {
  const principal = await login(PRINCIPAL_EMAIL, PASSWORD);
  const me = (await call('GET', '/me', { token: principal.accessToken })).json;
  const schoolIds = me.schools.map((s) => s.schoolId);

  let admin = await findByName(principal.accessToken, schoolIds, 'staff', ADMIN_NAME);
  let adminTemp;
  if (!admin) {
    const created = (
      await call('POST', `/schools/${SUNRISE}/staff`, {
        token: principal.accessToken,
        body: { fullName: ADMIN_NAME, staffType: 'admin' },
      })
    ).json;
    admin = { schoolId: created.schoolId, row: { username: created.credentials.username } };
    adminTemp = created.credentials.temporaryPassword;
    console.log('created', ADMIN_NAME);
  }
  let student = await findByName(principal.accessToken, [SUNRISE], 'students', STUDENT_NAME);
  let studentTemp;
  if (!student) {
    const created = (
      await call('POST', `/schools/${SUNRISE}/students`, {
        token: principal.accessToken,
        body: { fullName: STUDENT_NAME, admissionNumber: 'PERF-0001' },
      })
    ).json;
    student = { schoolId: SUNRISE, row: { username: created.credentials.username } };
    studentTemp = created.credentials.temporaryPassword;
    console.log('created', STUDENT_NAME);
  }
  console.log(`${ADMIN_NAME}: ${admin.row.username} (workspace ${admin.schoolId})`);
  console.log(`${STUDENT_NAME}: ${student.row.username}`);
  const adminTokens = await signInIssued(admin.row.username, adminTemp);
  const studentTokens = await signInIssued(student.row.username, studentTemp);
  const t = {
    principal: principal.accessToken,
    admin: adminTokens.accessToken,
    adminSchool: admin.schoolId,
    student: studentTokens.accessToken,
    // Access tokens last 15 minutes and a run takes longer: sign in again (untimed) before each
    // request group.
    async refresh() {
      t.principal = (await login(PRINCIPAL_EMAIL, PASSWORD)).accessToken;
      t.admin = (await login(admin.row.username, PASSWORD)).accessToken;
      t.student = (await login(student.row.username, PASSWORD)).accessToken;
    },
  };
  return t;
}

async function measure(name, run, { warm = 5, cold = 3 } = {}) {
  const samples = { warm: [], cold: [], failed: 0 };
  // A failed timed request is counted, not retried, and the run goes on.
  const timed = async (tag, list) => {
    try {
      list?.push(await run(tag));
    } catch (error) {
      samples.failed += 1;
      console.log(`failed ${name} (${tag}): ${error.message}`);
    }
  };
  await timed('warmup');
  for (let i = 0; i < warm; i++) {
    await timed('warm', samples.warm);
  }
  for (let i = 0; i < cold; i++) {
    await sleep(16_000);
    await timed('cold', samples.cold);
  }
  console.log(`measured ${name}`);
  return { name, samples };
}

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor((s.length - 1) / 2)] : NaN;
};

async function main() {
  const t = await setup();
  const get = (path, who) => async (tag) => call('GET', path, { token: t[who], tag });
  const s = `/schools/${SUNRISE}`;
  const results = [];
  const only = process.env.PERF_ONLY; // 'login': just the password sign-in rows
  // OTP: at most one request per 40 s and five per 15 min per phone, so 3 warm + 2 cold here.
  if (only !== 'login')
    results.push(
      await measure(
        'POST /auth/otp/verify',
        async (tag) => {
          await call('POST', '/auth/otp/request', {
            body: { phone: PRINCIPAL_PHONE },
            tag: 'otpreq',
          });
          if (tag === 'cold') {
            await sleep(16_000);
          }
          const r = await call('POST', '/auth/otp/verify', {
            body: { phone: PRINCIPAL_PHONE, code: OTP_CODE },
            tag,
          });
          await sleep(41_000);
          return r;
        },
        { warm: 2, cold: 2 },
      ),
    );
  results.push(
    await measure('POST /auth/login (password)', (tag) =>
      call('POST', '/auth/login', {
        body: { identifier: PRINCIPAL_EMAIL, password: PASSWORD },
        tag,
      }),
    ),
  );
  const requests = [
    ['GET /me', get('/me', 'principal')],
    ['GET profile', get(`${s}/profile`, 'principal')],
    ['GET academic-years', get(`${s}/academic-years`, 'principal')],
    ['GET classes', get(`${s}/classes`, 'principal')],
    ['GET sections', get(`${s}/sections`, 'principal')],
    ['GET subjects', get(`${s}/subjects`, 'principal')],
    ['GET approvals (Principal)', get(`${s}/approvals`, 'principal')],
    ['GET approvals/mine (Admin)', get(`/schools/${t.adminSchool}/approvals/mine`, 'admin')],
    ['GET staff', get(`${s}/staff`, 'principal')],
    ['GET students', get(`${s}/students`, 'principal')],
    ['GET my-syllabi (Student)', get(`${s}/my-syllabi`, 'student')],
  ];
  for (const [name, run] of only === 'login' ? [] : requests) {
    await t.refresh();
    results.push(await measure(name, run));
  }

  await sleep(1_000); // let the API flush its last log lines
  const timing = new Map();
  for (const line of readFileSync(logFile, 'utf8').split('\n')) {
    // Nest wraps log lines in colour codes; the timing entry is one flat JSON object.
    const json = /\{"requestId":"perf-[^}]*\}/.exec(line)?.[0];
    if (json) {
      const entry = JSON.parse(json);
      timing.set(entry.requestId, entry);
    }
  }
  console.log(`\n${label}: median ms (client) / DB round trips / new connections`);
  console.log('| Request | warm ms | warm RT | cold ms | cold RT | cold new conns | failed |');
  console.log('|---|---|---|---|---|---|---|');
  for (const { name, samples } of results) {
    const col = (list, key) => median(list.map((r) => timing.get(r.requestId)?.[key] ?? NaN));
    const ms = (list) => Math.round(median(list.map((r) => r.ms)));
    console.log(
      `| ${name} | ${ms(samples.warm)} | ${col(samples.warm, 'dbQueries')} | ${ms(samples.cold)} | ${col(samples.cold, 'dbQueries')} | ${col(samples.cold, 'connects')} | ${samples.failed} |`,
    );
  }
}

await main();
