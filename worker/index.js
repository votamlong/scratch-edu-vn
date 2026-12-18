import {
  STATIC_BADGE_CATALOG,
  STATIC_DRIVE_FOLDERS,
  STATIC_EXERCISES,
  STATIC_LESSONS,
  STATIC_MATERIALS
} from '../client/src/api/staticSeed.js';
import { handleGithubDbApi } from './githubRouter.js';
import { awardBadgesForExercise, sanitizeUser } from './githubDb.js';
import { computeScratchStudentAnalytics } from '../shared/studentAnalytics.js';
import {
  generateScratchExerciseWithGemini,
  analyzeScratchSelectionWithGemini
} from '../shared/scratchGeminiAi.js';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '*';
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Private-Network': 'true'
  };
}

function jsonResponse(data, status = 200, request = null) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    ...(request ? corsHeaders(request) : {})
  };
  return new Response(JSON.stringify(data), { status, headers });
}

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function base64UrlEncode(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str) {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function arrayBufferToBase64(ab) {
  const bytes = new Uint8Array(ab);
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function base64ToUint8(b64) {
  const bin = atob(String(b64 || ''));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function contentTypeFromExt(ext) {
  switch (String(ext || '').toLowerCase()) {
    case 'pdf': return 'application/pdf';
    case 'html':
    case 'htm': return 'text/html; charset=utf-8';
    case 'json': return 'application/json; charset=utf-8';
    case 'png': return 'image/png';
    case 'jpg':
    case 'jpeg': return 'image/jpeg';
    case 'txt': return 'text/plain; charset=utf-8';
    default: return 'application/octet-stream';
  }
}

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMat = await crypto.subtle.importKey('raw', encoder.encode(String(password)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 10000, hash: 'SHA-256' },
    keyMat,
    256
  );
  return `pbkdf2:${bytesToHex(salt)}:${bytesToHex(new Uint8Array(bits))}`;
}

async function verifyPassword(password, stored) {
  if (!stored || !stored.startsWith('pbkdf2:')) return false;
  const [, saltHex, hashHex] = stored.split(':');
  const salt = hexToBytes(saltHex);
  const keyMat = await crypto.subtle.importKey('raw', encoder.encode(String(password)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 10000, hash: 'SHA-256' },
    keyMat,
    256
  );
  return bytesToHex(new Uint8Array(bits)) === hashHex;
}

async function signJwt(payload, secret) {
  const header = base64UrlEncode(encoder.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const body = base64UrlEncode(
    encoder.encode(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + 7 * 86400 }))
  );
  const data = `${header}.${body}`;
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(data));
  return `${data}.${base64UrlEncode(new Uint8Array(sig))}`;
}

async function verifyJwt(token, secret) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) throw new Error('Invalid token');
  const [header, body, sig] = parts;
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  const valid = await crypto.subtle.verify('HMAC', key, base64UrlDecode(sig), encoder.encode(`${header}.${body}`));
  if (!valid) throw new Error('Invalid signature');
  const payload = JSON.parse(decoder.decode(base64UrlDecode(body)));
  if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) throw new Error('Token expired');
  return payload;
}

const DEFAULT_JWT_SECRET = 'scratch-edu-vn-cloudflare-secret-2026';

function getJwtSecret(env) {
  return env.JWT_SECRET || DEFAULT_JWT_SECRET;
}

async function getAuthUser(request, env) {
  const auth = request.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return null;
  try {
    return await verifyJwt(auth.slice(7), getJwtSecret(env));
  } catch {
    return null;
  }
}

// =========================================================================
// CLOUDFLARE D1 SCHEMA & SEED
// =========================================================================
let d1Initialized = false;

