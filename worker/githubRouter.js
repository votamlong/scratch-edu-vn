import { createGithubDbClient } from './githubDb.js';
import { computeScratchStudentAnalytics } from '../shared/studentAnalytics.js';
import {
  generateScratchExerciseWithGemini,
  analyzeScratchSelectionWithGemini
} from '../shared/scratchGeminiAi.js';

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

export async function handleGithubDbApi({
  request,
  env,
  url,
  authUser,
  secret,
  hashPassword,
  verifyPassword,
  signJwt,
  jsonResponse,
  corsHeaders,
  fetchImpl = fetch
}) {
  const gh = createGithubDbClient(env, hashPassword, fetchImpl);
  const pathname = url.pathname;
  const method = request.method;

  // AUTH: REGISTER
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

    const passwordHash = await hashPassword(String(body.password));
    const { result: outcome } = await gh.mutateDb((db) => {
      if (db.users.some((u) => u.username === cleanUser)) {
        return { conflict: true };
      }
      const nextId = db.users.reduce((m, u) => Math.max(m, Number(u.id) || 0), 0) + 1;
      const newUser = {
        id: nextId,
        username: cleanUser,
        passwordHash,
        full_name: cleanName,
        role: 'student',
        grade: numGrade,
        class_name: String(body.class_name || `${numGrade}A1`).trim(),
        xp: 20,
        badges: ['first_steps'],
        created_at: new Date().toISOString()
      };
      db.users.push(newUser);
      return { conflict: false, user: gh.sanitizeUser(newUser) };
    }, `Register student ${cleanUser}`);

    if (outcome.conflict) {
      return jsonResponse({ error: 'Tên đăng nhập này đã có người sử dụng. Hãy chọn tên khác!' }, 409, request);
    }

    const token = await signJwt(
      { id: outcome.user.id, username: outcome.user.username, role: outcome.user.role },
      secret
    );
    return jsonResponse({ token, user: outcome.user, badgeCatalog: gh.BADGE_CATALOG }, 201, request);
  }

  // AUTH: LOGIN
  if (pathname === '/api/auth/login' && method === 'POST') {
    const body = await request.json();
    const cleanUser = String(body.username || '').trim().toLowerCase();
    if (!cleanUser || !body.password) {
      return jsonResponse({ error: 'Vui lòng nhập tên đăng nhập và mật khẩu.' }, 400, request);
    }
    const { db } = await gh.readDb();
    const row = db.users.find((u) => u.username === cleanUser);
    if (!row || !(await verifyPassword(String(body.password), row.passwordHash))) {
      return jsonResponse({ error: 'Sai tên đăng nhập hoặc mật khẩu.' }, 401, request);
    }
    const safeUser = gh.sanitizeUser(row);
    const token = await signJwt({ id: safeUser.id, username: safeUser.username, role: safeUser.role }, secret);
    return jsonResponse({ token, user: safeUser, badgeCatalog: gh.BADGE_CATALOG }, 200, request);
  }

  // AUTH: ME
  if (pathname === '/api/auth/me' && method === 'GET') {
    if (!authUser) return jsonResponse({ error: 'Vui lòng đăng nhập để tiếp tục.' }, 401, request);
    const { db } = await gh.readDb();
    const payload = gh.buildMePayload(db, authUser.id);
    if (!payload) return jsonResponse({ error: 'Tài khoản không tồn tại.' }, 401, request);
    return jsonResponse(payload, 200, request);
  }

  // AUTH: CHANGE PASSWORD (Teacher & Student)
  if (pathname === '/api/auth/change-password' && method === 'POST') {
    if (!authUser) return jsonResponse({ error: 'Vui lòng đăng nhập để tiếp tục.' }, 401, request);
    const { currentPassword, newPassword } = await request.json();
    if (!currentPassword || !newPassword) {
      return jsonResponse({ error: 'Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.' }, 400, request);
    }
    if (String(newPassword).length < 4) {
      return jsonResponse({ error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' }, 400, request);
    }
    const { db } = await gh.readDb();
    const target = db.users.find((u) => u.id === authUser.id);
    if (!target) return jsonResponse({ error: 'Không tìm thấy tài khoản.' }, 404, request);
    if (!(await verifyPassword(String(currentPassword), target.passwordHash))) {
      return jsonResponse({ error: 'Mật khẩu hiện tại không đúng.' }, 401, request);
    }
    const nextHash = await hashPassword(String(newPassword));
    await gh.mutateDb((wdb) => {
      const u = wdb.users.find((item) => item.id === authUser.id);
      if (u) u.passwordHash = nextHash;
    }, `Change password for ${authUser.username}`);
    return jsonResponse({ message: 'Đã đổi mật khẩu thành công!' }, 200, request);
  }

  // LESSONS
  if (pathname === '/api/lessons' && method === 'GET') {
    const grade = url.searchParams.get('grade');
    const level = url.searchParams.get('level');
    const moduleKey = url.searchParams.get('module_key');
    let progressMap = {};
    if (authUser) {
      const { db } = await gh.readDb();
      for (const lp of (db.lessonProgress || []).filter((p) => p.user_id === authUser.id)) {
        progressMap[lp.lesson_id] = lp;
      }
    }
    const filtered = gh.LESSONS.filter((l) => {
      if (grade && grade !== 'all' && l.grade !== Number(grade)) return false;
      if (level && level !== 'all' && l.level !== level) return false;
      if (moduleKey && moduleKey !== 'all' && l.module_key !== moduleKey) return false;
      return true;
    }).map((l) => ({
      ...l,
      progress: progressMap[l.id] || { completed: 0, quiz_score: 0, quiz_total: 0 }
    }));
    return jsonResponse({ lessons: filtered }, 200, request);
  }

  const lessonCompleteMatch = pathname.match(/^\/api\/lessons\/(\d+)\/complete$/);
  if (lessonCompleteMatch && method === 'POST') {
    if (!authUser) return jsonResponse({ error: 'Vui lòng đăng nhập để lưu tiến độ.' }, 401, request);
    const lessonId = Number(lessonCompleteMatch[1]);
    const lesson = gh.LESSONS.find((l) => l.id === lessonId);
    if (!lesson) return jsonResponse({ error: 'Bài học không tồn tại.' }, 404, request);
    const { quiz_score = 0, quiz_total = 0 } = await request.json();

    const { result } = await gh.mutateDb((db) => {
      const user = db.users.find((u) => u.id === authUser.id);
      if (!user) return null;
      let prog = db.lessonProgress.find((p) => p.user_id === authUser.id && p.lesson_id === lessonId);
      let earnedXp = 0;
      const qScore = Number(quiz_score) || 0;
      const qTotal = Number(quiz_total) || 0;
      if (!prog) {
        earnedXp = 30 + qScore * 10;
        db.lessonProgress.push({
          user_id: authUser.id,
          lesson_id: lessonId,
          completed: 1,
          quiz_score: qScore,
          quiz_total: qTotal,
          updated_at: new Date().toISOString()
        });
      } else {
        const best = Math.max(prog.quiz_score || 0, qScore);
        if (best > (prog.quiz_score || 0)) earnedXp = (best - prog.quiz_score) * 10;
        prog.completed = 1;
        prog.quiz_score = best;
        prog.quiz_total = qTotal;
        prog.updated_at = new Date().toISOString();
      }
      user.xp = (user.xp || 0) + earnedXp;
      const badges = new Set(user.badges || []);
      badges.add('first_steps');
      user.badges = [...badges];
      return { ok: true, earnedXp, xp: user.xp, badges: user.badges };
    }, `Lesson ${lessonId} complete by ${authUser.username}`);

    if (!result) return jsonResponse({ error: 'Tài khoản không tồn tại.' }, 404, request);
    return jsonResponse(result, 200, request);
  }

  if (pathname.startsWith('/api/lessons/') && method === 'GET') {
    const slug = decodeURIComponent(pathname.replace('/api/lessons/', ''));
    const lesson = gh.LESSONS.find((l) => l.slug === slug);
    if (!lesson) return jsonResponse({ error: 'Không tìm thấy bài học này.' }, 404, request);
    let progress = { completed: 0, quiz_score: 0, quiz_total: 0 };
    if (authUser) {
      const { db } = await gh.readDb();
      const found = (db.lessonProgress || []).find((p) => p.user_id === authUser.id && p.lesson_id === lesson.id);
      if (found) progress = found;
    }
    return jsonResponse({ lesson: { ...lesson, progress } }, 200, request);
  }

  // EXERCISES
  if (pathname === '/api/exercises' && method === 'GET') {
    const grade = url.searchParams.get('grade');
    const level = url.searchParams.get('level');
    const topic = url.searchParams.get('topic');
    const moduleKey = url.searchParams.get('module_key');
    const { db } = await gh.readDb();
    const allEx = gh.getMergedExercises(db);
    const filtered = allEx
      .filter((e) => {
        if (grade && grade !== 'all' && e.grade !== Number(grade)) return false;
        if (level && level !== 'all' && e.level !== level) return false;
        if (topic && topic !== 'all' && e.topic !== topic) return false;
        if (moduleKey && moduleKey !== 'all' && e.module_key !== moduleKey) return false;
        return true;
      })
      .map((e) => {
        const subs = authUser
          ? (db.submissions || []).filter((s) => s.user_id === authUser.id && s.exercise_id === e.id)
          : [];
        const userStats = subs.length
          ? {
              best_score: Math.max(...subs.map((s) => s.score)),
              passed: Math.max(...subs.map((s) => s.passed)),
              attempts: subs.length
            }
          : { best_score: null, passed: 0, attempts: 0 };
        return { ...e, userStats };
      });
    return jsonResponse({ exercises: filtered }, 200, request);
  }

  if (pathname === '/api/exercises' && method === 'POST') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chức năng này chỉ dành cho Giáo viên.' }, 403, request);
    }
    const body = await request.json();
    const title = String(body.title || '').trim();
    if (title.length < 3) return jsonResponse({ error: 'Tên bài tập phải có ít nhất 3 ký tự.' }, 400, request);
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
    const finalStarter = body.starterBlocks || starter;
    const finalSolution = body.solutionBlocks || finalStarter;
    const finalGrader = body.graderConfig || {
      type: 'drawing',
      requiredBlocks: body.requiredBlocks || ['event_whenflagclicked'],
      maxBlocks: Number(body.maxBlocks) || 30,
      tests: [{ id: 'has_drawn', label: 'Có thực hiện lệnh vẽ trên sân khấu', check: 'segmentCountRange', min: 1, max: 1000 }]
    };
    const finalStage = body.stageConfig || { costume: 'cat', x: 0, y: 0, direction: 90, showGrid: true, gameMode: 'none' };
    const finalSlug = body.slug || slug;

    const { result: newId } = await gh.mutateDb((db) => {
      const allEx = gh.getMergedExercises(db);
      const id = Math.max(100, ...allEx.map((e) => Number(e.id) || 0)) + 1;
      db.customExercises = db.customExercises || [];
      db.customExercises.push({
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
        graderConfig: finalGrader,
        stageConfig: finalStage,
        xp_reward: Number(body.xp_reward) || 100,
        order_index: Number(body.order_index) || 99,
        createdByAi: Boolean(body.createdByAi)
      });
      return id;
    }, `Create exercise ${finalSlug}`);

    return jsonResponse({ id: newId, slug: finalSlug }, 201, request);
  }

  const exSubmitMatch = pathname.match(/^\/api\/exercises\/(\d+)\/submit$/);
  if (exSubmitMatch && method === 'POST') {
    if (!authUser) return jsonResponse({ error: 'Vui lòng đăng nhập để lưu điểm.' }, 401, request);
    const exId = Number(exSubmitMatch[1]);
    const body = await request.json();

    const { result } = await gh.mutateDb((db) => {
      const user = db.users.find((u) => u.id === authUser.id);
      const ex = gh.getMergedExercises(db).find((e) => e.id === exId);
      if (!user || !ex) return null;

      const numericScore = Math.max(0, Math.min(10, Number(body.score) || 0));
      const isPassed = body.passed || numericScore >= 7 ? 1 : 0;
      const prevSubs = (db.submissions || []).filter((s) => s.user_id === user.id && s.exercise_id === exId);
      const prevBest = prevSubs.length ? Math.max(...prevSubs.map((s) => s.score)) : 0;
      const subId = (db.submissions || []).reduce((m, s) => Math.max(m, Number(s.id) || 0), 0) + 1;

      db.submissions = db.submissions || [];
      db.submissions.push({
        id: subId,
        user_id: user.id,
        exercise_id: exId,
        blocks_json: typeof body.blocks_json === 'string' ? body.blocks_json : JSON.stringify(body.blocks_json || {}),
        score: numericScore,
        max_score: 10,
        passed: isPassed,
        block_count: Number(body.block_count) || 0,
        report: body.report || {},
        created_at: new Date().toISOString()
      });

      let earnedXp = 0;
      if (numericScore > prevBest) {
        earnedXp = Math.round(((numericScore - prevBest) / 10) * (ex.xp_reward || 100));
        user.xp = (user.xp || 0) + earnedXp;
      }
      user.badges = gh.awardBadgesForExercise(user.badges, ex, numericScore);
      return { submissionId: subId, score: numericScore, passed: Boolean(isPassed), earnedXp, xp: user.xp, badges: user.badges };
    }, `Submit exercise #${exId} by ${authUser.username}`);

    if (!result) return jsonResponse({ error: 'Bài tập không tồn tại.' }, 404, request);
    return jsonResponse(result, 201, request);
  }

  const exIdMatch = pathname.match(/^\/api\/exercises\/(\d+)$/);
  if (exIdMatch && method === 'PUT') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chức năng này chỉ dành cho Giáo viên.' }, 403, request);
    }
    const id = Number(exIdMatch[1]);
    const body = await request.json();
    const { result: ok } = await gh.mutateDb((db) => {
      const existing = gh.getMergedExercises(db).find((e) => e.id === id);
      if (!existing) return false;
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
      db.customExercises = (db.customExercises || []).filter((e) => e.id !== id);
      db.customExercises.push(updated);
      return true;
    }, `Update exercise #${id}`);
    if (!ok) return jsonResponse({ error: 'Bài tập không tồn tại.' }, 404, request);
    return jsonResponse({ ok: true }, 200, request);
  }

  if (exIdMatch && method === 'DELETE') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chức năng này chỉ dành cho Giáo viên.' }, 403, request);
    }
    const id = Number(exIdMatch[1]);
    await gh.mutateDb((db) => {
      db.deletedExerciseIds = db.deletedExerciseIds || [];
      if (!db.deletedExerciseIds.includes(id)) db.deletedExerciseIds.push(id);
      db.customExercises = (db.customExercises || []).filter((e) => e.id !== id);
    }, `Delete exercise #${id}`);
    return jsonResponse({ ok: true }, 200, request);
  }

  if (pathname.startsWith('/api/exercises/') && method === 'GET') {
    const slug = decodeURIComponent(pathname.replace('/api/exercises/', ''));
    const { db } = await gh.readDb();
    const ex = gh.getMergedExercises(db).find((e) => e.slug === slug);
    if (!ex) return jsonResponse({ error: 'Không tìm thấy bài tập này.' }, 404, request);
    const recentSubmissions = authUser
      ? (db.submissions || [])
          .filter((s) => s.user_id === authUser.id && s.exercise_id === ex.id)
          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
          .slice(0, 5)
      : [];
    return jsonResponse({ exercise: ex, recentSubmissions }, 200, request);
  }

  // MATERIALS
  const matFileMatch = pathname.match(/^\/api\/materials\/file\/(\d+)$/);
  if (matFileMatch && method === 'GET') {
    const matId = Number(matFileMatch[1]);
    const { db } = await gh.readDb();
    const item = (db.customMaterials || []).find((m) => m.id === matId && m.content_base64);
    if (!item) return jsonResponse({ error: 'Không tìm thấy tệp học liệu.' }, 404, request);
    const bytes = base64ToUint8(item.content_base64);
    return new Response(bytes, {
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
    const { db } = await gh.readDb();
    const deleted = new Set(db.deletedMaterialIds || []);
    const customMap = new Map((db.customMaterials || []).map((m) => [m.id, m]));
    const baseMats = gh.MATERIALS.filter((m) => !deleted.has(m.id)).map((m) => {
      const override = customMap.get(m.id);
      if (override) {
        customMap.delete(m.id);
        return { ...override, content_base64: undefined };
      }
      return m;
    });
    const extraCustom = [...customMap.values()]
      .filter((m) => !deleted.has(m.id))
      .map((m) => ({ ...m, content_base64: undefined }));

    const all = [...baseMats, ...extraCustom, ...diskMats].filter(
      (m) => !folderKey || folderKey === 'all' || m.folder_key === folderKey
    );
    return jsonResponse({ folders: gh.DRIVE_FOLDERS, materials: all }, 200, request);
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
      if (ab.byteLength > 1024 * 1024) {
        return jsonResponse({ error: 'Tệp tải lên trực tiếp trên GitHub DB tối đa 1 MB (file lớn hãy dán link Google Drive).' }, 400, request);
      }
      contentBase64 = arrayBufferToBase64(ab);
      fileName = String(file.name || 'material');
      ext = fileName.split('.').pop().toLowerCase();
      if (ext === 'htm') ext = 'html';
    }

    const { result } = await gh.mutateDb((db) => {
      db.customMaterials = db.customMaterials || [];
      const finalTitle = title || fileName || 'Tài liệu Scratch mới';

      if (folderKey === '08-TAI-LIEU-PDF-12-CHUONG' && chapterNum >= 1 && chapterNum <= 12) {
        const seedCh = gh.MATERIALS.find((m) => m.folder_key === folderKey && m.chapter_number === chapterNum);
        const existingId = seedCh?.id || 200 + chapterNum;
        const filePath = contentBase64 ? `/api/materials/file/${existingId}` : (seedCh?.file_path || '');
        db.customMaterials = db.customMaterials.filter((m) => m.id !== existingId);
        db.customMaterials.push({
          id: existingId,
          title: finalTitle || seedCh?.title || `Chương ${chapterNum}`,
          folder_key: folderKey,
          chapter_number: chapterNum,
          grade,
          file_type: ext !== 'guide' ? ext : (seedCh?.file_type || 'pdf'),
          file_path: filePath,
          external_url: externalUrl || seedCh?.external_url || '',
          summary: summary || seedCh?.summary || '',
          file_name: fileName,
          content_base64: contentBase64
        });
        return { ok: true, id: existingId, file_path: filePath, updatedChapter: chapterNum };
      }

      const id = Math.max(200, ...gh.MATERIALS.map((m) => m.id), ...db.customMaterials.map((m) => m.id)) + 1;
      const filePath = contentBase64 ? `/api/materials/file/${id}` : '';
      db.customMaterials.push({
        id,
        title: finalTitle,
        folder_key: folderKey,
        chapter_number: chapterNum,
        grade,
        file_type: ext,
        file_path: filePath,
        external_url: externalUrl,
        summary: summary || 'Tài liệu do Giáo viên bổ sung.',
        file_name: fileName,
        content_base64: contentBase64
      });
      return { ok: true, id, file_path: filePath };
    }, `Upload material ${title || fileName}`);

    return jsonResponse(result, 201, request);
  }

  const delMatMatch = pathname.match(/^\/api\/materials\/(\d+)$/);
  if (delMatMatch && method === 'DELETE') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chức năng này chỉ dành cho Giáo viên.' }, 403, request);
    }
    const id = Number(delMatMatch[1]);
    await gh.mutateDb((db) => {
      db.deletedMaterialIds = db.deletedMaterialIds || [];
      if (!db.deletedMaterialIds.includes(id)) db.deletedMaterialIds.push(id);
      db.customMaterials = (db.customMaterials || []).filter((m) => m.id !== id);
    }, `Delete material #${id}`);
    return jsonResponse({ ok: true }, 200, request);
  }

  // TEACHER ROSTER, SUBMISSIONS, CSV, PASSWORD RESET
  if (pathname === '/api/teacher/overview' && method === 'GET') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chức năng này chỉ dành cho Giáo viên.' }, 403, request);
    }
    const grade = url.searchParams.get('grade');
    const { db } = await gh.readDb();
    const allEx = gh.getMergedExercises(db);
    const students = (db.users || [])
      .filter((u) => u.role === 'student' && (!grade || grade === 'all' || Number(u.grade) === Number(grade)))
      .map((st) => {
        const stSubs = (db.submissions || []).filter((s) => s.user_id === st.id);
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
          ...gh.sanitizeUser(st),
          completed_lessons: (db.lessonProgress || []).filter((p) => p.user_id === st.id && p.completed).length,
          passed_exercises: passedSet.size,
          total_submissions: stSubs.length,
          avg_best_score: avgBest
        };
      })
      .sort((a, b) => (a.grade || 0) - (b.grade || 0) || (b.xp || 0) - (a.xp || 0));

    const allStudents = (db.users || []).filter((u) => u.role === 'student');
    const subs = db.submissions || [];
    const avgScore = subs.length
      ? Math.round((subs.reduce((a, b) => a + (Number(b.score) || 0), 0) / subs.length) * 100) / 100
      : 0;

    return jsonResponse(
      {
        stats: {
          totalStudents: allStudents.length,
          totalLessons: gh.LESSONS.length,
          totalExercises: allEx.length,
          totalSubmissions: subs.length,
          avgScore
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
    const { db } = await gh.readDb();
    const allEx = gh.getMergedExercises(db);
    const rows = (db.submissions || [])
      .map((s) => {
        const st = (db.users || []).find((u) => u.id === s.user_id);
        const ex = allEx.find((e) => e.id === s.exercise_id);
        if (!st || st.role !== 'student') return null;
        if (grade && grade !== 'all' && Number(st.grade) !== Number(grade)) return null;
        if (exId && exId !== 'all' && Number(s.exercise_id) !== Number(exId)) return null;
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
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 100);
    return jsonResponse({ submissions: rows }, 200, request);
  }

  if (pathname === '/api/teacher/export-csv' && method === 'GET') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chức năng này chỉ dành cho Giáo viên.' }, 403, request);
    }
    const grade = url.searchParams.get('grade');
    const { db } = await gh.readDb();
    const allEx = gh.getMergedExercises(db);
    const students = (db.users || [])
      .filter((u) => u.role === 'student' && (!grade || grade === 'all' || Number(u.grade) === Number(grade)))
      .sort((a, b) => (a.grade || 0) - (b.grade || 0) || (a.full_name || '').localeCompare(b.full_name || '', 'vi'));

    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const headers = ['Họ và tên', 'Tài khoản', 'Khối lớp', 'Lớp', 'Điểm XP', 'Bài tập', 'Chuyên đề', 'Điểm cao nhất (Thang 10)', 'Số lần nộp', 'Lần nộp gần nhất'];
    const lines = [headers.map(escapeCsv).join(',')];

    for (const st of students) {
      const subs = (db.submissions || []).filter((s) => s.user_id === st.id);
      if (subs.length === 0) {
        lines.push([st.full_name, st.username, `Lớp ${st.grade}`, st.class_name, st.xp, 'Chưa nộp bài', '', '', 0, ''].map(escapeCsv).join(','));
      } else {
        const byEx = new Map();
        for (const s of subs) {
          const cur = byEx.get(s.exercise_id) || { best: 0, count: 0, last: '' };
          cur.best = Math.max(cur.best, s.score);
          cur.count += 1;
          if (!cur.last || new Date(s.created_at) > new Date(cur.last)) cur.last = s.created_at;
          byEx.set(s.exercise_id, cur);
        }
        for (const [exId, info] of byEx.entries()) {
          const ex = allEx.find((e) => e.id === exId);
          lines.push(
            [
              st.full_name,
              st.username,
              `Lớp ${st.grade}`,
              st.class_name,
              st.xp,
              ex?.title || 'Bài tập',
              ex?.topic || '',
              info.best,
              info.count,
              info.last
            ]
              .map(escapeCsv)
              .join(',')
          );
        }
      }
    }

    const csvWithBom = '\uFEFF' + lines.join('\r\n');
    return new Response(new TextEncoder().encode(csvWithBom), {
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
    const nextHash = await hashPassword(String(newPassword));
    const { result: info } = await gh.mutateDb((db) => {
      const st = db.users.find((u) => u.id === studentId && u.role === 'student');
      if (!st) return null;
      st.passwordHash = nextHash;
      return { full_name: st.full_name, username: st.username };
    }, `Teacher ${authUser.username} reset password for student #${studentId}`);

    if (!info) return jsonResponse({ error: 'Không tìm thấy tài khoản học sinh.' }, 404, request);
    return jsonResponse({ message: `Đã đặt lại mật khẩu cho học sinh ${info.full_name} (${info.username}).` }, 200, request);
  }

  // TEACHER: MULTI-TEACHER ACCOUNT MANAGEMENT
  if (pathname === '/api/teacher/teachers' && method === 'GET') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ giáo viên mới xem được danh sách giáo viên.' }, 403, request);
    }
    const { db } = await gh.readDb();
    const teachers = (db.users || [])
      .filter((u) => u.role === 'teacher')
      .map((t) => ({
        id: t.id,
        username: t.username,
        full_name: t.full_name,
        class_name: t.class_name || 'Tổ Tin học THCS',
        role: 'teacher',
        created_at: t.created_at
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
    const passwordHash = await hashPassword(String(password));
    const { result: outcome } = await gh.mutateDb((db) => {
      if ((db.users || []).some((u) => u.username === cleanUser)) {
        return { conflict: true };
      }
      const nextId = (db.users || []).reduce((m, u) => Math.max(m, Number(u.id) || 0), 0) + 1;
      const newTeacher = {
        id: nextId,
        username: cleanUser,
        passwordHash,
        full_name: cleanName,
        role: 'teacher',
        grade: 9,
        class_name: cleanDept,
        xp: 0,
        badges: ['teacher_pro'],
        created_at: new Date().toISOString()
      };
      db.users.push(newTeacher);
      return {
        conflict: false,
        teacher: {
          id: newTeacher.id,
          username: newTeacher.username,
          full_name: newTeacher.full_name,
          class_name: newTeacher.class_name,
          role: 'teacher',
          created_at: newTeacher.created_at
        }
      };
    }, `Teacher ${authUser.username} created teacher ${cleanUser}`);

    if (outcome.conflict) return jsonResponse({ error: 'Tên đăng nhập này đã tồn tại.' }, 409, request);
    return jsonResponse(
      { message: `Đã tạo tài khoản giáo viên ${outcome.teacher.full_name} (@${outcome.teacher.username}).`, teacher: outcome.teacher },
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
    const nextHash = await hashPassword(String(newPassword));
    const { result: info } = await gh.mutateDb((db) => {
      const t = (db.users || []).find((u) => u.id === teacherId && u.role === 'teacher');
      if (!t) return null;
      t.passwordHash = nextHash;
      return { full_name: t.full_name, username: t.username };
    }, `Teacher ${authUser.username} reset password for teacher #${teacherId}`);

    if (!info) return jsonResponse({ error: 'Không tìm thấy tài khoản giáo viên.' }, 404, request);
    return jsonResponse({ message: `Đã đặt lại mật khẩu cho giáo viên ${info.full_name} (${info.username}).` }, 200, request);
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
    const { result: delOutcome } = await gh.mutateDb((db) => {
      const t = (db.users || []).find((u) => u.id === teacherId && u.role === 'teacher');
      if (!t) return { error: 'Không tìm thấy tài khoản giáo viên.', status: 404 };
      if (t.username === 'giaovien') return { error: 'Không thể xóa tài khoản giáo viên quản trị gốc (giaovien).', status: 400 };
      db.users = db.users.filter((u) => u.id !== teacherId);
      return { ok: true, username: t.username };
    }, `Teacher ${authUser.username} deleted teacher #${teacherId}`);

    if (delOutcome.error) return jsonResponse({ error: delOutcome.error }, delOutcome.status, request);
    return jsonResponse({ ok: true, message: `Đã xóa tài khoản giáo viên @${delOutcome.username}.` }, 200, request);
  }

  // TEACHER ANALYTICS & TEAM SELECTION
  if (pathname === '/api/teacher/analytics' && method === 'GET') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ giáo viên mới xem được phân tích tuyển chọn.' }, 403, request);
    }
    const { db } = await gh.readDb();
    const analytics = computeScratchStudentAnalytics({
      users: db.users || [],
      submissions: db.submissions || [],
      lessonProgress: db.lessonProgress || [],
      exercises: gh.getMergedExercises(db),
      gradeFilter: url.searchParams.get('grade') || 'all'
    });
    return jsonResponse({ analytics }, 200, request);
  }

  // TEACHER AI: GENERATE SCRATCH EXERCISE WITH GEMINI API KEY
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
        customInstructions: body.customInstructions || '',
        fetchImpl
      });
      return jsonResponse(result, 200, request);
    } catch (err) {
      return jsonResponse({ error: err.message || 'Lỗi khi gọi Gemini AI soạn bài Scratch.' }, 400, request);
    }
  }

  // TEACHER AI: ANALYZE STUDENTS FOR TIN HOC TRE SELECTION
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
      const { db } = await gh.readDb();
      const analytics = computeScratchStudentAnalytics({
        users: db.users || [],
        submissions: db.submissions || [],
        lessonProgress: db.lessonProgress || [],
        exercises: gh.getMergedExercises(db),
        gradeFilter: body.grade || 'all'
      });
      const result = await analyzeScratchSelectionWithGemini({
        apiKey: effectiveKey,
        model: body.model || 'gemini-4-hydrogen',
        analytics,
        targetExam: body.targetExam || 'Đội tuyển Tin học trẻ THCS Bảng A/B (Scratch)',
        gradeFilter: body.grade || 'all',
        fetchImpl
      });
      return jsonResponse({ ...result, analytics }, 200, request);
    } catch (err) {
      return jsonResponse({ error: err.message || 'Lỗi khi gọi Gemini AI phân tích học sinh.' }, 400, request);
    }
  }

  return jsonResponse({ error: 'API endpoint not found' }, 404, request);
}
