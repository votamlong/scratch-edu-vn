import assert from 'node:assert/strict';
import { computeScratchStudentAnalytics, buildFallbackScratchTeamAnalysis } from '../../shared/studentAnalytics.js';
import { normalizeAndVerifyScratchExercise, callGeminiStructured } from '../../shared/scratchGeminiAi.js';
import worker from '../../worker/index.js';

function testAnalytics() {
  const users = [
    { id: 1, username: 'giaovien', role: 'teacher', full_name: 'Cô Lan' },
    { id: 2, username: 'duc_lop9', role: 'student', full_name: 'Nguyễn Hoàng Đức', grade: 9, class_name: '9A1', xp: 680, badges: ['tin_hoc_tre'] },
    { id: 3, username: 'ngoc_tienbo', role: 'student', full_name: 'Trần Bảo Ngọc', grade: 8, class_name: '8A2', xp: 240, badges: [] },
    { id: 4, username: 'an_lop6', role: 'student', full_name: 'Lê Bảo An', grade: 6, class_name: '6A1', xp: 40, badges: [] }
  ];
  const exercises = [
    { id: 1, topic: 'Vẽ hình', level: 'co-ban' },
    { id: 4, topic: 'Giải toán', level: 'kha' },
    { id: 7, topic: 'Ôn thi Tin học trẻ', level: 'nang-cao' }
  ];
  const submissions = [
    { id: 1, user_id: 2, exercise_id: 1, score: 10, passed: 1, block_count: 9, created_at: '2026-10-10T08:00:00Z' },
    { id: 2, user_id: 2, exercise_id: 4, score: 9.5, passed: 1, block_count: 14, created_at: '2026-10-11T08:00:00Z' },
    { id: 3, user_id: 2, exercise_id: 7, score: 10, passed: 1, block_count: 15, created_at: '2026-10-12T08:00:00Z' },
    { id: 4, user_id: 3, exercise_id: 1, score: 5.5, passed: 0, block_count: 6, created_at: '2026-10-10T08:00:00Z' },
    { id: 5, user_id: 3, exercise_id: 4, score: 8.5, passed: 1, block_count: 12, created_at: '2026-10-12T08:00:00Z' },
    { id: 6, user_id: 4, exercise_id: 1, score: 6.0, passed: 0, block_count: 5, created_at: '2026-10-12T08:00:00Z' }
  ];
  const lessonProgress = [
    { user_id: 2, lesson_id: 1, completed: 1 },
    { user_id: 2, lesson_id: 2, completed: 1 },
    { user_id: 3, lesson_id: 1, completed: 1 }
  ];

  const analytics = computeScratchStudentAnalytics({ users, submissions, lessonProgress, exercises });
  assert.equal(analytics.students.length, 3);
  assert.equal(analytics.students[0].username, 'duc_lop9');
  assert.equal(analytics.students[0].tier, 'DoiTuyen');
  assert.ok(analytics.students[0].selectionScore >= 70);

  const imp = analytics.students.find((s) => s.username === 'ngoc_tienbo');
  assert.equal(imp.trendDelta, 3);
  assert.equal(imp.trendLabel, 'Tiến bộ mạnh');

  const fb = buildFallbackScratchTeamAnalysis(analytics);
  assert.equal(fb.officialTeam[0].username, 'duc_lop9');
  assert.ok(fb.mostImproved.some((m) => m.username === 'ngoc_tienbo'));
  console.log(`ScratchEdu Analytics test PASSED! Top candidate: ${analytics.students[0].full_name} score=${analytics.students[0].selectionScore}`);
}

