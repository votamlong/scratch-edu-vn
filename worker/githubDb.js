import {
  STATIC_BADGE_CATALOG,
  STATIC_DRIVE_FOLDERS,
  STATIC_EXERCISES,
  STATIC_LESSONS,
  STATIC_MATERIALS
} from '../client/src/api/staticSeed.js';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function utf8ToBase64(str) {
  const bytes = encoder.encode(str);
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

export function base64ToUtf8(b64) {
  const clean = String(b64 || '').replace(/\s+/g, '');
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return decoder.decode(bytes);
}

function ghHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'User-Agent': 'ScratchEdu-VN-Worker',
    'X-GitHub-Api-Version': '2022-11-28'
  };
}

export function sanitizeUser(u) {
  if (!u) return null;
  const { passwordHash: _p, ...rest } = u;
  return {
    ...rest,
    badges: Array.isArray(rest.badges) ? rest.badges : []
  };
}

export function awardBadgesForExercise(currentBadges, exercise, score) {
  const badges = new Set(currentBadges || []);
  if (score >= 5) badges.add('first_steps');
  if (score >= 8 && exercise) {
    if (exercise.topic === 'Vẽ hình') badges.add('pen_artist');
    if (exercise.topic === 'Hoa văn') badges.add('pattern_master');
    if (exercise.topic === 'Giải toán') badges.add('math_warrior');
    if (exercise.topic === 'Game') badges.add('game_maker');
    if (exercise.topic === 'Ôn thi Tin học trẻ') badges.add('tin_hoc_tre');
  }
  return [...badges];
}

async function createInitialDb(hashPasswordFn) {
  const passHash = await hashPasswordFn('123456');
  return {
    version: 1,
    users: [
      {
        id: 1,
        username: 'giaovien',
        passwordHash: passHash,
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
        passwordHash: passHash,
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
        passwordHash: passHash,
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
        passwordHash: passHash,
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
        passwordHash: passHash,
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
    deletedMaterialIds: [],
    submissions: [
      { id: 1, user_id: 2, exercise_id: 1, score: 10, max_score: 10, passed: 1, block_count: 9, report: {}, blocks_json: '{}', created_at: '2026-09-10T09:00:00Z' },
      { id: 2, user_id: 2, exercise_id: 2, score: 9.0, max_score: 10, passed: 1, block_count: 10, report: {}, blocks_json: '{}', created_at: '2026-09-11T09:00:00Z' },
      { id: 3, user_id: 3, exercise_id: 1, score: 8.5, max_score: 10, passed: 1, block_count: 11, report: {}, blocks_json: '{}', created_at: '2026-09-12T09:00:00Z' },
      { id: 4, user_id: 4, exercise_id: 4, score: 10, max_score: 10, passed: 1, block_count: 16, report: {}, blocks_json: '{}', created_at: '2026-09-13T09:00:00Z' },
      { id: 5, user_id: 4, exercise_id: 5, score: 9.5, max_score: 10, passed: 1, block_count: 14, report: {}, blocks_json: '{}', created_at: '2026-09-14T09:00:00Z' },
      { id: 6, user_id: 5, exercise_id: 7, score: 10, max_score: 10, passed: 1, block_count: 15, report: {}, blocks_json: '{}', created_at: '2026-09-15T09:00:00Z' },
      { id: 7, user_id: 5, exercise_id: 8, score: 10, max_score: 10, passed: 1, block_count: 13, report: {}, blocks_json: '{}', created_at: '2026-09-16T09:00:00Z' }
    ]
  };
}

export function createGithubDbClient(env, hashPasswordFn, fetchImpl = fetch) {
  const token = env.GITHUB_TOKEN;
  const repoFull = env.GITHUB_DB_REPO || 'votamlong/scratch-edu-db';
  const filePath = env.GITHUB_DB_PATH || 'data/scratch-edu-db.json';
  const branch = env.GITHUB_DB_BRANCH || 'main';
  const apiUrl = `https://api.github.com/repos/${repoFull}/contents/${filePath}`;

  async function readDb() {
    const res = await fetchImpl(`${apiUrl}?ref=${encodeURIComponent(branch)}&_t=${Date.now()}`, {
      headers: { ...ghHeaders(token), 'Cache-Control': 'no-cache' }
    });
    if (res.status === 404) {
      const init = await createInitialDb(hashPasswordFn);
      const putRes = await writeDb(init, null, 'Initialize ScratchEdu VN GitHub DB');
      return { db: init, sha: putRes.sha };
    }
    if (!res.ok) {
      const errTxt = await res.text();
      throw new Error(`GitHub DB Read Error (${res.status}): ${errTxt}`);
    }
    const payload = await res.json();
    const db = JSON.parse(base64ToUtf8(payload.content));
    return { db, sha: payload.sha };
  }

  async function writeDb(db, sha, message = 'Update ScratchEdu VN DB') {
    const body = {
      message,
      content: utf8ToBase64(JSON.stringify(db, null, 2)),
      branch
    };
    if (sha) body.sha = sha;
    const res = await fetchImpl(apiUrl, {
      method: 'PUT',
      headers: ghHeaders(token),
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      const err = new Error(`GitHub DB Write Error (${res.status})`);
      err.status = res.status;
      throw err;
    }
    const out = await res.json();
    return { sha: out.content?.sha || null };
  }

  async function mutateDb(mutatorFn, message) {
    let lastErr = null;
    for (let attempt = 0; attempt < 4; attempt++) {
      const { db, sha } = await readDb();
      const result = await mutatorFn(db);
      try {
        await writeDb(db, sha, message);
        return { db, result };
      } catch (err) {
        lastErr = err;
        if (err.status === 409 || err.status === 422) {
          continue;
        }
        throw err;
      }
    }
    throw lastErr || new Error('GitHub DB conflict after retries');
  }

  function getMergedExercises(db) {
    const deleted = new Set(db.deletedExerciseIds || []);
    const customMap = new Map((db.customExercises || []).map((e) => [e.id, e]));
    const merged = [];
    for (const ex of STATIC_EXERCISES) {
      if (deleted.has(ex.id)) continue;
      merged.push(customMap.get(ex.id) || ex);
      customMap.delete(ex.id);
    }
    for (const ce of customMap.values()) {
      if (!deleted.has(ce.id)) merged.push(ce);
    }
    return merged.sort((a, b) => (a.order_index || 0) - (b.order_index || 0) || a.id - b.id);
  }

  function buildMePayload(db, userId) {
    const user = (db.users || []).find((u) => u.id === userId);
    if (!user) return null;
    const exercises = getMergedExercises(db);
    const lessonProgress = (db.lessonProgress || [])
      .filter((lp) => lp.user_id === user.id)
      .map((lp) => {
        const l = STATIC_LESSONS.find((x) => x.id === lp.lesson_id);
        return { ...lp, slug: l?.slug || '', title: l?.title || '' };
      });
    const submissions = (db.submissions || [])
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
    for (const s of (db.submissions || []).filter((x) => x.user_id === user.id)) {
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

  return {
    repoFull,
    readDb,
    mutateDb,
    getMergedExercises,
    buildMePayload,
    sanitizeUser,
    awardBadgesForExercise,
    LESSONS: STATIC_LESSONS,
    DRIVE_FOLDERS: STATIC_DRIVE_FOLDERS,
    MATERIALS: STATIC_MATERIALS,
    BADGE_CATALOG: STATIC_BADGE_CATALOG
  };
}
