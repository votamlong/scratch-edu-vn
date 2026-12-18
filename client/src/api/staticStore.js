import {
  STATIC_BADGE_CATALOG,
  STATIC_DRIVE_FOLDERS,
  STATIC_EXERCISES,
  STATIC_LESSONS,
  STATIC_MATERIALS
} from './staticSeed.js';
import { computeScratchStudentAnalytics } from '@shared/studentAnalytics.js';

const STORE_KEY = 'scratchedu_static_db_v1';

function createInitialStore() {
  return {
    users: [
      {
        id: 1,
        username: 'giaovien',
        password: '123456',
        full_name: 'Cô Nguyễn Thị Lan',
        role: 'teacher',
        grade: 9,
        class_name: 'Tổ Tin học THCS',
        xp: 9999,
        badges: ['teacher_pro'],
        created_at: '2026-09-01T08:00:00Z'
      },
      {
        id: 2,
        username: 'hocsinh',
        password: '123456',
        full_name: 'Trần Minh Khang',
        role: 'student',
        grade: 7,
        class_name: '7A1',
        xp: 240,
        badges: ['first_steps', 'pen_artist'],
        created_at: '2026-09-05T08:00:00Z'
      },
      {
        id: 3,
        username: 'an_lop6',
        password: '123456',
        full_name: 'Lê Bảo An',
        role: 'student',
        grade: 6,
        class_name: '6A2',
        xp: 130,
        badges: ['first_steps'],
        created_at: '2026-09-05T08:00:00Z'
      },
      {
        id: 4,
        username: 'ha_lop8',
        password: '123456',
        full_name: 'Phạm Thu Hà',
        role: 'student',
        grade: 8,
        class_name: '8A1',
        xp: 420,
        badges: ['first_steps', 'pen_artist', 'game_maker'],
        created_at: '2026-09-05T08:00:00Z'
      },
      {
        id: 5,
        username: 'duc_lop9',
        password: '123456',
        full_name: 'Nguyễn Hoàng Đức',
        role: 'student',
        grade: 9,
        class_name: '9A1',
        xp: 680,
        badges: ['first_steps', 'pen_artist', 'pattern_master', 'math_warrior', 'tin_hoc_tre'],
        created_at: '2026-09-05T08:00:00Z'
      }
    ],
    lessonProgress: [
      { user_id: 2, lesson_id: 1, completed: 1, quiz_score: 3, quiz_total: 3, updated_at: '2026-09-10T08:00:00Z' },
      { user_id: 2, lesson_id: 2, completed: 1, quiz_score: 2, quiz_total: 2, updated_at: '2026-09-11T08:00:00Z' }
    ],
    customExercises: [],
    deletedExerciseIds: [],
    customMaterials: [],
    submissions: [
      { id: 1, user_id: 2, exercise_id: 1, score: 10, max_score: 10, passed: 1, block_count: 9, report: {}, created_at: '2026-09-10T09:00:00Z' },
      { id: 2, user_id: 2, exercise_id: 2, score: 9.0, max_score: 10, passed: 1, block_count: 10, report: {}, created_at: '2026-09-11T09:00:00Z' },
      { id: 3, user_id: 3, exercise_id: 1, score: 8.5, max_score: 10, passed: 1, block_count: 11, report: {}, created_at: '2026-09-12T09:00:00Z' },
      { id: 4, user_id: 4, exercise_id: 4, score: 10, max_score: 10, passed: 1, block_count: 16, report: {}, created_at: '2026-09-13T09:00:00Z' },
      { id: 5, user_id: 4, exercise_id: 5, score: 9.5, max_score: 10, passed: 1, block_count: 14, report: {}, created_at: '2026-09-14T09:00:00Z' },
      { id: 6, user_id: 5, exercise_id: 7, score: 10, max_score: 10, passed: 1, block_count: 15, report: {}, created_at: '2026-09-15T09:00:00Z' },
      { id: 7, user_id: 5, exercise_id: 8, score: 10, max_score: 10, passed: 1, block_count: 13, report: {}, created_at: '2026-09-16T09:00:00Z' }
    ]
  };
}

function loadStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore corrupted storage
  }
  const init = createInitialStore();
  saveStore(init);
  return init;
}

function saveStore(store) {
  localStorage.setItem(STORE_KEY, JSON.stringify(store));
}