async function testDslCompilationAndGrader10() {
  // 1. Drawing nested flower
  const drawRaw = {
    title: 'Hoa văn 6 hình vuông đổi màu',
    topic: 'Hoa văn',
    description: 'Vẽ 6 hình vuông xoay 60 độ và đổi màu bút mỗi lần lặp.',
    xpReward: 120,
    requirements: ['Dùng 2 vòng lặp lồng nhau', 'Đổi màu bút mỗi cánh'],
    hints: ['Lặp ngoài 6 lần, lặp trong 4 lần'],
    sayIntroText: 'Bắt đầu vẽ hoa văn!',
    startX: 0,
    startY: 0,
    penColor: '#4C97FF',
    penSize: 3,
    outerRepeat: 6,
    innerRepeat: 4,
    steps: 60,
    innerTurnDeg: 90,
    outerTurnDeg: 60,
    penColorChangePerOuter: 20
  };
  const dRes = await normalizeAndVerifyScratchExercise(drawRaw, { mode: 'drawing', grade: 7, level: 'kha' });
  assert.equal(dRes.verification.solutionScore, 10, `Drawing AI solution must score 10/10, got ${dRes.verification.solutionScore}`);
  assert.ok(dRes.verification.starterScore < 10);

  // 2. IO Sum 1..N
  const ioSumRaw = {
    title: 'Tính tổng S = 1 + 2 + ... + N',
    topic: 'Giải toán',
    description: 'Nhập N từ bàn phím và dùng vòng lặp tính tổng S.',
    xpReward: 130,
    requirements: ['Hỏi N và lưu vào biến', 'Lặp N lần cộng dồn'],
    hints: ['Dùng biến đếm i tăng dần mỗi lần lặp'],
    operation: 'sum_1_to_n',
    question1: 'Nhập số tự nhiên N:',
    var1Name: 'N',
    question2: '',
    var2Name: '',
    resultVarName: 'Tong',
    passThreshold: 0,
    sayPrefix: 'Tổng 1..N là: ',
    testCaseInputs: [
      { label: 'N=5 => 15', input1: '5', input2: '' },
      { label: 'N=10 => 55', input1: '10', input2: '' },
      { label: 'N=1 => 1', input1: '1', input2: '' }
    ]
  };
  const sRes = await normalizeAndVerifyScratchExercise(ioSumRaw, { mode: 'io', grade: 8, level: 'nang-cao' });
  assert.equal(sRes.verification.solutionScore, 10, `IO Sum 1..N solution must score 10/10, got ${sRes.verification.solutionScore}`);
  assert.equal(sRes.exercise.graderConfig.testCases[1].expectedVar.value, 55);

  // 3. IO Even/Odd
  const evenRaw = {
    ...ioSumRaw,
    title: 'Kiểm tra số chẵn lẻ',
    operation: 'even_odd',
    testCaseInputs: [
      { label: '8 là chẵn', input1: '8', input2: '' },
      { label: '7 là lẻ', input1: '7', input2: '' }
    ]
  };
  const eRes = await normalizeAndVerifyScratchExercise(evenRaw, { mode: 'io', grade: 7, level: 'co-ban' });
  assert.equal(eRes.verification.solutionScore, 10);
  console.log('Scratch Drawing + IO DSL Compilation & 10/10 Grader Verification PASSED!');
}