async function ensureD1Ready(db) {
  if (d1Initialized) return;
  const statements = [
    `CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student',
      grade INTEGER DEFAULT 6,
      class_name TEXT DEFAULT '',
      xp INTEGER DEFAULT 0,
      badges TEXT DEFAULT '[]',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS lesson_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      lesson_id INTEGER NOT NULL,
      completed INTEGER DEFAULT 0,
      quiz_score INTEGER DEFAULT 0,
      quiz_total INTEGER DEFAULT 0,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, lesson_id)
    )`,
    `CREATE TABLE IF NOT EXISTS submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      exercise_id INTEGER NOT NULL,
      blocks_json TEXT NOT NULL,
      score REAL NOT NULL,
      max_score REAL DEFAULT 10,
      passed INTEGER DEFAULT 0,
      block_count INTEGER DEFAULT 0,
      report_json TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS custom_exercises (
      id INTEGER PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      data_json TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS deleted_exercises (
      id INTEGER PRIMARY KEY
    )`,
    `CREATE TABLE IF NOT EXISTS custom_materials (
      id INTEGER PRIMARY KEY,
      folder_key TEXT NOT NULL,
      data_json TEXT NOT NULL,
      content_base64 TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS deleted_materials (
      id INTEGER PRIMARY KEY
    )`
  ];
  for (const sql of statements) {
    await db.prepare(sql).run();
  }

  const countRow = await db.prepare('SELECT COUNT(*) as cnt FROM users').first();
  if (!countRow || Number(countRow.cnt) === 0) {
    const passHash = await hashPassword('123456');
    const demos = [
      ['giaovien', passHash, 'Cô Nguyễn Thị Lan', 'teacher', 9, 'Tổ Tin học THCS', 9999, JSON.stringify(['teacher_pro'])],
      ['hocsinh', passHash, 'Trần Minh Khang', 'student', 7, '7A1', 240, JSON.stringify(['first_steps', 'pen_artist'])],
      ['an_lop6', passHash, 'Lê Bảo An', 'student', 6, '6A2', 130, JSON.stringify(['first_steps'])],
      ['ha_lop8', passHash, 'Phạm Thu Hà', 'student', 8, '8A1', 420, JSON.stringify(['first_steps', 'pen_artist', 'game_maker'])],
      ['duc_lop9', passHash, 'Nguyễn Hoàng Đức', 'student', 9, '9A1', 680, JSON.stringify(['first_steps', 'pen_artist', 'pattern_master', 'math_warrior', 'tin_hoc_tre'])]
    ];
    for (const d of demos) {
      await db
        .prepare('INSERT OR IGNORE INTO users (username, password_hash, full_name, role, grade, class_name, xp, badges) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(...d)
        .run();
    }
    const hs = await db.prepare("SELECT id FROM users WHERE username = 'hocsinh'").first();
    if (hs) {
      await db.prepare('INSERT OR IGNORE INTO lesson_progress (user_id, lesson_id, completed, quiz_score, quiz_total) VALUES (?, 1, 1, 3, 3)').bind(hs.id).run();
      await db.prepare('INSERT OR IGNORE INTO lesson_progress (user_id, lesson_id, completed, quiz_score, quiz_total) VALUES (?, 2, 1, 2, 2)').bind(hs.id).run();
      await db
        .prepare("INSERT INTO submissions (user_id, exercise_id, blocks_json, score, max_score, passed, block_count, report_json) VALUES (?, 1, '{}', 10, 10, 1, 9, '{}')")
        .bind(hs.id)
        .run();
    }
  }
  d1Initialized = true;
}

function rowToUser(row) {
  if (!row) return null;
  let badges = [];
  try {
    badges = Array.isArray(row.badges) ? row.badges : JSON.parse(row.badges || '[]');
  } catch {}
  return {
    id: row.id,
    username: row.username,
    full_name: row.full_name,
    role: row.role,
    grade: row.grade,
    class_name: row.class_name,
    xp: row.xp,
    badges,
    created_at: row.created_at
  };
}

async function getD1MergedExercises(db) {
  const delRes = await db.prepare('SELECT id FROM deleted_exercises').all();
  const deleted = new Set((delRes.results || []).map((r) => Number(r.id)));
  const custRes = await db.prepare('SELECT data_json FROM custom_exercises').all();
  const customMap = new Map();
  for (const r of custRes.results || []) {
    const parsed = JSON.parse(r.data_json);
    customMap.set(parsed.id, parsed);
  }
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

// =========================================================================
// WORKER FETCH ENTRYPOINT
// =========================================================================
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    if (url.pathname.startsWith('/api/')) {
      const db = env.DB;
      const hasGithubDb = Boolean(env.GITHUB_TOKEN);
      const dbMode = db ? 'cloudflare-d1' : hasGithubDb ? 'github-db' : 'static-fallback';

      if (url.pathname === '/api/health') {
        return jsonResponse(
          {
            ok: true,
            service: 'ScratchEdu VN Cloudflare Worker',
            liveDb: Boolean(db || hasGithubDb),
            mode: dbMode,
            repo: hasGithubDb ? env.GITHUB_DB_REPO || 'votamlong/scratch-edu-db' : null,
            hasServerGeminiKey: Boolean(env.GEMINI_API_KEY),
            timestamp: new Date().toISOString()
          },
          200,
          request
        );
      }

      if (!db && hasGithubDb) {
        try {
          const secret = getJwtSecret(env);
          const authUser = await getAuthUser(request, env);
          return await handleGithubDbApi({
            request,
            env,
            url,
            authUser,
            secret,
            hashPassword,
            verifyPassword,
            signJwt,
            jsonResponse,
            corsHeaders
          });
        } catch (err) {
          return jsonResponse({ error: err.message || 'Lỗi GitHub DB.' }, 500, request);
        }
      }

      if (!db) {
        return jsonResponse(
          {
            error: 'Chưa gắn Database (Cloudflare D1 DB hoặc Secret GITHUB_TOKEN) cho Worker.',
            needsDbBinding: true
          },
          503,
          request
        );
      }

      // ---- CLOUDFLARE D1 ROUTE HANDLERS ----
      try {
        await ensureD1Ready(db);
        const secret = getJwtSecret(env);
        const authUser = await getAuthUser(request, env);
        const pathname = url.pathname;
        const method = request.method;

        // REGISTER
        if (pathname === '/api/auth/register' && method === 'POST') {
          const body = await request.json();
          const cleanUser = String(body.username || '').trim().toLowerCase();
          const cleanName = String(body.full_name || '').trim();
          const numGrade = Number(body.grade) || 6;

          if (!cleanUser || cleanUser.length < 3 || !/^[a-z0-9_.-]+$/.test(cleanUser)) {
            return jsonResponse(
              { error: 'Tên đăng nhập tối thiểu 3 ký tự (chỉ gồm chữ cái không dấu, số, dấu gạch dưới).' },
              400,
              request
            );
          }
          if (!body.password || String(body.password).length < 6) {
            return jsonResponse({ error: 'Mật khẩu phải có ít nhất 6 ký tự.' }, 400, request);
          }
          if (!cleanName || cleanName.length < 2) {
            return jsonResponse({ error: 'Vui lòng nhập đầy đủ Họ và tên.' }, 400, request);
          }
          if (![6, 7, 8, 9].includes(numGrade)) {
            return jsonResponse({ error: 'Khối lớp phải là 6, 7, 8 hoặc 9.' }, 400, request);
          }

          const exists = await db.prepare('SELECT id FROM users WHERE username = ?').bind(cleanUser).first();
          if (exists) {
            return jsonResponse({ error: 'Tên đăng nhập này đã có người sử dụng. Hãy chọn tên khác!' }, 409, request);
          }

          const passHash = await hashPassword(String(body.password));
          const ins = await db
            .prepare(
              "INSERT INTO users (username, password_hash, full_name, role, grade, class_name, xp, badges) VALUES (?, ?, ?, 'student', ?, ?, 20, ?)"
            )
            .bind(cleanUser, passHash, cleanName, numGrade, String(body.class_name || `${numGrade}A1`).trim(), JSON.stringify(['first_steps']))
            .run();

          const userId = ins.meta?.last_row_id || (await db.prepare('SELECT id FROM users WHERE username = ?').bind(cleanUser).first()).id;
          const row = await db.prepare('SELECT * FROM users WHERE id = ?').bind(userId).first();
          const user = rowToUser(row);
          const token = await signJwt({ id: user.id, username: user.username, role: user.role }, secret);
          return jsonResponse({ token, user, badgeCatalog: STATIC_BADGE_CATALOG }, 201, request);
        }

        // LOGIN
        if (pathname === '/api/auth/login' && method === 'POST') {
          const body = await request.json();
          const cleanUser = String(body.username || '').trim().toLowerCase();
          if (!cleanUser || !body.password) {
            return jsonResponse({ error: 'Vui lòng nhập tên đăng nhập và mật khẩu.' }, 400, request);
          }
          const row = await db.prepare('SELECT * FROM users WHERE username = ?').bind(cleanUser).first();
          if (!row || !(await verifyPassword(String(body.password), row.password_hash))) {
            return jsonResponse({ error: 'Sai tên đăng nhập hoặc mật khẩu.' }, 401, request);
          }
          const user = rowToUser(row);
          const token = await signJwt({ id: user.id, username: user.username, role: user.role }, secret);
          return jsonResponse({ token, user, badgeCatalog: STATIC_BADGE_CATALOG }, 200, request);
        }

        // ME
        if (pathname === '/api/auth/me' && method === 'GET') {
          if (!authUser) return jsonResponse({ error: 'Vui lòng đăng nhập để tiếp tục.' }, 401, request);
          const row = await db.prepare('SELECT * FROM users WHERE id = ?').bind(authUser.id).first();
          if (!row) return jsonResponse({ error: 'Tài khoản không tồn tại.' }, 401, request);
          const user = rowToUser(row);

          const lpRes = await db.prepare('SELECT lesson_id, completed, quiz_score, quiz_total, updated_at FROM lesson_progress WHERE user_id = ?').bind(user.id).all();
          const lessonProgress = (lpRes.results || []).map((lp) => {
            const l = STATIC_LESSONS.find((x) => x.id === lp.lesson_id);
            return { ...lp, slug: l?.slug || '', title: l?.title || '' };
          });

          const allEx = await getD1MergedExercises(db);
          const subRes = await db
            .prepare('SELECT id, exercise_id, score, max_score, passed, block_count, created_at FROM submissions WHERE user_id = ? ORDER BY created_at DESC LIMIT 30')
            .bind(user.id)
            .all();
          const submissions = (subRes.results || []).map((s) => {
            const ex = allEx.find((e) => e.id === s.exercise_id);
            return { ...s, exercise_slug: ex?.slug || '', exercise_title: ex?.title || 'Bài tập', grade: ex?.grade || 6, topic: ex?.topic || '' };
          });

          const bestRes = await db
            .prepare('SELECT exercise_id, MAX(score) as best_score, MAX(passed) as passed, COUNT(*) as attempts FROM submissions WHERE user_id = ? GROUP BY exercise_id')
            .bind(user.id)
            .all();

          return jsonResponse(
            {
              user,
              badgeCatalog: STATIC_BADGE_CATALOG,
              lessonProgress,
              submissions,
              bestScores: bestRes.results || []
            },
            200,
            request
          );
        }

        // CHANGE PASSWORD
        if (pathname === '/api/auth/change-password' && method === 'POST') {
          if (!authUser) return jsonResponse({ error: 'Vui lòng đăng nhập để tiếp tục.' }, 401, request);
          const { currentPassword, newPassword } = await request.json();
          if (!currentPassword || !newPassword) {
            return jsonResponse({ error: 'Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.' }, 400, request);
          }
          if (String(newPassword).length < 4) {
            return jsonResponse({ error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' }, 400, request);
          }
          const user = await db.prepare('SELECT id, password_hash FROM users WHERE id = ?').bind(authUser.id).first();
          if (!user) return jsonResponse({ error: 'Không tìm thấy tài khoản.' }, 404, request);
          if (!(await verifyPassword(String(currentPassword), user.password_hash))) {
            return jsonResponse({ error: 'Mật khẩu hiện tại không đúng.' }, 401, request);
          }
          const nextHash = await hashPassword(String(newPassword));
          await db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').bind(nextHash, authUser.id).run();
          return jsonResponse({ message: 'Đã đổi mật khẩu thành công!' }, 200, request);
        }

        // LESSONS
        if (pathname === '/api/lessons' && method === 'GET') {
          const grade = url.searchParams.get('grade');
          const level = url.searchParams.get('level');
          const moduleKey = url.searchParams.get('module_key');
          const progressMap = {};
          if (authUser) {
            const lpRes = await db.prepare('SELECT lesson_id, completed, quiz_score, quiz_total FROM lesson_progress WHERE user_id = ?').bind(authUser.id).all();
            for (const p of lpRes.results || []) progressMap[p.lesson_id] = p;
          }
          const lessons = STATIC_LESSONS.filter((l) => {
            if (grade && grade !== 'all' && l.grade !== Number(grade)) return false;
            if (level && level !== 'all' && l.level !== level) return false;
            if (moduleKey && moduleKey !== 'all' && l.module_key !== moduleKey) return false;
            return true;
          }).map((l) => ({
            ...l,
            progress: progressMap[l.id] || { completed: 0, quiz_score: 0, quiz_total: 0 }
          }));
          return jsonResponse({ lessons }, 200, request);
        }

        const lessonCompleteMatch = pathname.match(/^\/api\/lessons\/(\d+)\/complete$/);
        if (lessonCompleteMatch && method === 'POST') {
          if (!authUser) return jsonResponse({ error: 'Vui lòng đăng nhập để lưu tiến độ.' }, 401, request);
          const lessonId = Number(lessonCompleteMatch[1]);
          const lesson = STATIC_LESSONS.find((l) => l.id === lessonId);
          if (!lesson) return jsonResponse({ error: 'Bài học không tồn tại.' }, 404, request);
          const { quiz_score = 0, quiz_total = 0 } = await request.json();
          const qScore = Number(quiz_score) || 0;
          const qTotal = Number(quiz_total) || 0;

          const existing = await db.prepare('SELECT id, quiz_score FROM lesson_progress WHERE user_id = ? AND lesson_id = ?').bind(authUser.id, lessonId).first();
          let earnedXp = 0;
          if (!existing) {
            earnedXp = 30 + qScore * 10;
            await db.prepare('INSERT INTO lesson_progress (user_id, lesson_id, completed, quiz_score, quiz_total) VALUES (?, ?, 1, ?, ?)').bind(authUser.id, lessonId, qScore, qTotal).run();
          } else {
            const best = Math.max(existing.quiz_score || 0, qScore);
            if (best > (existing.quiz_score || 0)) earnedXp = (best - existing.quiz_score) * 10;
            await db.prepare('UPDATE lesson_progress SET completed = 1, quiz_score = ?, quiz_total = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').bind(best, qTotal, existing.id).run();
          }

          const uRow = await db.prepare('SELECT xp, badges FROM users WHERE id = ?').bind(authUser.id).first();
          const badges = new Set(JSON.parse(uRow.badges || '[]'));
          badges.add('first_steps');
          const nextXp = (uRow.xp || 0) + earnedXp;
          await db.prepare('UPDATE users SET xp = ?, badges = ? WHERE id = ?').bind(nextXp, JSON.stringify([...badges]), authUser.id).run();
          return jsonResponse({ ok: true, earnedXp, xp: nextXp, badges: [...badges] }, 200, request);
        }

        if (pathname.startsWith('/api/lessons/') && method === 'GET') {
          const slug = decodeURIComponent(pathname.replace('/api/lessons/', ''));
          const lesson = STATIC_LESSONS.find((l) => l.slug === slug);
          if (!lesson) return jsonResponse({ error: 'Không tìm thấy bài học này.' }, 404, request);
          let progress = { completed: 0, quiz_score: 0, quiz_total: 0 };
          if (authUser) {
            const p = await db.prepare('SELECT completed, quiz_score, quiz_total FROM lesson_progress WHERE user_id = ? AND lesson_id = ?').bind(authUser.id, lesson.id).first();
            if (p) progress = p;
          }
          return jsonResponse({ lesson: { ...lesson, progress } }, 200, request);
        }

        // EXERCISES
        if (pathname === '/api/exercises' && method === 'GET') {
          const grade = url.searchParams.get('grade');
          const level = url.searchParams.get('level');
          const topic = url.searchParams.get('topic');
          const moduleKey = url.searchParams.get('module_key');
          const allEx = await getD1MergedExercises(db);

          const scoreMap = {};
          if (authUser) {
            const subRes = await db
              .prepare('SELECT exercise_id, MAX(score) as best_score, MAX(passed) as passed, COUNT(*) as attempts FROM submissions WHERE user_id = ? GROUP BY exercise_id')
              .bind(authUser.id)
              .all();
            for (const s of subRes.results || []) scoreMap[s.exercise_id] = s;
          }

          const exercises = allEx
            .filter((e) => {
              if (grade && grade !== 'all' && e.grade !== Number(grade)) return false;
              if (level && level !== 'all' && e.level !== level) return false;
              if (topic && topic !== 'all' && e.topic !== topic) return false;
              if (moduleKey && moduleKey !== 'all' && e.module_key !== moduleKey) return false;
              return true;
            })
            .map((e) => ({
              ...e,
              userStats: scoreMap[e.id] || { best_score: null, passed: 0, attempts: 0 }
            }));
          return jsonResponse({ exercises }, 200, request);
        }

        if (pathname === '/api/exercises' && method === 'POST') {
          if (!authUser || authUser.role !== 'teacher') {
            return jsonResponse({ error: 'Chức năng này chỉ dành cho Giáo viên.' }, 403, request);
          }
          const body = await request.json();
          const title = String(body.title || '').trim();
          if (title.length < 3) return jsonResponse({ error: 'Tên bài tập phải có ít nhất 3 ký tự.' }, 400, request);
          const allEx = await getD1MergedExercises(db);
          const id = Math.max(100, ...allEx.map((e) => Number(e.id) || 0)) + 1;
          const slug =
            title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') +
            '-' + Date.now().toString(36).slice(-4);
          const starter = { blocks: { languageVersion: 0, blocks: [{ type: 'event_whenflagclicked', x: 40, y: 40 }] } };
          const finalSlug = body.slug || slug;
          const finalStarter = body.starterBlocks || starter;
          const finalSolution = body.solutionBlocks || finalStarter;
          const obj = {
            id,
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
              requiredBlocks: body.requiredBlocks || ['event_whenflagclicked'],
              maxBlocks: Number(body.maxBlocks) || 30,
              tests: [{ id: 'has_drawn', label: 'Có thực hiện lệnh vẽ trên sân khấu', check: 'segmentCountRange', min: 1, max: 1000 }]
            },
            stageConfig: body.stageConfig || { costume: 'cat', x: 0, y: 0, direction: 90, showGrid: true, gameMode: 'none' },
            xp_reward: Number(body.xp_reward) || 100,
            order_index: Number(body.order_index) || 99,
            createdByAi: Boolean(body.createdByAi)
          };
          await db.prepare('INSERT INTO custom_exercises (id, slug, data_json) VALUES (?, ?, ?)').bind(id, finalSlug, JSON.stringify(obj)).run();
          return jsonResponse({ id, slug: finalSlug }, 201, request);
        }

        const exSubmitMatch = pathname.match(/^\/api\/exercises\/(\d+)\/submit$/);
        if (exSubmitMatch && method === 'POST') {
          if (!authUser) return jsonResponse({ error: 'Vui lòng đăng nhập để lưu điểm.' }, 401, request);
          const exId = Number(exSubmitMatch[1]);
          const ex = (await getD1MergedExercises(db)).find((e) => e.id === exId);
          if (!ex) return jsonResponse({ error: 'Bài tập không tồn tại.' }, 404, request);
          const body = await request.json();
          const numericScore = Math.max(0, Math.min(10, Number(body.score) || 0));
          const isPassed = body.passed || numericScore >= 7 ? 1 : 0;

          const prevBestRow = await db
            .prepare('SELECT MAX(score) as best FROM submissions WHERE user_id = ? AND exercise_id = ?')
            .bind(authUser.id, exId)
            .first();
          const prevScore = prevBestRow?.best == null ? 0 : Number(prevBestRow.best);

          const ins = await db
            .prepare(
              'INSERT INTO submissions (user_id, exercise_id, blocks_json, score, max_score, passed, block_count, report_json) VALUES (?, ?, ?, ?, 10, ?, ?, ?)'
            )
            .bind(
              authUser.id,
              exId,
              typeof body.blocks_json === 'string' ? body.blocks_json : JSON.stringify(body.blocks_json || {}),
              numericScore,
              isPassed,
              Number(body.block_count) || 0,
              JSON.stringify(body.report || {})
            )
            .run();

          let earnedXp = 0;
          if (numericScore > prevScore) {
            earnedXp = Math.round(((numericScore - prevScore) / 10) * (ex.xp_reward || 100));
          }
          const uRow = await db.prepare('SELECT xp, badges FROM users WHERE id = ?').bind(authUser.id).first();
          const nextXp = (uRow.xp || 0) + earnedXp;
          const nextBadges = awardBadgesForExercise(JSON.parse(uRow.badges || '[]'), ex, numericScore);
          await db.prepare('UPDATE users SET xp = ?, badges = ? WHERE id = ?').bind(nextXp, JSON.stringify(nextBadges), authUser.id).run();
          return jsonResponse(
            { submissionId: ins.meta?.last_row_id || Date.now(), score: numericScore, passed: Boolean(isPassed), earnedXp, xp: nextXp, badges: nextBadges },
            201,
            request
          );
        }

        const exIdMatch = pathname.match(/^\/api\/exercises\/(\d+)$/);
        if (exIdMatch && method === 'PUT') {
          if (!authUser || authUser.role !== 'teacher') {
            return jsonResponse({ error: 'Chức năng này chỉ dành cho Giáo viên.' }, 403, request);
          }
          const id = Number(exIdMatch[1]);
          const existing = (await getD1MergedExercises(db)).find((e) => e.id === id);
          if (!existing) return jsonResponse({ error: 'Bài tập không tồn tại.' }, 404, request);
          const body = await request.json();
          const updated = {
            ...existing,
            title: body.title ? String(body.title).trim() : existing.title,
            topic: body.topic || existing.topic,
            grade: body.grade ? Number(body.grade) : existing.grade,
            level: body.level || existing.level,
            description: body.description != null ? String(body.description).trim() : existing.description,
            requirements: body.requirements || existing.requirements,
            hints: body.hints || existing.hints,
            xp_reward: body.xp_reward ? Number(body.xp_reward) : existing.xp_reward
          };
          await db
            .prepare('INSERT OR REPLACE INTO custom_exercises (id, slug, data_json) VALUES (?, ?, ?)')
            .bind(id, updated.slug, JSON.stringify(updated))
            .run();
          return jsonResponse({ ok: true }, 200, request);
        }

        if (exIdMatch && method === 'DELETE') {
          if (!authUser || authUser.role !== 'teacher') {
            return jsonResponse({ error: 'Chức năng này chỉ dành cho Giáo viên.' }, 403, request);
          }
          const id = Number(exIdMatch[1]);
          await db.prepare('INSERT OR IGNORE INTO deleted_exercises (id) VALUES (?)').bind(id).run();
          await db.prepare('DELETE FROM custom_exercises WHERE id = ?').bind(id).run();
          return jsonResponse({ ok: true }, 200, request);
        }

        if (pathname.startsWith('/api/exercises/') && method === 'GET') {
          const slug = decodeURIComponent(pathname.replace('/api/exercises/', ''));
          const ex = (await getD1MergedExercises(db)).find((e) => e.slug === slug);
          if (!ex) return jsonResponse({ error: 'Không tìm thấy bài tập này.' }, 404, request);
          let recentSubmissions = [];
          if (authUser) {
            const subRes = await db
              .prepare('SELECT id, score, max_score, passed, block_count, report_json, blocks_json, created_at FROM submissions WHERE user_id = ? AND exercise_id = ? ORDER BY created_at DESC LIMIT 5')
              .bind(authUser.id, ex.id)
              .all();
            recentSubmissions = (subRes.results || []).map((s) => ({
              ...s,
              report: JSON.parse(s.report_json || '{}')
            }));
          }
          return jsonResponse({ exercise: ex, recentSubmissions }, 200, request);
        }

        // MATERIALS
        const matFileMatch = pathname.match(/^\/api\/materials\/file\/(\d+)$/);
        if (matFileMatch && method === 'GET') {
          const matId = Number(matFileMatch[1]);
          const row = await db.prepare('SELECT data_json, content_base64 FROM custom_materials WHERE id = ?').bind(matId).first();
          if (!row || !row.content_base64) return jsonResponse({ error: 'Không tìm thấy tệp học liệu.' }, 404, request);
          const item = JSON.parse(row.data_json);
          return new Response(base64ToUint8(row.content_base64), {
            headers: {
              ...corsHeaders(request),
              'Content-Type': contentTypeFromExt(item.file_type),
              'Content-Disposition': `inline; filename="${encodeURIComponent(item.file_name || `${item.title}.${item.file_type}`)}"`
            }
          });
        }

        if (pathname === '/api/materials' && method === 'GET') {
          const folderKey = url.searchParams.get('folder_key');
          let diskMats = [];
          if (env.ASSETS) {
            try {
              const mResp = await env.ASSETS.fetch(new URL('/materials-manifest.json', request.url));
              if (mResp.ok) {
                const parsed = await mResp.json();
                if (Array.isArray(parsed)) diskMats = parsed;
              }
            } catch {}
          }
          const delRes = await db.prepare('SELECT id FROM deleted_materials').all();
          const deleted = new Set((delRes.results || []).map((r) => Number(r.id)));
          const custRes = await db.prepare('SELECT data_json FROM custom_materials').all();
          const customMap = new Map();
          for (const r of custRes.results || []) {
            const p = JSON.parse(r.data_json);
            customMap.set(p.id, p);
          }
          const baseMats = STATIC_MATERIALS.filter((m) => !deleted.has(m.id)).map((m) => {
            const ov = customMap.get(m.id);
            if (ov) {
              customMap.delete(m.id);
              return ov;
            }
            return m;
          });
          const extra = [...customMap.values()].filter((m) => !deleted.has(m.id));
          const all = [...baseMats, ...extra, ...diskMats].filter(
            (m) => !folderKey || folderKey === 'all' || m.folder_key === folderKey
          );
          return jsonResponse({ folders: STATIC_DRIVE_FOLDERS, materials: all }, 200, request);
        }

        if (pathname === '/api/materials/upload' && method === 'POST') {
          if (!authUser || authUser.role !== 'teacher') {
            return jsonResponse({ error: 'Chức năng này chỉ dành cho Giáo viên.' }, 403, request);
          }
          const ct = request.headers.get('content-type') || '';
          let title = '';
          let folderKey = '08-TAI-LIEU-PDF-12-CHUONG';
          let chapterNum = null;
          let grade = 6;
          let summary = '';
          let externalUrl = '';
          let file = null;
          if (ct.includes('multipart/form-data')) {
            const fd = await request.formData();
            title = String(fd.get('title') || '').trim();
            folderKey = String(fd.get('folder_key') || '08-TAI-LIEU-PDF-12-CHUONG');
            chapterNum = fd.get('chapter_number') ? Number(fd.get('chapter_number')) : null;
            grade = Number(fd.get('grade') || 6);
            summary = String(fd.get('summary') || '').trim();
            externalUrl = String(fd.get('external_url') || '').trim();
            file = fd.get('file');
          } else {
            const b = await request.json();
            title = String(b.title || '').trim();
            folderKey = String(b.folder_key || '08-TAI-LIEU-PDF-12-CHUONG');
            chapterNum = b.chapter_number ? Number(b.chapter_number) : null;
            grade = Number(b.grade || 6);
            summary = String(b.summary || '').trim();
            externalUrl = String(b.external_url || '').trim();
          }

          if ((!file || typeof file === 'string' || !file.size) && !externalUrl) {
            return jsonResponse({ error: 'Vui lòng chọn file tải lên hoặc nhập liên kết Google Drive.' }, 400, request);
          }

          let contentBase64 = '';
          let ext = 'guide';
          let fileName = '';
          if (file && typeof file !== 'string' && file.size) {
            const ab = await file.arrayBuffer();
            if (ab.byteLength > 2 * 1024 * 1024) {
              return jsonResponse({ error: 'Tệp tải lên trực tiếp tối đa 2 MB.' }, 400, request);
            }
            contentBase64 = arrayBufferToBase64(ab);
            fileName = String(file.name || 'material');
            ext = fileName.split('.').pop().toLowerCase();
            if (ext === 'htm') ext = 'html';
          }

          const finalTitle = title || fileName || 'Tài liệu Scratch mới';
          if (folderKey === '08-TAI-LIEU-PDF-12-CHUONG' && chapterNum >= 1 && chapterNum <= 12) {
            const seedCh = STATIC_MATERIALS.find((m) => m.folder_key === folderKey && m.chapter_number === chapterNum);
            const id = seedCh?.id || 200 + chapterNum;
            const filePath = contentBase64 ? `/api/materials/file/${id}` : (seedCh?.file_path || '');
            const item = {
              id,
              title: finalTitle || seedCh?.title || `Chương ${chapterNum}`,
              folder_key: folderKey,
              chapter_number: chapterNum,
              grade,
              file_type: ext !== 'guide' ? ext : (seedCh?.file_type || 'pdf'),
              file_path: filePath,
              external_url: externalUrl || seedCh?.external_url || '',
              summary: summary || seedCh?.summary || '',
              file_name: fileName
            };
            await db
              .prepare('INSERT OR REPLACE INTO custom_materials (id, folder_key, data_json, content_base64) VALUES (?, ?, ?, ?)')
              .bind(id, folderKey, JSON.stringify(item), contentBase64)
              .run();
            return jsonResponse({ ok: true, id, file_path: filePath, updatedChapter: chapterNum }, 201, request);
          }

          const maxRow = await db.prepare('SELECT MAX(id) as max_id FROM custom_materials').first();
          const id = Math.max(200, ...STATIC_MATERIALS.map((m) => m.id), Number(maxRow?.max_id || 0)) + 1;
          const filePath = contentBase64 ? `/api/materials/file/${id}` : '';
          const item = {
            id,
            title: finalTitle,
            folder_key: folderKey,
            chapter_number: chapterNum,
            grade,
            file_type: ext,
            file_path: filePath,
            external_url: externalUrl,
            summary: summary || 'Tài liệu do Giáo viên bổ sung.',
            file_name: fileName
          };
          await db
            .prepare('INSERT INTO custom_materials (id, folder_key, data_json, content_base64) VALUES (?, ?, ?, ?)')
            .bind(id, folderKey, JSON.stringify(item), contentBase64)
            .run();
          return jsonResponse({ ok: true, id, file_path: filePath }, 201, request);
        }

        // TEACHER: OVERVIEW, SUBMISSIONS, EXPORT CSV, RESET PASSWORD
        if (pathname === '/api/teacher/overview' && method === 'GET') {
          if (!authUser || authUser.role !== 'teacher') {
            return jsonResponse({ error: 'Chức năng này chỉ dành cho Giáo viên.' }, 403, request);
          }
          const grade = url.searchParams.get('grade');
          const stuRes =
            grade && grade !== 'all'
              ? await db.prepare("SELECT * FROM users WHERE role = 'student' AND grade = ? ORDER BY grade ASC, xp DESC").bind(Number(grade)).all()
              : await db.prepare("SELECT * FROM users WHERE role = 'student' ORDER BY grade ASC, xp DESC").all();

          const students = [];
          for (const row of stuRes.results || []) {
            const st = rowToUser(row);
            const lpCnt = await db.prepare('SELECT COUNT(*) as c FROM lesson_progress WHERE user_id = ? AND completed = 1').bind(st.id).first();
            const passedCnt = await db.prepare('SELECT COUNT(DISTINCT exercise_id) as c FROM submissions WHERE user_id = ? AND passed = 1').bind(st.id).first();
            const subCnt = await db.prepare('SELECT COUNT(*) as c FROM submissions WHERE user_id = ?').bind(st.id).first();
            const avgRow = await db
              .prepare('SELECT ROUND(AVG(best_s), 2) as a FROM (SELECT MAX(score) as best_s FROM submissions WHERE user_id = ? GROUP BY exercise_id)')
              .bind(st.id)
              .first();
            students.push({
              ...st,
              completed_lessons: Number(lpCnt?.c || 0),
              passed_exercises: Number(passedCnt?.c || 0),
              total_submissions: Number(subCnt?.c || 0),
              avg_best_score: avgRow?.a != null ? Number(avgRow.a) : null
            });
          }

          const totalStu = await db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'student'").first();
          const totalSubs = await db.prepare('SELECT COUNT(*) as c FROM submissions').first();
          const avgAll = await db.prepare('SELECT ROUND(AVG(score), 2) as a FROM submissions').first();
          const allEx = await getD1MergedExercises(db);

          return jsonResponse(
            {
              stats: {
                totalStudents: Number(totalStu?.c || 0),
                totalLessons: STATIC_LESSONS.length,
                totalExercises: allEx.length,
                totalSubmissions: Number(totalSubs?.c || 0),
                avgScore: Number(avgAll?.a || 0)
              },
              students
            },
            200,
            request
          );
        }

        if (pathname === '/api/teacher/submissions' && method === 'GET') {
          if (!authUser || authUser.role !== 'teacher') {
            return jsonResponse({ error: 'Chức năng này chỉ dành cho Giáo viên.' }, 403, request);
          }
          const grade = url.searchParams.get('grade');
          const exId = url.searchParams.get('exercise_id');
          const conds = ["u.role = 'student'"];
          const binds = [];
          if (grade && grade !== 'all') {
            conds.push('u.grade = ?');
            binds.push(Number(grade));
          }
          if (exId && exId !== 'all') {
            conds.push('s.exercise_id = ?');
            binds.push(Number(exId));
          }
          const rowsRes = await db
            .prepare(
              `SELECT s.id, s.exercise_id, s.score, s.max_score, s.passed, s.block_count, s.report_json, s.created_at,
                      u.full_name, u.username, u.grade, u.class_name
               FROM submissions s JOIN users u ON u.id = s.user_id
               WHERE ${conds.join(' AND ')}
               ORDER BY s.created_at DESC LIMIT 100`
            )
            .bind(...binds)
            .all();
          const allEx = await getD1MergedExercises(db);
          const submissions = (rowsRes.results || []).map((r) => {
            const ex = allEx.find((e) => e.id === r.exercise_id);
            return {
              ...r,
              report: JSON.parse(r.report_json || '{}'),
              exercise_title: ex?.title || 'Bài tập',
              exercise_slug: ex?.slug || '',
              topic: ex?.topic || ''
            };
          });
          return jsonResponse({ submissions }, 200, request);
        }

        if (pathname === '/api/teacher/export-csv' && method === 'GET') {
          if (!authUser || authUser.role !== 'teacher') {
            return jsonResponse({ error: 'Chức năng này chỉ dành cho Giáo viên.' }, 403, request);
          }
          const grade = url.searchParams.get('grade');
          const stuRes =
            grade && grade !== 'all'
              ? await db.prepare("SELECT * FROM users WHERE role = 'student' AND grade = ? ORDER BY grade ASC, full_name ASC").bind(Number(grade)).all()
              : await db.prepare("SELECT * FROM users WHERE role = 'student' ORDER BY grade ASC, full_name ASC").all();
          const allEx = await getD1MergedExercises(db);
          const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
          const headers = ['Họ và tên', 'Tài khoản', 'Khối lớp', 'Lớp', 'Điểm XP', 'Bài tập', 'Chuyên đề', 'Điểm cao nhất (Thang 10)', 'Số lần nộp', 'Lần nộp gần nhất'];
          const lines = [headers.map(escapeCsv).join(',')];

          for (const st of stuRes.results || []) {
            const subRes = await db
              .prepare('SELECT exercise_id, MAX(score) as best, COUNT(*) as cnt, MAX(created_at) as last_dt FROM submissions WHERE user_id = ? GROUP BY exercise_id')
              .bind(st.id)
              .all();
            if (!subRes.results || subRes.results.length === 0) {
              lines.push([st.full_name, st.username, `Lớp ${st.grade}`, st.class_name, st.xp, 'Chưa nộp bài', '', '', 0, ''].map(escapeCsv).join(','));
            } else {
              for (const row of subRes.results) {
                const ex = allEx.find((e) => e.id === row.exercise_id);
                lines.push(
                  [st.full_name, st.username, `Lớp ${st.grade}`, st.class_name, st.xp, ex?.title || 'Bài tập', ex?.topic || '', row.best, row.cnt, row.last_dt]
                    .map(escapeCsv)
                    .join(',')
                );
              }
            }
          }
          return new Response(encoder.encode('\uFEFF' + lines.join('\r\n')), {
            headers: {
              ...corsHeaders(request),
              'Content-Type': 'text/csv; charset=utf-8',
              'Content-Disposition': 'attachment; filename="bang-diem-scratch-thcs.csv"'
            }
          });
        }

        const resetPwMatch = pathname.match(/^\/api\/teacher\/students\/(\d+)\/reset-password$/);
        if (resetPwMatch && method === 'POST') {
          if (!authUser || authUser.role !== 'teacher') {
            return jsonResponse({ error: 'Chỉ giáo viên mới có quyền đặt lại mật khẩu.' }, 403, request);
          }
          const studentId = Number(resetPwMatch[1]);
          const { newPassword } = await request.json();
          if (!newPassword || String(newPassword).length < 4) {
            return jsonResponse({ error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' }, 400, request);
          }
          const student = await db.prepare('SELECT id, full_name, username, role FROM users WHERE id = ?').bind(studentId).first();
          if (!student || student.role !== 'student') {
            return jsonResponse({ error: 'Không tìm thấy tài khoản học sinh.' }, 404, request);
          }
          const nextHash = await hashPassword(String(newPassword));
          await db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').bind(nextHash, studentId).run();
          return jsonResponse(
            { message: `Đã đặt lại mật khẩu cho học sinh ${student.full_name} (${student.username}).` },
            200,
            request
          );
        }

        // TEACHER: MULTI-TEACHER ACCOUNT MANAGEMENT
        if (pathname === '/api/teacher/teachers' && method === 'GET') {
          if (!authUser || authUser.role !== 'teacher') {
            return jsonResponse({ error: 'Chỉ giáo viên mới xem được danh sách giáo viên.' }, 403, request);
          }
          const rowsRes = await db
            .prepare("SELECT id, username, full_name, class_name, created_at FROM users WHERE role = 'teacher' ORDER BY id ASC")
            .all();
          const teachers = (rowsRes.results || []).map((r) => ({
            id: r.id,
            username: r.username,
            full_name: r.full_name,
            class_name: r.class_name || 'Tổ Tin học THCS',
            role: 'teacher',
            created_at: r.created_at
          }));
          return jsonResponse({ teachers }, 200, request);
        }

        if (pathname === '/api/teacher/teachers' && method === 'POST') {
          if (!authUser || authUser.role !== 'teacher') {
            return jsonResponse({ error: 'Chỉ giáo viên mới có quyền thêm tài khoản giáo viên.' }, 403, request);
          }
          const { username, password, full_name, fullName, department, class_name } = await request.json();
          const cleanUser = String(username || '').trim().toLowerCase();
          const cleanName = String(full_name || fullName || '').trim();
          const cleanDept = String(department || class_name || 'Tổ Tin học THCS').trim();

          if (!cleanUser || cleanUser.length < 3 || !/^[a-z0-9_.-]+$/.test(cleanUser)) {
            return jsonResponse({ error: 'Tên đăng nhập giáo viên tối thiểu 3 ký tự (chữ không dấu, số, _ . -).' }, 400, request);
          }
          if (!cleanName || cleanName.length < 2) {
            return jsonResponse({ error: 'Vui lòng nhập đầy đủ Họ và tên giáo viên.' }, 400, request);
          }
          if (!password || String(password).length < 4) {
            return jsonResponse({ error: 'Mật khẩu khởi tạo phải có ít nhất 4 ký tự.' }, 400, request);
          }
          const exists = await db.prepare('SELECT id FROM users WHERE username = ?').bind(cleanUser).first();
          if (exists) {
            return jsonResponse({ error: 'Tên đăng nhập này đã tồn tại.' }, 409, request);
          }
          const hash = await hashPassword(String(password));
          const ins = await db
            .prepare(
              "INSERT INTO users (username, password_hash, full_name, role, grade, class_name, xp, badges) VALUES (?, ?, ?, 'teacher', 9, ?, 0, ?)"
            )
            .bind(cleanUser, hash, cleanName, cleanDept, JSON.stringify(['teacher_pro']))
            .run();
          const createdId = ins.meta?.last_row_id || (await db.prepare('SELECT id FROM users WHERE username = ?').bind(cleanUser).first()).id;
          const created = await db
            .prepare('SELECT id, username, full_name, class_name, created_at FROM users WHERE id = ?')
            .bind(createdId)
            .first();
          return jsonResponse(
            {
              message: `Đã tạo tài khoản giáo viên ${created.full_name} (@${created.username}).`,
              teacher: { ...created, role: 'teacher' }
            },
            201,
            request
          );
        }

        const resetTeaPwMatch = pathname.match(/^\/api\/teacher\/teachers\/(\d+)\/reset-password$/);
        if (resetTeaPwMatch && method === 'POST') {
          if (!authUser || authUser.role !== 'teacher') {
            return jsonResponse({ error: 'Chỉ giáo viên mới có quyền đặt lại mật khẩu.' }, 403, request);
          }
          const teacherId = Number(resetTeaPwMatch[1]);
          const { newPassword } = await request.json();
          if (!newPassword || String(newPassword).length < 4) {
            return jsonResponse({ error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' }, 400, request);
          }
          const target = await db.prepare('SELECT id, full_name, username, role FROM users WHERE id = ?').bind(teacherId).first();
          if (!target || target.role !== 'teacher') {
            return jsonResponse({ error: 'Không tìm thấy tài khoản giáo viên.' }, 404, request);
          }
          const nextHash = await hashPassword(String(newPassword));
          await db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').bind(nextHash, teacherId).run();
          return jsonResponse(
            { message: `Đã đặt lại mật khẩu cho giáo viên ${target.full_name} (${target.username}).` },
            200,
            request
          );
        }

        const delTeaMatch = pathname.match(/^\/api\/teacher\/teachers\/(\d+)$/);
        if (delTeaMatch && method === 'DELETE') {
          if (!authUser || authUser.role !== 'teacher') {
            return jsonResponse({ error: 'Chỉ giáo viên mới có quyền xóa tài khoản giáo viên.' }, 403, request);
          }
          const teacherId = Number(delTeaMatch[1]);
          if (teacherId === authUser.id) {
            return jsonResponse({ error: 'Không thể tự xóa tài khoản đang đăng nhập.' }, 400, request);
          }
          const target = await db.prepare('SELECT id, username, role FROM users WHERE id = ?').bind(teacherId).first();
          if (!target || target.role !== 'teacher') {
            return jsonResponse({ error: 'Không tìm thấy tài khoản giáo viên.' }, 404, request);
          }
          if (target.username === 'giaovien') {
            return jsonResponse({ error: 'Không thể xóa tài khoản giáo viên quản trị gốc (giaovien).' }, 400, request);
          }
          await db.prepare('DELETE FROM users WHERE id = ?').bind(teacherId).run();
          return jsonResponse({ ok: true, message: `Đã xóa tài khoản giáo viên @${target.username}.` }, 200, request);
        }

        // TEACHER ANALYTICS & TEAM SELECTION (D1)
        const computeD1ScratchAnalytics = async (gradeF) => {
          const [{ results: uRows }, { results: subRows }, { results: lpRows }, mergedEx] = await Promise.all([
            db.prepare("SELECT id, username, full_name, role, grade, class_name, xp, badges FROM users WHERE role = 'student'").all(),
            db.prepare('SELECT id, user_id, exercise_id, score, passed, block_count, created_at FROM submissions').all(),
            db.prepare('SELECT user_id, lesson_id, completed FROM lesson_progress').all(),
            getD1MergedExercises(db)
          ]);
          const parsedUsers = (uRows || []).map((u) => ({
            ...u,
            badges: JSON.parse(u.badges || '[]')
          }));
          return computeScratchStudentAnalytics({
            users: parsedUsers,
            submissions: subRows || [],
            lessonProgress: lpRows || [],
            exercises: mergedEx,
            gradeFilter: gradeF || 'all'
          });
        };

        if (pathname === '/api/teacher/analytics' && method === 'GET') {
          if (!authUser || authUser.role !== 'teacher') {
            return jsonResponse({ error: 'Chỉ giáo viên mới xem được phân tích tuyển chọn.' }, 403, request);
          }
          const analytics = await computeD1ScratchAnalytics(url.searchParams.get('grade'));
          return jsonResponse({ analytics }, 200, request);
        }

        if (pathname === '/api/teacher/ai/generate-problem' && method === 'POST') {
          if (!authUser || authUser.role !== 'teacher') {
            return jsonResponse({ error: 'Chỉ giáo viên mới có quyền dùng trợ lý AI soạn bài tập.' }, 403, request);
          }
          const body = await request.json().catch(() => ({}));
          const effectiveKey = String(body.apiKey || env.GEMINI_API_KEY || '').trim();
          if (!effectiveKey) {
            return jsonResponse({ error: 'Vui lòng nhập Gemini API Key để tạo bài tập Scratch bằng AI.' }, 400, request);
          }
          try {
            const result = await generateScratchExerciseWithGemini({
              apiKey: effectiveKey,
              model: body.model || 'gemini-4-hydrogen',
              mode: body.mode || 'drawing',
              grade: Number(body.grade || 7),
              level: body.level || 'kha',
              topic: body.topic || 'Vẽ hình',
              focusSkills: body.focusSkills || '',
              customInstructions: body.customInstructions || ''
            });
            return jsonResponse(result, 200, request);
          } catch (err) {
            return jsonResponse({ error: err.message || 'Lỗi khi gọi Gemini AI soạn bài Scratch.' }, 400, request);
          }
        }

        if (pathname === '/api/teacher/ai/analyze-students' && method === 'POST') {
          if (!authUser || authUser.role !== 'teacher') {
            return jsonResponse({ error: 'Chỉ giáo viên mới có quyền dùng cố vấn AI tuyển chọn.' }, 403, request);
          }
          const body = await request.json().catch(() => ({}));
          const effectiveKey = String(body.apiKey || env.GEMINI_API_KEY || '').trim();
          if (!effectiveKey) {
            return jsonResponse({ error: 'Vui lòng nhập Gemini API Key để chạy cố vấn AI.' }, 400, request);
          }
          try {
            const analytics = await computeD1ScratchAnalytics(body.grade);
            const result = await analyzeScratchSelectionWithGemini({
              apiKey: effectiveKey,
              model: body.model || 'gemini-4-hydrogen',
              analytics,
              targetExam: body.targetExam || 'Đội tuyển Tin học trẻ THCS Bảng A/B (Scratch)',
              gradeFilter: body.grade || 'all'
            });
            return jsonResponse({ ...result, analytics }, 200, request);
          } catch (err) {
            return jsonResponse({ error: err.message || 'Lỗi khi gọi Gemini AI phân tích học sinh.' }, 400, request);
          }
        }

        return jsonResponse({ error: 'API endpoint not found' }, 404, request);
      } catch (err) {
        return jsonResponse({ error: err.message || 'Lỗi máy chủ Cloudflare Worker.' }, 500, request);
      }
    }

    // Serve Static Assets (React SPA + materials/) with cache-safe HTML response
    if (env.ASSETS) {
      const resp = await env.ASSETS.fetch(request);
      const ct = resp.headers.get('content-type') || '';
      if (ct.includes('text/html')) {
        const nextHeaders = new Headers(resp.headers);
        nextHeaders.set('Cache-Control', 'no-cache, must-revalidate');
        return new Response(resp.body, { status: resp.status, statusText: resp.statusText, headers: nextHeaders });
      }
      return resp;
    }
    return new Response('Not found', { status: 404 });
  }
};
