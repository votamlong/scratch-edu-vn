import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import worker from '../../worker/index.js';

function createD1Shim() {
  const sqlite = new DatabaseSync(':memory:');
  return {
    prepare(sql) {
      let bound = [];
      return {
        bind(...args) {
          bound = args;
          return this;
        },
        async run() {
          const info = sqlite.prepare(sql).run(...bound);
          return { success: true, meta: { last_row_id: Number(info.lastInsertRowid || 0) } };
        },
        async first() {
          return sqlite.prepare(sql).get(...bound) || null;
        },
        async all() {
          return { results: sqlite.prepare(sql).all(...bound) };
        }
      };
    }
  };
}

async function run() {
  const env = { DB: createD1Shim(), JWT_SECRET: 'scratch-d1-test-secret' };

  // 1. Health check
  const health = await (await worker.fetch(new Request('https://scratch-edu-vn.votamlong.workers.dev/api/health'), env)).json();
  assert.equal(health.liveDb, true);
  assert.equal(health.mode, 'cloudflare-d1');

  // 2. Register new student
  const regRes = await worker.fetch(
    new Request('https://scratch-edu-vn.votamlong.workers.dev/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'khang8a4',
        password: 'password123',
        full_name: 'Võ Duy Khang',
        grade: 8,
        class_name: '8A4'
      })
    }),
    env
  );
  assert.equal(regRes.status, 201);
  const reg = await regRes.json();
  assert.ok(reg.token);

  // 3. Submit exercise
  const exList = await (await worker.fetch(new Request('https://scratch-edu-vn.votamlong.workers.dev/api/exercises'), env)).json();
  const ex1 = exList.exercises[0];
  const subRes = await worker.fetch(
    new Request(`https://scratch-edu-vn.votamlong.workers.dev/api/exercises/${ex1.id}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${reg.token}` },
      body: JSON.stringify({ blocks_json: {}, score: 10, passed: true, block_count: 8, report: {} })
    }),
    env
  );
  assert.equal(subRes.status, 201);

  // 4. Teacher overview + reset student password + change password
  const teaLogin = await (
    await worker.fetch(
      new Request('https://scratch-edu-vn.votamlong.workers.dev/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'giaovien', password: '123456' })
      }),
      env
    )
  ).json();

  const ov = await (
    await worker.fetch(
      new Request('https://scratch-edu-vn.votamlong.workers.dev/api/teacher/overview?grade=all', {
        headers: { Authorization: `Bearer ${teaLogin.token}` }
      }),
      env
    )
  ).json();
  const found = ov.students.find((s) => s.username === 'khang8a4');
  assert.ok(found);
  assert.equal(found.avg_best_score, 10);

  const stuChg = await worker.fetch(
    new Request('https://scratch-edu-vn.votamlong.workers.dev/api/auth/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${reg.token}` },
      body: JSON.stringify({ currentPassword: 'password123', newPassword: 'd1NewPass' })
    }),
    env
  );
  assert.equal(stuChg.status, 200);

  const teaReset = await worker.fetch(
    new Request(`https://scratch-edu-vn.votamlong.workers.dev/api/teacher/students/${found.id}/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teaLogin.token}` },
      body: JSON.stringify({ newPassword: 'd1ResetPass' })
    }),
    env
  );
  assert.equal(teaReset.status, 200);

  const loginReset = await worker.fetch(
    new Request('https://scratch-edu-vn.votamlong.workers.dev/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'khang8a4', password: 'd1ResetPass' })
    }),
    env
  );
  assert.equal(loginReset.status, 200);

  // 5. Multi-teacher management on D1
  const createTea = await worker.fetch(
    new Request('https://scratch-edu-vn.votamlong.workers.dev/api/teacher/teachers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teaLogin.token}` },
      body: JSON.stringify({ username: 'gv_thao', password: 'gvThao2026', full_name: 'Cô Lê Thu Thảo', department: 'Tổ Tin học' })
    }),
    env
  );
  assert.equal(createTea.status, 201);
  const createdTea = await createTea.json();

  const resetTea = await worker.fetch(
    new Request(`https://scratch-edu-vn.votamlong.workers.dev/api/teacher/teachers/${createdTea.teacher.id}/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teaLogin.token}` },
      body: JSON.stringify({ newPassword: 'gvThaoReset' })
    }),
    env
  );
  assert.equal(resetTea.status, 200);

  const delTea = await worker.fetch(
    new Request(`https://scratch-edu-vn.votamlong.workers.dev/api/teacher/teachers/${createdTea.teacher.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${teaLogin.token}` }
    }),
    env
  );
  assert.equal(delTea.status, 200);

  console.log('ScratchEdu Cloudflare Worker + D1 test PASSED:', found);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
