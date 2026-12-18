import express from 'express';
import bcrypt from 'bcryptjs';
import db from '../db/database.js';
import { requireAuth, requireTeacher } from '../middleware/auth.js';
import { computeScratchStudentAnalytics } from '../../../shared/studentAnalytics.js';
import {
  generateScratchExerciseWithGemini,
  analyzeScratchSelectionWithGemini
} from '../../../shared/scratchGeminiAi.js';

const router = express.Router();

router.use(requireAuth, requireTeacher);

router.get('/overview', (req, res) => {
  const { grade } = req.query;
  const whereGrade = grade && grade !== 'all' ? 'AND u.grade = ?' : '';
  const params = grade && grade !== 'all' ? [Number(grade)] : [];

  const students = db
    .prepare(
      `SELECT u.id, u.username, u.full_name, u.grade, u.class_name, u.xp, u.badges, u.created_at,
        (SELECT COUNT(*) FROM lesson_progress lp WHERE lp.user_id = u.id AND lp.completed = 1) as completed_lessons,
        (SELECT COUNT(DISTINCT s.exercise_id) FROM submissions s WHERE s.user_id = u.id AND s.passed = 1) as passed_exercises,
        (SELECT COUNT(*) FROM submissions s WHERE s.user_id = u.id) as total_submissions,
        (SELECT ROUND(AVG(best_s), 2) FROM (
          SELECT MAX(score) as best_s FROM submissions s2 WHERE s2.user_id = u.id GROUP BY s2.exercise_id
        )) as avg_best_score
       FROM users u
       WHERE u.role = 'student' ${whereGrade}
       ORDER BY u.grade ASC, u.xp DESC`
    )
    .all(...params)
    .map((s) => ({
      ...s,
      badges: JSON.parse(s.badges || '[]')
    }));

  const stats = {
    totalStudents: db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'student'").get().c,
    totalLessons: db.prepare('SELECT COUNT(*) as c FROM lessons').get().c,
    totalExercises: db.prepare('SELECT COUNT(*) as c FROM exercises').get().c,
    totalSubmissions: db.prepare('SELECT COUNT(*) as c FROM submissions').get().c,
    avgScore: db.prepare('SELECT ROUND(AVG(score), 2) as a FROM submissions').get().a || 0
  };

  res.json({ stats, students });
});

router.get('/submissions', (req, res) => {
  const { grade, exercise_id } = req.query;
  const conds = ["u.role = 'student'"];
  const params = [];

  if (grade && grade !== 'all') {
    conds.push('u.grade = ?');
    params.push(Number(grade));
  }
  if (exercise_id && exercise_id !== 'all') {
    conds.push('s.exercise_id = ?');
    params.push(Number(exercise_id));
  }

  const rows = db
    .prepare(
      `SELECT s.id, s.score, s.max_score, s.passed, s.block_count, s.report_json, s.created_at,
              u.full_name, u.username, u.grade, u.class_name,
              e.title as exercise_title, e.slug as exercise_slug, e.topic
       FROM submissions s
       JOIN users u ON u.id = s.user_id
       JOIN exercises e ON e.id = s.exercise_id
       WHERE ${conds.join(' AND ')}
       ORDER BY s.created_at DESC
       LIMIT 100`
    )
    .all(...params)
    .map((r) => ({
      ...r,
      report: JSON.parse(r.report_json || '{}')
    }));

  res.json({ submissions: rows });
});

