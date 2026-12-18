import assert from 'node:assert/strict';
import { handleGithubDbApi } from '../../worker/githubRouter.js';
import worker from '../../worker/index.js';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function createMockGithubFetch() {
  const files = new Map();
  let shaSeq = 1;

  return async (url, opts = {}) => {
    const u = new URL(url);
    const key = u.pathname;
    const method = (opts.method || 'GET').toUpperCase();

    if (method === 'GET') {
      if (!files.has(key)) {
        return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 });
      }
      const rec = files.get(key);
      return new Response(JSON.stringify({ content: rec.content, sha: rec.sha }), { status: 200 });
    }

    if (method === 'PUT') {
      const body = JSON.parse(opts.body);
      const cur = files.get(key);
      if (cur && body.sha && body.sha !== cur.sha) {
        return new Response(JSON.stringify({ message: 'SHA conflict' }), { status: 409 });
      }
      const nextSha = `sha-${shaSeq++}`;
      files.set(key, { content: body.content, sha: nextSha });
      return new Response(JSON.stringify({ content: { sha: nextSha } }), { status: 201 });
    }

    return new Response('Method not allowed', { status: 405 });
  };
}

async function run() {
  const mockFetch = createMockGithubFetch();
  const env = {
    GITHUB_TOKEN: 'ghp_test_token',
    GITHUB_DB_REPO: 'votamlong/scratch-edu-db',
    JWT_SECRET: 'scratch-test-secret'
  };

  // Patch global fetch temporarily so worker.fetch -> handleGithubDbApi uses mockFetch
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    if (String(url).startsWith('https://api.github.com/')) {
      return mockFetch(url, opts);
    }
    return origFetch(url, opts);
  };

  try {
    // 1. Health check reports github-db mode
    const healthRes = await worker.fetch(new Request('https://scratch-edu-vn.votamlong.workers.dev/api/health'), env);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.liveDb, true);
    assert.equal(health.mode, 'github-db');
    assert.equal(health.repo, 'votamlong/scratch-edu-db');

    // 2. Student registers from another device
    const regRes = await worker.fetch(
      new Request('https://scratch-edu-vn.votamlong.workers.dev/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'minhanh_7a2',
          password: 'password123',
          full_name: 'Nguyễn Minh Anh',
          grade: 7,
          class_name: '7A2'
        })
      }),
      env
    );
    assert.equal(regRes.status, 201);
    const reg = await regRes.json();
    assert.ok(reg.token);
    assert.equal(reg.user.full_name, 'Nguyễn Minh Anh');

    // 3. Student submits an exercise with score 9.5
    const exRes = await (await worker.fetch(new Request('https://scratch-edu-vn.votamlong.workers.dev/api/exercises'), env)).json();
    const firstEx = exRes.exercises[0];
    const subRes = await worker.fetch(
      new Request(`https://scratch-edu-vn.votamlong.workers.dev/api/exercises/${firstEx.id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${reg.token}` },
        body: JSON.stringify({ blocks_json: {}, score: 9.5, passed: true, block_count: 10, report: {} })
      }),
      env
    );
    assert.equal(subRes.status, 201);

    // 4. Teacher logs in and sees student + submission + CSV BOM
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
    assert.ok(teaLogin.token);

    const ov = await (
      await worker.fetch(
        new Request('https://scratch-edu-vn.votamlong.workers.dev/api/teacher/overview?grade=all', {
          headers: { Authorization: `Bearer ${teaLogin.token}` }
        }),
        env
      )
    ).json();
    const found = ov.students.find((s) => s.username === 'minhanh_7a2');
    assert.ok(found, 'Giáo viên phải thấy học sinh mới đăng ký trên GitHub Live DB');
    assert.equal(found.avg_best_score, 9.5);

    const csvRes = await worker.fetch(
      new Request('https://scratch-edu-vn.votamlong.workers.dev/api/teacher/export-csv?grade=all', {
        headers: { Authorization: `Bearer ${teaLogin.token}` }
      }),
      env
    );
    const csvBytes = new Uint8Array(await csvRes.arrayBuffer());
    assert.equal(csvBytes[0], 0xef);
    assert.equal(csvBytes[1], 0xbb);
    assert.equal(csvBytes[2], 0xbf);

    // 5. Student & Teacher self-service password change + Teacher reset student password
    const stuChg = await worker.fetch(
      new Request('https://scratch-edu-vn.votamlong.workers.dev/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${reg.token}` },
        body: JSON.stringify({ currentPassword: 'password123', newPassword: 'anhNew2026' })
      }),
      env
    );
    assert.equal(stuChg.status, 200);

    const stuOldLogin = await worker.fetch(
      new Request('https://scratch-edu-vn.votamlong.workers.dev/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'minhanh_7a2', password: 'password123' })
      }),
      env
    );
    assert.equal(stuOldLogin.status, 401);

    const stuNewLogin = await worker.fetch(
      new Request('https://scratch-edu-vn.votamlong.workers.dev/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'minhanh_7a2', password: 'anhNew2026' })
      }),
      env
    );
    assert.equal(stuNewLogin.status, 200);

    const teaChg = await worker.fetch(
      new Request('https://scratch-edu-vn.votamlong.workers.dev/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teaLogin.token}` },
        body: JSON.stringify({ currentPassword: '123456', newPassword: 'gvScratch2026' })
      }),
      env
    );
    assert.equal(teaChg.status, 200);

    const teaReset = await worker.fetch(
      new Request(`https://scratch-edu-vn.votamlong.workers.dev/api/teacher/students/${found.id}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teaLogin.token}` },
        body: JSON.stringify({ newPassword: 'resetScratch99' })
      }),
      env
    );
    assert.equal(teaReset.status, 200);

    const stuResetLogin = await worker.fetch(
      new Request('https://scratch-edu-vn.votamlong.workers.dev/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'minhanh_7a2', password: 'resetScratch99' })
      }),
      env
    );
    assert.equal(stuResetLogin.status, 200);

    // 6. Multi-teacher management on GitHub Live DB
    const createTea = await worker.fetch(
      new Request('https://scratch-edu-vn.votamlong.workers.dev/api/teacher/teachers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teaLogin.token}` },
        body: JSON.stringify({ username: 'gv_tuan', password: 'gvTuan2026', full_name: 'Thầy Nguyễn Anh Tuấn', department: 'Tổ Tin học' })
      }),
      env
    );
    assert.equal(createTea.status, 201);
    const createdTea = await createTea.json();

    const loginTea2 = await (
      await worker.fetch(
        new Request('https://scratch-edu-vn.votamlong.workers.dev/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: 'gv_tuan', password: 'gvTuan2026' })
        }),
        env
      )
    ).json();
    assert.equal(loginTea2.user.role, 'teacher');

    const delTea = await worker.fetch(
      new Request(`https://scratch-edu-vn.votamlong.workers.dev/api/teacher/teachers/${createdTea.teacher.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${teaLogin.token}` }
      }),
      env
    );
    assert.equal(delTea.status, 200);

    // Silence unused imports lint if needed
    assert.equal(typeof handleGithubDbApi, 'function');
    assert.ok(encoder && decoder);

    console.log('ScratchEdu GitHub Repo JSON Live DB test PASSED:', found);
  } finally {
    globalThis.fetch = origFetch;
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
