import express from 'express';
import bcrypt from 'bcryptjs';
import db from '../db/database.js';
import { requireAuth, signToken } from '../middleware/auth.js';

const router = express.Router();

export const BADGE_CATALOG = {
  first_steps: { id: 'first_steps', name: 'Bước đầu Scratch', icon: '🚀', desc: 'Hoàn thành bài học hoặc bài tập đầu tiên' },
  pen_artist: { id: 'pen_artist', name: 'Họa sĩ Bút vẽ', icon: '🎨', desc: 'Đạt điểm tốt bài tập vẽ hình bằng Bút vẽ' },
  pattern_master: { id: 'pattern_master', name: 'Bậc thầy Hoa văn', icon: '✨', desc: 'Chinh phục hoa văn ngôi sao hoặc vòng tròn lồng nhau' },
  math_warrior: { id: 'math_warrior', name: 'Chiến binh Toán học', icon: '🧮', desc: 'Hoàn thành xuất sắc bài Đố vui hoặc Giải toán' },
  game_maker: { id: 'game_maker', name: 'Nhà làm Game nhí', icon: '🎮', desc: 'Xây dựng thành công dự án Game tương tác' },
  tin_hoc_tre: { id: 'tin_hoc_tre', name: 'Cao thủ Tin học trẻ', icon: '🏆', desc: 'Chinh phục bài ôn thi Tin học trẻ nâng cao' },
  teacher_pro: { id: 'teacher_pro', name: 'Giáo viên Tin học', icon: '👩‍🏫', desc: 'Quản trị viên lớp học Scratch THCS' }
};

router.post('/register', (req, res) => {
  const { username, password, full_name, grade, class_name } = req.body || {};

  const cleanUser = String(username || '').trim().toLowerCase();
  const cleanName = String(full_name || '').trim();
  const numGrade = Number(grade) || 6;

  if (!cleanUser || cleanUser.length < 3 || !/^[a-z0-9_.-]+$/.test(cleanUser)) {
    return res.status(400).json({ error: 'Tên đăng nhập tối thiểu 3 ký tự (chỉ gồm chữ cái không dấu, số, dấu gạch dưới).' });
  }
  if (!password || String(password).length < 6) {
    return res.status(400).json({ error: 'Mật khẩu phải có ít nhất 6 ký tự.' });
  }
  if (!cleanName || cleanName.length < 2) {
    return res.status(400).json({ error: 'Vui lòng nhập đầy đủ Họ và tên.' });
  }
  if (![6, 7, 8, 9].includes(numGrade)) {
    return res.status(400).json({ error: 'Khối lớp phải là 6, 7, 8 hoặc 9.' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(cleanUser);
  if (existing) {
    return res.status(409).json({ error: 'Tên đăng nhập này đã có người sử dụng. Hãy chọn tên khác!' });
  }

  const passwordHash = bcrypt.hashSync(String(password), 10);
  const result = db
    .prepare(
      `INSERT INTO users (username, password_hash, full_name, role, grade, class_name, xp, badges)
       VALUES (?, ?, ?, 'student', ?, ?, 20, ?)`
    )
    .run(cleanUser, passwordHash, cleanName, numGrade, String(class_name || `${numGrade}A1`).trim(), JSON.stringify(['first_steps']));

  const user = db
    .prepare('SELECT id, username, full_name, role, grade, class_name, xp, badges, created_at FROM users WHERE id = ?')
    .get(result.lastInsertRowid);
  user.badges = JSON.parse(user.badges || '[]');

  const token = signToken(user);
  res.status(201).json({ token, user, badgeCatalog: BADGE_CATALOG });
});

router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  const cleanUser = String(username || '').trim().toLowerCase();
  if (!cleanUser || !password) {
    return res.status(400).json({ error: 'Vui lòng nhập tên đăng nhập và mật khẩu.' });
  }

  const row = db.prepare('SELECT * FROM users WHERE username = ?').get(cleanUser);
  if (!row || !bcrypt.compareSync(String(password), row.password_hash)) {
    return res.status(401).json({ error: 'Sai tên đăng nhập hoặc mật khẩu.' });
  }

  const user = {
    id: row.id,
    username: row.username,
    full_name: row.full_name,
    role: row.role,
    grade: row.grade,
    class_name: row.class_name,
    xp: row.xp,
    badges: JSON.parse(row.badges || '[]'),
    created_at: row.created_at
  };

  const token = signToken(user);
  res.json({ token, user, badgeCatalog: BADGE_CATALOG });
});

router.get('/me', requireAuth, (req, res) => {
  const lessonProgress = db
    .prepare(
      `SELECT lp.lesson_id, l.slug, l.title, lp.completed, lp.quiz_score, lp.quiz_total, lp.updated_at
       FROM lesson_progress lp JOIN lessons l ON l.id = lp.lesson_id
       WHERE lp.user_id = ?`
    )
    .all(req.user.id);

  const submissions = db
    .prepare(
      `SELECT s.id, s.exercise_id, e.slug as exercise_slug, e.title as exercise_title, e.grade, e.topic,
              s.score, s.max_score, s.passed, s.block_count, s.created_at
       FROM submissions s JOIN exercises e ON e.id = s.exercise_id
       WHERE s.user_id = ?
       ORDER BY s.created_at DESC
       LIMIT 30`
    )
    .all(req.user.id);

  const bestScores = db
    .prepare(
      `SELECT exercise_id, MAX(score) as best_score, MAX(passed) as passed, COUNT(*) as attempts
       FROM submissions
       WHERE user_id = ?
       GROUP BY exercise_id`
    )
    .all(req.user.id);

  res.json({
    user: req.user,
    badgeCatalog: BADGE_CATALOG,
    lessonProgress,
    submissions,
    bestScores
  });
});

router.post('/change-password', requireAuth, (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.' });
  }
  if (String(newPassword).length < 4) {
    return res.status(400).json({ error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' });
  }
  const row = db.prepare('SELECT id, password_hash FROM users WHERE id = ?').get(req.user.id);
  if (!row) return res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
  if (!bcrypt.compareSync(String(currentPassword), row.password_hash)) {
    return res.status(401).json({ error: 'Mật khẩu hiện tại không đúng.' });
  }
  const nextHash = bcrypt.hashSync(String(newPassword), 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(nextHash, req.user.id);
  res.json({ message: 'Đã đổi mật khẩu thành công!' });
});

export default router;