router.get('/export-csv', (req, res) => {
  const { grade } = req.query;
  const conds = ["u.role = 'student'"];
  const params = [];
  if (grade && grade !== 'all') {
    conds.push('u.grade = ?');
    params.push(Number(grade));
  }

  const rows = db
    .prepare(
      `SELECT u.full_name, u.username, u.grade, u.class_name, u.xp,
              e.title as exercise_title, e.topic,
              MAX(s.score) as best_score,
              COUNT(s.id) as attempts,
              MAX(s.created_at) as last_submitted
       FROM users u
       LEFT JOIN submissions s ON s.user_id = u.id
       LEFT JOIN exercises e ON e.id = s.exercise_id
       WHERE ${conds.join(' AND ')}
       GROUP BY u.id, e.id
       ORDER BY u.grade ASC, u.full_name ASC`
    )
    .all(...params);

  const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const headers = ['Họ và tên', 'Tài khoản', 'Khối lớp', 'Lớp', 'Điểm XP', 'Bài tập', 'Chuyên đề', 'Điểm cao nhất (Thang 10)', 'Số lần nộp', 'Lần nộp gần nhất'];
  const lines = [headers.map(escapeCsv).join(',')];

  for (const r of rows) {
    lines.push(
      [
        r.full_name,
        r.username,
        `Lớp ${r.grade}`,
        r.class_name,
        r.xp,
        r.exercise_title || 'Chưa nộp bài',
        r.topic || '',
        r.best_score != null ? r.best_score : '',
        r.attempts || 0,
        r.last_submitted || ''
      ]
        .map(escapeCsv)
        .join(',')
    );
  }

  // UTF-8 BOM for perfect Vietnamese display in Microsoft Excel on Windows
  const csvContent = '\uFEFF' + lines.join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="bang-diem-scratch-thcs.csv"');
  res.send(csvContent);
});