function sanitizeUser(u) {
  if (!u) return null;
  const { password: _p, ...rest } = u;
  return rest;
}

function getCurrentUser(store, token) {
  if (!token || !token.startsWith('static:')) return null;
  const uid = Number(token.slice(7));
  return store.users.find((u) => u.id === uid) || null;
}

function getAllExercises(store) {
  const deleted = new Set(store.deletedExerciseIds || []);
  return [...STATIC_EXERCISES, ...(store.customExercises || [])].filter((e) => !deleted.has(e.id));
}

function awardBadges(currentBadges, exercise, score) {
  const badges = new Set(currentBadges || []);
  if (score >= 5) badges.add('first_steps');
  if (score >= 8) {
    if (exercise.topic === 'Vẽ hình') badges.add('pen_artist');
    if (exercise.topic === 'Hoa văn') badges.add('pattern_master');
    if (exercise.topic === 'Giải toán') badges.add('math_warrior');
    if (exercise.topic === 'Game') badges.add('game_maker');
    if (exercise.topic === 'Ôn thi Tin học trẻ') badges.add('tin_hoc_tre');
  }
  return [...badges];
}

export async function staticApiRequest(path, options = {}, token = '') {
  const url = new URL(path, 'http://localhost');
  const pathname = url.pathname;
  const method = (options.method || 'GET').toUpperCase();
  const store = loadStore();
  const user = getCurrentUser(store, token);

  let body = {};
  if (options.body && !(options.body instanceof FormData)) {
    try {
      body = JSON.parse(options.body);
    } catch {
      body = {};
    }
  }

  // ---- AUTH ----
  if (pathname === '/api/auth/login' && method === 'POST') {
    const cleanUser = String(body.username || '').trim().toLowerCase();
    const row = store.users.find((u) => u.username === cleanUser && u.password === String(body.password || ''));
    if (!row) throw new Error('Sai tên đăng nhập hoặc mật khẩu.');
    return { token: `static:${row.id}`, user: sanitizeUser(row), badgeCatalog: STATIC_BADGE_CATALOG };
  }

  if (pathname === '/api/auth/register' && method === 'POST') {
    const cleanUser = String(body.username || '').trim().toLowerCase();
    const cleanName = String(body.full_name || '').trim();
    const numGrade = Number(body.grade) || 6;
    if (!cleanUser || cleanUser.length < 3 || !/^[a-z0-9_.-]+$/.test(cleanUser)) {
      throw new Error('Tên đăng nhập tối thiểu 3 ký tự (chỉ gồm chữ cái không dấu, số, dấu gạch dưới).');
    }
    if (!body.password || String(body.password).length < 6) {
      throw new Error('Mật khẩu phải có ít nhất 6 ký tự.');
    }
    if (!cleanName || cleanName.length < 2) {
      throw new Error('Vui lòng nhập đầy đủ Họ và tên.');
    }
    if (store.users.some((u) => u.username === cleanUser)) {
      throw new Error('Tên đăng nhập này đã có người sử dụng. Hãy chọn tên khác!');
    }
    const newUser = {
      id: Math.max(0, ...store.users.map((u) => u.id)) + 1,
      username: cleanUser,
      password: String(body.password),
      full_name: cleanName,
      role: 'student',
      grade: numGrade,
      class_name: String(body.class_name || `${numGrade}A1`).trim(),
      xp: 20,
      badges: ['first_steps'],
      created_at: new Date().toISOString()
    };
    store.users.push(newUser);
    saveStore(store);
    return { token: `static:${newUser.id}`, user: sanitizeUser(newUser), badgeCatalog: STATIC_BADGE_CATALOG };
  }

  if (pathname === '/api/auth/me' && method === 'GET') {
    if (!user) throw new Error('Vui lòng đăng nhập để tiếp tục.');
    const exercises = getAllExercises(store);
    const lessonProgress = store.lessonProgress
      .filter((lp) => lp.user_id === user.id)
      .map((lp) => {
        const l = STATIC_LESSONS.find((x) => x.id === lp.lesson_id);
        return { ...lp, slug: l?.slug || '', title: l?.title || '' };
      });
    const submissions = store.submissions
      .filter((s) => s.user_id === user.id)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 30)
      .map((s) => {
        const ex = exercises.find((e) => e.id === s.exercise_id);
        return {
          ...s,
          exercise_slug: ex?.slug || '',
          exercise_title: ex?.title || 'Bài tập',
          grade: ex?.grade || 6,
          topic: ex?.topic || ''
        };
      });

    const bestMap = new Map();
    for (const s of store.submissions.filter((x) => x.user_id === user.id)) {
      const cur = bestMap.get(s.exercise_id) || { exercise_id: s.exercise_id, best_score: 0, passed: 0, attempts: 0 };
      cur.best_score = Math.max(cur.best_score, s.score);
      cur.passed = Math.max(cur.passed, s.passed);
      cur.attempts += 1;
      bestMap.set(s.exercise_id, cur);
    }

    return {
      user: sanitizeUser(user),
      badgeCatalog: STATIC_BADGE_CATALOG,
      lessonProgress,
      submissions,
      bestScores: [...bestMap.values()]
    };
  }

  if (pathname === '/api/auth/change-password' && method === 'POST') {
    if (!user) throw new Error('Vui lòng đăng nhập để tiếp tục.');
    if (!body.currentPassword || !body.newPassword) {
      throw new Error('Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.');
    }
    if (String(body.newPassword).length < 4) {
      throw new Error('Mật khẩu mới phải có ít nhất 4 ký tự.');
    }
    if (user.password !== String(body.currentPassword)) {
      throw new Error('Mật khẩu hiện tại không đúng.');
    }
    user.password = String(body.newPassword);
    saveStore(store);
    return { message: 'Đã đổi mật khẩu thành công!' };
  }

  // ---- LESSONS ----
  if (pathname === '/api/lessons' && method === 'GET') {
    const grade = url.searchParams.get('grade');
    const level = url.searchParams.get('level');
    const moduleKey = url.searchParams.get('module_key');
    const filtered = STATIC_LESSONS.filter((l) => {
      if (grade && grade !== 'all' && l.grade !== Number(grade)) return false;
      if (level && level !== 'all' && l.level !== level) return false;
      if (moduleKey && moduleKey !== 'all' && l.module_key !== moduleKey) return false;
      return true;
    }).map((l) => {
      const prog = user
        ? store.lessonProgress.find((p) => p.user_id === user.id && p.lesson_id === l.id)
        : null;
      return {
        ...l,
        progress: prog || { completed: 0, quiz_score: 0, quiz_total: 0 }
      };
    });
    return { lessons: filtered };
  }

  const lessonCompleteMatch = pathname.match(/^\/api\/lessons\/(\d+)\/complete$/);
  if (lessonCompleteMatch && method === 'POST') {
    if (!user) throw new Error('Vui lòng đăng nhập để lưu tiến độ.');
    const lessonId = Number(lessonCompleteMatch[1]);
    const qScore = Number(body.quiz_score || 0);
    const qTotal = Number(body.quiz_total || 0);
    let prog = store.lessonProgress.find((p) => p.user_id === user.id && p.lesson_id === lessonId);
    let earnedXp = 0;
    if (!prog) {
      earnedXp = 30 + qScore * 10;
      prog = { user_id: user.id, lesson_id: lessonId, completed: 1, quiz_score: qScore, quiz_total: qTotal, updated_at: new Date().toISOString() };
      store.lessonProgress.push(prog);
    } else {
      const best = Math.max(prog.quiz_score, qScore);
      if (best > prog.quiz_score) earnedXp = (best - prog.quiz_score) * 10;
      prog.completed = 1;
      prog.quiz_score = best;
      prog.quiz_total = qTotal;
      prog.updated_at = new Date().toISOString();
    }
    user.xp = (user.xp || 0) + earnedXp;
    const badges = new Set(user.badges || []);
    badges.add('first_steps');
    user.badges = [...badges];
    saveStore(store);
    return { ok: true, earnedXp, xp: user.xp, badges: user.badges };
  }

  if (pathname.startsWith('/api/lessons/') && method === 'GET') {
    const slug = pathname.replace('/api/lessons/', '');
    const lesson = STATIC_LESSONS.find((l) => l.slug === slug);
    if (!lesson) throw new Error('Không tìm thấy bài học này.');
    const prog = user
      ? store.lessonProgress.find((p) => p.user_id === user.id && p.lesson_id === lesson.id)
      : null;
    return { lesson: { ...lesson, progress: prog || { completed: 0, quiz_score: 0, quiz_total: 0 } } };
  }

  // ---- EXERCISES ----
  if (pathname === '/api/exercises' && method === 'GET') {
    const grade = url.searchParams.get('grade');
    const level = url.searchParams.get('level');
    const topic = url.searchParams.get('topic');
    const moduleKey = url.searchParams.get('module_key');
    const allEx = getAllExercises(store);
    const filtered = allEx
      .filter((e) => {
        if (grade && grade !== 'all' && e.grade !== Number(grade)) return false;
        if (level && level !== 'all' && e.level !== level) return false;
        if (topic && topic !== 'all' && e.topic !== topic) return false;
        if (moduleKey && moduleKey !== 'all' && e.module_key !== moduleKey) return false;
        return true;
      })
      .map((e) => {
        const subs = user ? store.submissions.filter((s) => s.user_id === user.id && s.exercise_id === e.id) : [];
        const userStats = subs.length
          ? {
              best_score: Math.max(...subs.map((s) => s.score)),
              passed: Math.max(...subs.map((s) => s.passed)),
              attempts: subs.length
            }
          : { best_score: null, passed: 0, attempts: 0 };
        return { ...e, userStats };
      });
    return { exercises: filtered };
  }

  if (pathname === '/api/exercises' && method === 'POST') {
    if (!user || user.role !== 'teacher') throw new Error('Chức năng này chỉ dành cho Giáo viên.');
    const title = String(body.title || '').trim();
    if (title.length < 3) throw new Error('Tên bài tập phải có ít nhất 3 ký tự.');
    const newId = Math.max(100, ...getAllExercises(store).map((e) => e.id)) + 1;
    const slug =
      title
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') +
      '-' +
      Date.now().toString(36).slice(-4);
    const starter = { blocks: { languageVersion: 0, blocks: [{ type: 'event_whenflagclicked', x: 40, y: 40 }] } };
    const finalSlug = body.slug || slug;
    const finalStarter = body.starterBlocks || starter;
    const finalSolution = body.solutionBlocks || finalStarter;
    const newEx = {
      id: newId,
      slug: finalSlug,
      title,
      module_key: body.module_key || 'du-an-thuc-hanh',
      module_name: body.module_name || 'Dự án thực hành & Dự án mẫu',
      topic: body.topic || 'Vẽ hình',
      grade: Number(body.grade) || 6,
      level: body.level || 'co-ban',
      description: String(body.description || '').trim(),
      requirements: Array.isArray(body.requirements) ? body.requirements : [],
      hints: Array.isArray(body.hints) ? body.hints : [],
      starterBlocks: finalStarter,
      solutionBlocks: finalSolution,
      graderConfig: body.graderConfig || {
        type: 'drawing',
        requiredBlocks: ['event_whenflagclicked'],
        maxBlocks: Number(body.maxBlocks) || 30,
        tests: [{ id: 'has_drawn', label: 'Có thực hiện lệnh vẽ trên sân khấu', check: 'segmentCountRange', min: 1, max: 1000 }]
      },
      stageConfig: body.stageConfig || { costume: 'cat', x: 0, y: 0, direction: 90, showGrid: true, gameMode: 'none' },
      xp_reward: Number(body.xp_reward) || 100,
      order_index: Number(body.order_index) || 99,
      createdByAi: Boolean(body.createdByAi)
    };
    store.customExercises.push(newEx);
    saveStore(store);
    return { id: newId, slug: finalSlug };
  }

  const exSubmitMatch = pathname.match(/^\/api\/exercises\/(\d+)\/submit$/);
  if (exSubmitMatch && method === 'POST') {
    if (!user) throw new Error('Vui lòng đăng nhập để lưu điểm.');
    const exId = Number(exSubmitMatch[1]);
    const ex = getAllExercises(store).find((e) => e.id === exId);
    if (!ex) throw new Error('Bài tập không tồn tại.');
    const score = Math.max(0, Math.min(10, Number(body.score) || 0));
    const passed = body.passed || score >= 7 ? 1 : 0;
    const prevSubs = store.submissions.filter((s) => s.user_id === user.id && s.exercise_id === exId);
    const prevBest = prevSubs.length ? Math.max(...prevSubs.map((s) => s.score)) : 0;
    const subId = Math.max(0, ...store.submissions.map((s) => s.id)) + 1;
    store.submissions.push({
      id: subId,
      user_id: user.id,
      exercise_id: exId,
      score,
      max_score: 10,
      passed,
      block_count: Number(body.block_count) || 0,
      report: body.report || {},
      created_at: new Date().toISOString()
    });
    let earnedXp = 0;
    if (score > prevBest) {
      earnedXp = Math.round(((score - prevBest) / 10) * (ex.xp_reward || 100));
      user.xp = (user.xp || 0) + earnedXp;
    }
    user.badges = awardBadges(user.badges, ex, score);
    saveStore(store);
    return { submissionId: subId, score, passed: Boolean(passed), earnedXp, xp: user.xp, badges: user.badges };
  }

  const exDeleteMatch = pathname.match(/^\/api\/exercises\/(\d+)$/);
  if (exDeleteMatch && method === 'DELETE') {
    if (!user || user.role !== 'teacher') throw new Error('Chỉ dành cho Giáo viên.');
    const exId = Number(exDeleteMatch[1]);
    store.deletedExerciseIds.push(exId);
    saveStore(store);
    return { ok: true };
  }

  if (pathname.startsWith('/api/exercises/') && method === 'GET') {
    const slug = pathname.replace('/api/exercises/', '');
    const ex = getAllExercises(store).find((e) => e.slug === slug);
    if (!ex) throw new Error('Không tìm thấy bài tập này.');
    const recentSubmissions = user
      ? store.submissions
          .filter((s) => s.user_id === user.id && s.exercise_id === ex.id)
          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
          .slice(0, 5)
      : [];
    return { exercise: ex, recentSubmissions };
  }

  // ---- MATERIALS ----
  if (pathname === '/api/materials' && method === 'GET') {
    const folderKey = url.searchParams.get('folder_key');
    const allMats = [...STATIC_MATERIALS, ...(store.customMaterials || [])].filter(
      (m) => !folderKey || folderKey === 'all' || m.folder_key === folderKey
    );
    return { folders: STATIC_DRIVE_FOLDERS, materials: allMats };
  }

  if (pathname === '/api/materials/upload' && method === 'POST') {
    if (!user || user.role !== 'teacher') throw new Error('Chỉ dành cho Giáo viên.');
    const fd = options.body instanceof FormData ? options.body : null;
    const title = String(fd?.get('title') || body.title || 'Tài liệu Scratch mới').trim();
    const folder_key = String(fd?.get('folder_key') || body.folder_key || '08-TAI-LIEU-PDF-12-CHUONG');
    const external_url = String(fd?.get('external_url') || body.external_url || '').trim();
    const summary = String(fd?.get('summary') || body.summary || '').trim();
    const grade = Number(fd?.get('grade') || body.grade || 6);
    const id = Math.max(200, ...(store.customMaterials || []).map((m) => m.id)) + 1;
    store.customMaterials.push({
      id,
      title,
      folder_key,
      chapter_number: null,
      grade,
      file_type: 'guide',
      file_path: '',
      external_url,
      summary: summary || 'Liên kết tài liệu do Giáo viên bổ sung.'
    });
    saveStore(store);
    return { ok: true, id };
  }

  // ---- TEACHER ----
  if (pathname === '/api/teacher/overview' && method === 'GET') {
    if (!user || user.role !== 'teacher') throw new Error('Chỉ dành cho Giáo viên.');
    const grade = url.searchParams.get('grade');
    const allEx = getAllExercises(store);
    const students = store.users
      .filter((u) => u.role === 'student' && (!grade || grade === 'all' || u.grade === Number(grade)))
      .map((st) => {
        const stSubs = store.submissions.filter((s) => s.user_id === st.id);
        const passedSet = new Set(stSubs.filter((s) => s.passed).map((s) => s.exercise_id));
        const bestByEx = new Map();
        for (const s of stSubs) {
          bestByEx.set(s.exercise_id, Math.max(bestByEx.get(s.exercise_id) || 0, s.score));
        }
        const bestVals = [...bestByEx.values()];
        const avgBest = bestVals.length
          ? Math.round((bestVals.reduce((a, b) => a + b, 0) / bestVals.length) * 100) / 100
          : null;
        return {
          ...sanitizeUser(st),
          completed_lessons: store.lessonProgress.filter((p) => p.user_id === st.id && p.completed).length,
          passed_exercises: passedSet.size,
          total_submissions: stSubs.length,
          avg_best_score: avgBest
        };
      })
      .sort((a, b) => a.grade - b.grade || b.xp - a.xp);

    const allStudents = store.users.filter((u) => u.role === 'student');
    const avgScore = store.submissions.length
      ? Math.round((store.submissions.reduce((a, b) => a + b.score, 0) / store.submissions.length) * 100) / 100
      : 0;

    return {
      stats: {
        totalStudents: allStudents.length,
        totalLessons: STATIC_LESSONS.length,
        totalExercises: allEx.length,
        totalSubmissions: store.submissions.length,
        avgScore
      },
      students
    };
  }

  if (pathname === '/api/teacher/submissions' && method === 'GET') {
    if (!user || user.role !== 'teacher') throw new Error('Chỉ dành cho Giáo viên.');
    const grade = url.searchParams.get('grade');
    const allEx = getAllExercises(store);
    const submissions = store.submissions
      .map((s) => {
        const st = store.users.find((u) => u.id === s.user_id);
        const ex = allEx.find((e) => e.id === s.exercise_id);
        if (!st || st.role !== 'student') return null;
        if (grade && grade !== 'all' && st.grade !== Number(grade)) return null;
        return {
          ...s,
          full_name: st.full_name,
          username: st.username,
          grade: st.grade,
          class_name: st.class_name,
          exercise_title: ex?.title || 'Bài tập',
          exercise_slug: ex?.slug || '',
          topic: ex?.topic || ''
        };
      })
      .filter(Boolean)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return { submissions };
  }

  if (pathname === '/api/teacher/export-csv' && method === 'GET') {
    if (!user || user.role !== 'teacher') throw new Error('Chỉ dành cho Giáo viên.');
    const grade = url.searchParams.get('grade');
    const allEx = getAllExercises(store);
    const students = store.users.filter(
      (u) => u.role === 'student' && (!grade || grade === 'all' || u.grade === Number(grade))
    );
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [['Họ và tên', 'Tài khoản', 'Khối lớp', 'Lớp', 'Điểm XP', 'Bài tập', 'Điểm cao nhất'].map(esc).join(',')];
    for (const st of students) {
      const subs = store.submissions.filter((s) => s.user_id === st.id);
      if (subs.length === 0) {
        lines.push([st.full_name, st.username, `Lớp ${st.grade}`, st.class_name, st.xp, 'Chưa nộp bài', ''].map(esc).join(','));
      } else {
        const byEx = new Map();
        for (const s of subs) {
          byEx.set(s.exercise_id, Math.max(byEx.get(s.exercise_id) || 0, s.score));
        }
        for (const [exId, best] of byEx.entries()) {
          const ex = allEx.find((e) => e.id === exId);
          lines.push([st.full_name, st.username, `Lớp ${st.grade}`, st.class_name, st.xp, ex?.title || '', best].map(esc).join(','));
        }
      }
    }
    return new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  }

  const resetPwMatch = pathname.match(/^\/api\/teacher\/students\/(\d+)\/reset-password$/);
  if (resetPwMatch && method === 'POST') {
    if (!user || user.role !== 'teacher') throw new Error('Chỉ giáo viên mới có quyền đặt lại mật khẩu.');
    const studentId = Number(resetPwMatch[1]);
    if (!body.newPassword || String(body.newPassword).length < 4) {
      throw new Error('Mật khẩu mới phải có ít nhất 4 ký tự.');
    }
    const st = store.users.find((u) => u.id === studentId && u.role === 'student');
    if (!st) throw new Error('Không tìm thấy tài khoản học sinh.');
    st.password = String(body.newPassword);
    saveStore(store);
    return { message: `Đã đặt lại mật khẩu cho học sinh ${st.full_name} (${st.username}).` };
  }

  if (pathname === '/api/teacher/teachers' && method === 'GET') {
    if (!user || user.role !== 'teacher') throw new Error('Chỉ giáo viên mới xem được danh sách giáo viên.');
    const teachers = store.users
      .filter((u) => u.role === 'teacher')
      .map((t) => ({
        id: t.id,
        username: t.username,
        full_name: t.full_name,
        class_name: t.class_name || 'Tổ Tin học THCS',
        role: 'teacher',
        created_at: t.created_at || null
      }));
    return { teachers };
  }

  if (pathname === '/api/teacher/teachers' && method === 'POST') {
    if (!user || user.role !== 'teacher') throw new Error('Chỉ giáo viên mới có quyền thêm tài khoản giáo viên.');
    const cleanUser = String(body.username || '').trim().toLowerCase();
    const cleanName = String(body.full_name || body.fullName || '').trim();
    const cleanDept = String(body.department || body.class_name || 'Tổ Tin học THCS').trim();
    if (!cleanUser || cleanUser.length < 3 || !/^[a-z0-9_.-]+$/.test(cleanUser)) {
      throw new Error('Tên đăng nhập giáo viên tối thiểu 3 ký tự (chữ không dấu, số, _ . -).');
    }
    if (!cleanName || cleanName.length < 2) throw new Error('Vui lòng nhập đầy đủ Họ và tên giáo viên.');
    if (!body.password || String(body.password).length < 4) throw new Error('Mật khẩu khởi tạo phải có ít nhất 4 ký tự.');
    if (store.users.some((u) => u.username === cleanUser)) throw new Error('Tên đăng nhập này đã tồn tại.');

    const newTeacher = {
      id: Math.max(0, ...store.users.map((u) => u.id)) + 1,
      username: cleanUser,
      password: String(body.password),
      full_name: cleanName,
      role: 'teacher',
      grade: 9,
      class_name: cleanDept,
      xp: 0,
      badges: ['teacher_pro'],
      created_at: new Date().toISOString()
    };
    store.users.push(newTeacher);
    saveStore(store);
    return {
      message: `Đã tạo tài khoản giáo viên ${newTeacher.full_name} (@${newTeacher.username}).`,
      teacher: {
        id: newTeacher.id,
        username: newTeacher.username,
        full_name: newTeacher.full_name,
        class_name: newTeacher.class_name,
        role: 'teacher',
        created_at: newTeacher.created_at
      }
    };
  }

  const resetTeaPwMatch = pathname.match(/^\/api\/teacher\/teachers\/(\d+)\/reset-password$/);
  if (resetTeaPwMatch && method === 'POST') {
    if (!user || user.role !== 'teacher') throw new Error('Chỉ giáo viên mới có quyền đặt lại mật khẩu.');
    const teacherId = Number(resetTeaPwMatch[1]);
    if (!body.newPassword || String(body.newPassword).length < 4) {
      throw new Error('Mật khẩu mới phải có ít nhất 4 ký tự.');
    }
    const t = store.users.find((u) => u.id === teacherId && u.role === 'teacher');
    if (!t) throw new Error('Không tìm thấy tài khoản giáo viên.');
    t.password = String(body.newPassword);
    saveStore(store);
    return { message: `Đã đặt lại mật khẩu cho giáo viên ${t.full_name} (${t.username}).` };
  }

  const delTeaMatch = pathname.match(/^\/api\/teacher\/teachers\/(\d+)$/);
  if (delTeaMatch && method === 'DELETE') {
    if (!user || user.role !== 'teacher') throw new Error('Chỉ giáo viên mới có quyền xóa tài khoản giáo viên.');
    const teacherId = Number(delTeaMatch[1]);
    if (teacherId === user.id) throw new Error('Không thể tự xóa tài khoản đang đăng nhập.');
    const t = store.users.find((u) => u.id === teacherId && u.role === 'teacher');
    if (!t) throw new Error('Không tìm thấy tài khoản giáo viên.');
    if (t.username === 'giaovien') throw new Error('Không thể xóa tài khoản giáo viên quản trị gốc (giaovien).');
    store.users = store.users.filter((u) => u.id !== teacherId);
    saveStore(store);
    return { ok: true, message: `Đã xóa tài khoản giáo viên @${t.username}.` };
  }

  if (pathname === '/api/teacher/analytics' && method === 'GET') {
    if (!user || user.role !== 'teacher') throw new Error('Chỉ giáo viên mới xem được phân tích tuyển chọn.');
    const analytics = computeScratchStudentAnalytics({
      users: store.users || [],
      submissions: store.submissions || [],
      lessonProgress: store.lessonProgress || [],
      exercises: getAllExercises(store),
      gradeFilter: url.searchParams.get('grade') || 'all'
    });
    return { analytics };
  }

  throw new Error(`Endpoint không tồn tại trong chế độ tĩnh: ${pathname}`);
}
