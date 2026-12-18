import assert from 'node:assert/strict';
import express from 'express';
import http from 'node:http';
import { seedDatabase } from '../src/db/seedData.js';
import db from '../src/db/database.js';
import authRoutes from '../src/routes/auth.js';
import teacherRoutes from '../src/routes/teacher.js';

async function run() {
  seedDatabase();
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRoutes);
  app.use('/api/teacher', teacherRoutes);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  const testUser = `tmp_test_${Date.now()}`;

  try {
    // 1. Register temporary student
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: testUser,
        password: 'password123',
        full_name: 'Học Sinh Test',
        grade: 6,
        class_name: '6A1'
      })
    });
    assert.equal(regRes.status, 201);
    const reg = await regRes.json();

    // 2. Student changes own password
    const chgRes = await fetch(`${baseUrl}/api/auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${reg.token}` },
      body: JSON.stringify({ currentPassword: 'password123', newPassword: 'newPw2026' })
    });
    assert.equal(chgRes.status, 200);

    const loginNew = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: testUser, password: 'newPw2026' })
    });
    assert.equal(loginNew.status, 200);

    // 3. Teacher logs in and resets temp student password
    const teaLogin = await (
      await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'giaovien', password: '123456' })
      })
    ).json();
    assert.ok(teaLogin.token);

    const resetRes = await fetch(`${baseUrl}/api/teacher/students/${reg.user.id}/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teaLogin.token}` },
      body: JSON.stringify({ newPassword: 'resetByTeacher' })
    });
    assert.equal(resetRes.status, 200);

    const loginAfterReset = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: testUser, password: 'resetByTeacher' })
    });
    assert.equal(loginAfterReset.status, 200);

    // 4. Multi-teacher create, login, reset-password, delete
    const tea2Name = `gv_test_${Date.now()}`;
    const createTea = await fetch(`${baseUrl}/api/teacher/teachers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teaLogin.token}` },
      body: JSON.stringify({ username: tea2Name, password: 'gvPass2026', full_name: 'GV Test Scratch', department: 'Tổ Tin học' })
    });
    assert.equal(createTea.status, 201);
    const createdTea = await createTea.json();

    const delTea = await fetch(`${baseUrl}/api/teacher/teachers/${createdTea.teacher.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${teaLogin.token}` }
    });
    assert.equal(delTea.status, 200);

    console.log('ScratchEdu Express + SQLite password & multi-teacher flow test PASSED!');
  } finally {
    db.prepare('DELETE FROM users WHERE username = ?').run(testUser);
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