router.post('/students/:id/reset-password', (req, res) => {
  const studentId = Number(req.params.id);
  const { newPassword } = req.body || {};
  if (!newPassword || String(newPassword).length < 4) {
    return res.status(400).json({ error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' });
  }
  const student = db.prepare('SELECT id, full_name, username, role FROM users WHERE id = ?').get(studentId);
  if (!student || student.role !== 'student') {
    return res.status(404).json({ error: 'Không tìm thấy tài khoản học sinh.' });
  }
  const nextHash = bcrypt.hashSync(String(newPassword), 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(nextHash, studentId);
  res.json({ message: `Đã đặt lại mật khẩu cho học sinh ${student.full_name} (${student.username}).` });
});

router.get('/teachers', (_req, res) => {
  const rows = db
    .prepare("SELECT id, username, full_name, class_name, created_at FROM users WHERE role = 'teacher' ORDER BY id ASC")
    .all();
  res.json({
    teachers: rows.map((r) => ({
      id: r.id,
      username: r.username,
      full_name: r.full_name,
      class_name: r.class_name || 'Tổ Tin học THCS',
      role: 'teacher',
      created_at: r.created_at
    }))
  });
});

router.post('/teachers', (req, res) => {
  const { username, password, full_name, fullName, department, class_name } = req.body || {};
  const cleanUser = String(username || '').trim().toLowerCase();
  const cleanName = String(full_name || fullName || '').trim();
  const cleanDept = String(department || class_name || 'Tổ Tin học THCS').trim();

  if (!cleanUser || cleanUser.length < 3 || !/^[a-z0-9_.-]+$/.test(cleanUser)) {
    return res.status(400).json({ error: 'Tên đăng nhập giáo viên tối thiểu 3 ký tự (chữ không dấu, số, _ . -).' });
  }
  if (!cleanName || cleanName.length < 2) {
    return res.status(400).json({ error: 'Vui lòng nhập đầy đủ Họ và tên giáo viên.' });
  }
  if (!password || String(password).length < 4) {
    return res.status(400).json({ error: 'Mật khẩu khởi tạo phải có ít nhất 4 ký tự.' });
  }
  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(cleanUser);
  if (existing) {
    return res.status(409).json({ error: 'Tên đăng nhập này đã tồn tại.' });
  }
  const hash = bcrypt.hashSync(String(password), 10);
  const ins = db
    .prepare(
      "INSERT INTO users (username, password_hash, full_name, role, grade, class_name, xp, badges) VALUES (?, ?, ?, 'teacher', 9, ?, 0, ?)"
    )
    .run(cleanUser, hash, cleanName, cleanDept, JSON.stringify(['teacher_pro']));
  const created = db
    .prepare('SELECT id, username, full_name, class_name, created_at FROM users WHERE id = ?')
    .get(Number(ins.lastInsertRowid));
  res.status(201).json({
    message: `Đã tạo tài khoản giáo viên ${created.full_name} (@${created.username}).`,
    teacher: { ...created, role: 'teacher' }
  });
});

router.post('/teachers/:id/reset-password', (req, res) => {
  const teacherId = Number(req.params.id);
  const { newPassword } = req.body || {};
  if (!newPassword || String(newPassword).length < 4) {
    return res.status(400).json({ error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' });
  }
  const target = db.prepare('SELECT id, full_name, username, role FROM users WHERE id = ?').get(teacherId);
  if (!target || target.role !== 'teacher') {
    return res.status(404).json({ error: 'Không tìm thấy tài khoản giáo viên.' });
  }
  const nextHash = bcrypt.hashSync(String(newPassword), 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(nextHash, teacherId);
  res.json({ message: `Đã đặt lại mật khẩu cho giáo viên ${target.full_name} (${target.username}).` });
});

router.delete('/teachers/:id', (req, res) => {
  const teacherId = Number(req.params.id);
  if (teacherId === req.user.id) {
    return res.status(400).json({ error: 'Không thể tự xóa tài khoản đang đăng nhập.' });
  }
  const target = db.prepare('SELECT id, username, role FROM users WHERE id = ?').get(teacherId);
  if (!target || target.role !== 'teacher') {
    return res.status(404).json({ error: 'Không tìm thấy tài khoản giáo viên.' });
  }
  if (target.username === 'giaovien') {
    return res.status(400).json({ error: 'Không thể xóa tài khoản giáo viên quản trị gốc (giaovien).' });
  }
  db.prepare('DELETE FROM users WHERE id = ?').run(teacherId);
  res.json({ ok: true, message: `Đã xóa tài khoản giáo viên @${target.username}.` });
});

function computeLocalScratchAnalytics(gradeFilter = 'all') {
  const users = db.prepare("SELECT id, username, full_name, role, grade, class_name, xp, badges FROM users WHERE role = 'student'").all().map((u) => ({
    ...u,
    badges: JSON.parse(u.badges || '[]')
  }));
  const submissions = db.prepare('SELECT id, user_id, exercise_id, score, passed, block_count, created_at FROM submissions').all();
  const lessonProgress = db.prepare('SELECT user_id, lesson_id, completed FROM lesson_progress').all();
  const exercises = db.prepare('SELECT id, slug, title, topic, grade, level FROM exercises').all();
  return computeScratchStudentAnalytics({
    users,
    submissions,
    lessonProgress,
    exercises,
    gradeFilter: gradeFilter || 'all'
  });
}

router.get('/analytics', (req, res) => {
  const analytics = computeLocalScratchAnalytics(req.query.grade || 'all');
  res.json({ analytics });
});

router.post('/ai/generate-problem', async (req, res) => {
  const body = req.body || {};
  const effectiveKey = String(body.apiKey || process.env.GEMINI_API_KEY || '').trim();
  if (!effectiveKey) {
    return res.status(400).json({ error: 'Vui lòng nhập Gemini API Key để tạo bài tập Scratch bằng AI.' });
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
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Lỗi khi gọi Gemini AI soạn bài Scratch.' });
  }
});

router.post('/ai/analyze-students', async (req, res) => {
  const body = req.body || {};
  const effectiveKey = String(body.apiKey || process.env.GEMINI_API_KEY || '').trim();
  if (!effectiveKey) {
    return res.status(400).json({ error: 'Vui lòng nhập Gemini API Key để chạy cố vấn AI.' });
  }
  try {
    const analytics = computeLocalScratchAnalytics(body.grade || 'all');
    const result = await analyzeScratchSelectionWithGemini({
      apiKey: effectiveKey,
      model: body.model || 'gemini-4-hydrogen',
      analytics,
      targetExam: body.targetExam || 'Đội tuyển Tin học trẻ THCS Bảng A/B (Scratch)',
      gradeFilter: body.grade || 'all'
    });
    return res.json({ ...result, analytics });
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Lỗi khi gọi Gemini AI phân tích học sinh.' });
  }
});

export default router;
