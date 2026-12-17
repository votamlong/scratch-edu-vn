import express from 'express';
import db from '../db/database.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', optionalAuth, (req, res) => {
  const { grade, level, module_key } = req.query;
  const conditions = [];
  const params = [];

  if (grade && grade !== 'all') {
    conditions.push('grade = ?');
    params.push(Number(grade));
  }
  if (level && level !== 'all') {
    conditions.push('level = ?');
    params.push(String(level));
  }
  if (module_key && module_key !== 'all') {
    conditions.push('module_key = ?');
    params.push(String(module_key));
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT id, slug, module_key, module_name, title, summary, grade, level, order_index, duration_minutes, exercise_slug
       FROM lessons ${where} ORDER BY order_index ASC`
    )
    .all(...params);

  let progressMap = {};
  if (req.user) {
    const progs = db
      .prepare('SELECT lesson_id, completed, quiz_score, quiz_total FROM lesson_progress WHERE user_id = ?')
      .all(req.user.id);
    for (const p of progs) progressMap[p.lesson_id] = p;
  }

  const lessons = rows.map((l) => ({
    ...l,
    progress: progressMap[l.id] || { completed: 0, quiz_score: 0, quiz_total: 0 }
  }));

  res.json({ lessons });
});

router.get('/:slug', optionalAuth, (req, res) => {
  const row = db.prepare('SELECT * FROM lessons WHERE slug = ?').get(req.params.slug);
  if (!row) {
    return res.status(404).json({ error: 'Không tìm thấy bài học này.' });
  }

  let progress = { completed: 0, quiz_score: 0, quiz_total: 0 };
  if (req.user) {
    const p = db
      .prepare('SELECT completed, quiz_score, quiz_total FROM lesson_progress WHERE user_id = ? AND lesson_id = ?')
      .get(req.user.id, row.id);
    if (p) progress = p;
  }

  res.json({
    lesson: {
      id: row.id,
      slug: row.slug,
      module_key: row.module_key,
      module_name: row.module_name,
      title: row.title,
      summary: row.summary,
      grade: row.grade,
      level: row.level,
      order_index: row.order_index,
      duration_minutes: row.duration_minutes,
      exercise_slug: row.exercise_slug,
      content: JSON.parse(row.content_json),
      quiz: JSON.parse(row.quiz_json),
      progress
    }
  });
});

router.post('/:id/complete', requireAuth, (req, res) => {
  const lessonId = Number(req.params.id);
  const { quiz_score = 0, quiz_total = 0 } = req.body || {};

  const lesson = db.prepare('SELECT id, title FROM lessons WHERE id = ?').get(lessonId);
  if (!lesson) {
    return res.status(404).json({ error: 'Bài học không tồn tại.' });
  }

  const existing = db
    .prepare('SELECT id, completed, quiz_score FROM lesson_progress WHERE user_id = ? AND lesson_id = ?')
    .get(req.user.id, lessonId);

  let earnedXp = 0;
  if (!existing) {
    earnedXp = 30 + Number(quiz_score) * 10;
    db.prepare(
      `INSERT INTO lesson_progress (user_id, lesson_id, completed, quiz_score, quiz_total)
       VALUES (?, ?, 1, ?, ?)`
    ).run(req.user.id, lessonId, Number(quiz_score), Number(quiz_total));
  } else {
    const bestScore = Math.max(existing.quiz_score, Number(quiz_score));
    if (bestScore > existing.quiz_score) {
      earnedXp = (bestScore - existing.quiz_score) * 10;
    }
    db.prepare(
      `UPDATE lesson_progress SET completed = 1, quiz_score = ?, quiz_total = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`
    ).run(bestScore, Number(quiz_total), existing.id);
  }

  if (earnedXp > 0) {
    db.prepare('UPDATE users SET xp = xp + ? WHERE id = ?').run(earnedXp, req.user.id);
  }

  // Ensure first_steps badge
  const currentBadges = new Set(req.user.badges || []);
  currentBadges.add('first_steps');
  db.prepare('UPDATE users SET badges = ? WHERE id = ?').run(JSON.stringify([...currentBadges]), req.user.id);

  const updatedUser = db.prepare('SELECT xp, badges FROM users WHERE id = ?').get(req.user.id);
  res.json({
    ok: true,
    earnedXp,
    xp: updatedUser.xp,
    badges: JSON.parse(updatedUser.badges || '[]')
  });
});

export default router;
