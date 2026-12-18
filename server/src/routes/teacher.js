import express from 'express';
import bcrypt from 'bcryptjs';
import db from '../db/database.js';
import { requireAuth, requireTeacher } from '../middleware/auth.js';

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

export default router;