async function testWorkerWithMockedGemini() {
  const ghFiles = new Map();
  let sha = 1;
  const origFetch = globalThis.fetch;

  globalThis.fetch = async (url, opts = {}) => {
    const u = String(url);
    if (u.startsWith('https://api.github.com/repos/votamlong/scratch-edu-db/contents/')) {
      const m = (opts.method || 'GET').toUpperCase();
      const k = u.split('?')[0];
      if (m === 'GET') {
        const entry = ghFiles.get(k);
        if (!entry) return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 });
        return new Response(JSON.stringify(entry), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      if (m === 'PUT') {
        const b = JSON.parse(opts.body);
        const s = `sha-${sha++}`;
        ghFiles.set(k, { content: b.content, sha: s });
        return new Response(JSON.stringify({ content: { sha: s } }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
    }
    if (u === 'https://generativelanguage.googleapis.com/v1beta/interactions') {
      const body = JSON.parse(opts.body || '{}');
      const isAnalyze = String(body.input || '').includes('DANH SÁCH HỌC SINH');
      const jsonOut = isAnalyze
        ? {
            summaryOverview: 'Đội tuyển Scratch có Hoàng Đức dẫn đầu.',
            officialTeam: [{ username: 'duc_lop9', full_name: 'Nguyễn Hoàng Đức', reason: 'Đạt tuyệt đối 10/10 các bài nâng cao', strengths: 'Vẽ hình, Tin học trẻ', focusAreas: 'Thuật toán số học nâng cao' }],
            reserveTeam: [{ username: 'ha_lop8', full_name: 'Phạm Thu Hà', reason: 'Làm tốt game và hình', potential: 'Tư duy nhanh' }],
            mostImproved: [],
            needSupport: [],
            recommendedExercisesToAssign: [{ topic: 'Giải toán', level: 'nang-cao', mode: 'io', title: 'Tổng 1..N', why: 'Rèn vòng lặp' }]
          }
        : {
            title: 'Vẽ tam giác đều AI',
            topic: 'Vẽ hình',
            description: 'Vẽ tam giác đều cạnh 100 bước.',
            xpReward: 95,
            requirements: ['Lặp 3 lần', 'Xoay 120 độ'],
            hints: ['Góc ngoài tam giác đều là 120 độ'],
            sayIntroText: '',
            startX: -40,
            startY: -30,
            penColor: '#0FBD8C',
            penSize: 3,
            outerRepeat: 3,
            innerRepeat: 0,
            steps: 100,
            innerTurnDeg: 120,
            outerTurnDeg: 0,
            penColorChangePerOuter: 0
          };
      return new Response(JSON.stringify({ output_text: JSON.stringify(jsonOut) }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    return origFetch(url, opts);
  };

  try {
    const env = { GITHUB_TOKEN: 'ghp_test', GITHUB_DB_REPO: 'votamlong/scratch-edu-db', GEMINI_API_KEY: 'AIza-server-key' };
    const h = await (await worker.fetch(new Request('https://scratch-edu-vn.votamlong.workers.dev/api/health'), env)).json();
    assert.equal(h.hasServerGeminiKey, true);

    const tea = await (
      await worker.fetch(
        new Request('https://scratch-edu-vn.votamlong.workers.dev/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: 'giaovien', password: '123456' })
        }),
        env
      )
    ).json();

    const anRes = await (
      await worker.fetch(
        new Request('https://scratch-edu-vn.votamlong.workers.dev/api/teacher/analytics', {
          headers: { Authorization: `Bearer ${tea.token}` }
        }),
        env
      )
    ).json();
    assert.ok(anRes.analytics.students.length >= 4);

    const genRes = await (
      await worker.fetch(
        new Request('https://scratch-edu-vn.votamlong.workers.dev/api/teacher/ai/generate-problem', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tea.token}` },
          body: JSON.stringify({ mode: 'drawing', grade: 7, level: 'co-ban' })
        }),
        env
      )
    ).json();
    assert.equal(genRes.verification.solutionScore, 10);

    // Publish generated exercise to GitHub DB & fetch by slug
    const pub = await (
      await worker.fetch(
        new Request('https://scratch-edu-vn.votamlong.workers.dev/api/exercises', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tea.token}` },
          body: JSON.stringify(genRes.exercise)
        }),
        env
      )
    ).json();
    assert.ok(pub.slug);

    const fetched = await (
      await worker.fetch(new Request(`https://scratch-edu-vn.votamlong.workers.dev/api/exercises/${pub.slug}`), env)
    ).json();
    assert.equal(fetched.exercise.graderConfig.type, 'drawing');
    assert.ok(fetched.exercise.solutionBlocks.blocks.blocks.length >= 1);

    const aiSel = await (
      await worker.fetch(
        new Request('https://scratch-edu-vn.votamlong.workers.dev/api/teacher/ai/analyze-students', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tea.token}` },
          body: JSON.stringify({ targetExam: 'Tin học trẻ' })
        }),
        env
      )
    ).json();
    assert.equal(aiSel.analysis.source, 'gemini-ai');
    assert.equal(aiSel.analysis.officialTeam[0].username, 'duc_lop9');

    console.log('ScratchEdu Worker GitHub DB + Gemini AI endpoints test PASSED!');
  } finally {
    globalThis.fetch = origFetch;
  }
}

async function testGeminiCorsHeadersAndLocationErrors() {
  let seenHeaders = null;
  const mockOkFetch = async (_url, opts = {}) => {
    seenHeaders = opts.headers || {};
    return new Response(JSON.stringify({ output_text: '{"ok":true}' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  };
  const okRes = await callGeminiStructured({
    apiKey: 'AIzaTestKey',
    model: 'gemini-4-hydrogen',
    input: 'hi',
    schema: { type: 'object', properties: { ok: { type: 'boolean' } } },
    fetchImpl: mockOkFetch
  });
  assert.equal(okRes.data.ok, true);
  assert.equal('Api-Revision' in seenHeaders, false, 'Must NOT send Api-Revision so browser CORS preflight succeeds');

  const mockLocationErrFetch = async () =>
    new Response(JSON.stringify([{ error: { message: 'User location is not supported for the API use.' } }]), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  await assert.rejects(
    () =>
      callGeminiStructured({
        apiKey: 'AIzaTestKey',
        model: 'gemini-4-hydrogen',
        input: 'hi',
        schema: { type: 'object' },
        fetchImpl: mockLocationErrFetch
      }),
    /trình duyệt tại Việt Nam|Hồng Kông|User location is not supported/
  );
  console.log('ScratchEdu Gemini CORS Header & Location Error handling test PASSED!');
}

testAnalytics();
await testDslCompilationAndGrader10();
await testGeminiCorsHeadersAndLocationErrors();
await testWorkerWithMockedGemini();
