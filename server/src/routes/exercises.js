import express from 'express';
import db from '../db/database.js';
import { optionalAuth, requireAuth, requireTeacher } from '../middleware/auth.js';

const router = express.Router();

function awardBadgesForExercise(userBadges, exercise, score) {
  const badges = new Set(userBadges || []);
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

router.get('/', optionalAuth, (req, res) => {
  const { grade, level, topic, module_key } = req.query;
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
  if (topic && topic !== 'all') {
    conditions.push('topic = ?');
    params.push(String(topic));
  }
  if (module_key && module_key !== 'all') {
    conditions.push('module_key = ?');
    params.push(String(module_key));
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT id, slug, title, module_key, module_name, topic, grade, level, description, xp_reward, order_index
       FROM exercises ${where} ORDER BY order_index ASC, id ASC`
    )
    .all(...params);

  let scoreMap = {};
  if (req.user) {
    const subs = db
      .prepare(
        `SELECT exercise_id, MAX(score) as best_score, MAX(passed) as passed, COUNT(*) as attempts
         FROM submissions WHERE user_id = ? GROUP BY exercise_id`
      )
      .all(req.user.id);
    for (const s of subs) scoreMap[s.exercise_id] = s;
  }

  const exercises = rows.map((e) => ({
    ...e,
    userStats: scoreMap[e.id] || { best_score: null, passed: 0, attempts: 0 }
  }));

  res.json({ exercises });
});

router.get('/:slug', optionalAuth, (req, res) => {
  const row = db.prepare('SELECT * FROM exercises WHERE slug = ?').get(req.params.slug);
  if (!row) {
    return res.status(404).json({ error: 'Không tìm thấy bài tập này.' });
  }

  let recentSubmissions = [];
  if (req.user) {
    recentSubmissions = db
      .prepare(
        `SELECT id, score, max_score, passed, block_count, report_json, blocks_json, created_at
         FROM submissions
         WHERE user_id = ? AND exercise_id = ?
         ORDER BY created_at DESC LIMIT 5`
      )
      .all(req.user.id, row.id)
      .map((s) => ({
        ...s,
        report: JSON.parse(s.report_json || '{}')
      }));
  }

  res.json({
    exercise: {
      id: row.id,
      slug: row.slug,
      title: row.title,
      module_key: row.module_key,
      module_name: row.module_name,
      topic: row.topic,
      grade: row.grade,
      level: row.level,
      description: row.description,
      requirements: JSON.parse(row.requirements_json || '[]'),
      hints: JSON.parse(row.hints_json || '[]'),
      starterBlocks: JSON.parse(row.starter_blocks_json || '{}'),
      solutionBlocks: JSON.parse(row.solution_blocks_json || '{}'),
      graderConfig: JSON.parse(row.grader_config_json || '{}'),
      stageConfig: JSON.parse(row.stage_config_json || '{}'),
      xp_reward: row.xp_reward
    },
    recentSubmissions
  });
});

router.post('/:id/submit', requireAuth, (req, res) => {
  const exerciseId = Number(req.params.id);
  const { blocks_json, score, passed, block_count, report } = req.body || {};

  const exercise = db.prepare('SELECT * FROM exercises WHERE id = ?').get(exerciseId);
  if (!exercise) {
    return res.status(404).json({ error: 'Bài tập không tồn tại.' });
  }

  const numericScore = Math.max(0, Math.min(10, Number(score) || 0));
  const isPassed = passed ? 1 : numericScore >= 7 ? 1 : 0;

  const prevBest = db
    .prepare('SELECT MAX(score) as best FROM submissions WHERE user_id = ? AND exercise_id = ?')
    .get(req.user.id, exerciseId)?.best;

  const ins = db
    .prepare(
      `INSERT INTO submissions (user_id, exercise_id, blocks_json, score, max_score, passed, block_count, report_json)
       VALUES (?, ?, ?, ?, 10, ?, ?, ?)`
    )
    .run(
      req.user.id,
      exerciseId,
      typeof blocks_json === 'string' ? blocks_json : JSON.stringify(blocks_json || {}),
      numericScore,
      isPassed,
      Number(block_count) || 0,
      JSON.stringify(report || {})
    );

  // Award XP for improvement
  const prevScore = prevBest == null ? 0 : Number(prevBest);
  let earnedXp = 0;
  if (numericScore > prevScore) {
    earnedXp = Math.round(((numericScore - prevScore) / 10) * exercise.xp_reward);
    if (earnedXp > 0) {
      db.prepare('UPDATE users SET xp = xp + ? WHERE id = ?').run(earnedXp, req.user.id);
    }
  }

  const newBadges = awardBadgesForExercise(req.user.badges, exercise, numericScore);
  db.prepare('UPDATE users SET badges = ? WHERE id = ?').run(JSON.stringify(newBadges), req.user.id);

  const updatedUser = db.prepare('SELECT xp, badges FROM users WHERE id = ?').get(req.user.id);
  res.status(201).json({
    submissionId: ins.lastInsertRowid,
    score: numericScore,
    passed: Boolean(isPassed),
    earnedXp,
    xp: updatedUser.xp,
    badges: JSON.parse(updatedUser.badges || '[]')
  });
});

// Teacher: Create exercise
router.post('/', requireAuth, requireTeacher, (req, res) => {
  const {
    title,
    module_key = 'du-an-thuc-hanh',
    module_name = 'Dự án thực hành & Dự án mẫu',
    topic = 'Vẽ hình',
    grade = 6,
    level = 'co-ban',
    description = '',
    requirements = [],
    hints = [],
    requiredBlocks = ['event_whenflagclicked'],
    maxBlocks = 30,
    xp_reward = 100,
    slug: customSlug,
    starterBlocks,
    solutionBlocks,
    graderConfig: customGraderConfig,
    stageConfig: customStageConfig
  } = req.body || {};

  if (!title || String(title).trim().length < 3) {
    return res.status(400).json({ error: 'Tên bài tập phải có ít nhất 3 ký tự.' });
  }

  const slug =
    customSlug ||
    String(title)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') +
      '-' +
      Date.now().toString(36).slice(-4);

  const defaultStarter = {
    blocks: {
      languageVersion: 0,
      blocks: [{ type: 'event_whenflagclicked', x: 40, y: 40 }]
    }
  };

  const finalStarter = starterBlocks || defaultStarter;
  const finalSolution = solutionBlocks || finalStarter;

  const graderConfig = customGraderConfig || {
    type: 'drawing',
    requiredBlocks,
    maxBlocks: Number(maxBlocks) || 30,
    tests: [
      { id: 'has_drawn', label: 'Có thực hiện lệnh di chuyển hoặc vẽ trên sân khấu', check: 'segmentCountRange', min: 1, max: 1000 }
    ]
  };

  const stageConfig = customStageConfig || {
    costume: 'cat',
    x: 0,
    y: 0,
    direction: 90,
    showGrid: true,
    gameMode: 'none'
  };

  const result = db
    .prepare(
      `INSERT INTO exercises (
        slug, title, module_key, module_name, topic, grade, level, description,
        requirements_json, hints_json, starter_blocks_json, solution_blocks_json,
        grader_config_json, stage_config_json, xp_reward, order_index
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 99)`
    )
    .run(
      slug,
      String(title).trim(),
      module_key,
      module_name,
      topic,
      Number(grade),
      level,
      String(description).trim(),
      JSON.stringify(Array.isArray(requirements) ? requirements : []),
      JSON.stringify(Array.isArray(hints) ? hints : []),
      JSON.stringify(finalStarter),
      JSON.stringify(finalSolution),
      JSON.stringify(graderConfig),
      JSON.stringify(stageConfig),
      Number(xp_reward) || 100
    );

  res.status(201).json({ id: result.lastInsertRowid, slug });
});

// Teacher: Update exercise metadata
router.put('/:id', requireAuth, requireTeacher, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM exercises WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Bài tập không tồn tại.' });
  }

  const {
    title = existing.title,
    topic = existing.topic,
    grade = existing.grade,
    level = existing.level,
    description = existing.description,
    requirements,
    hints,
    xp_reward = existing.xp_reward
  } = req.body || {};

  db.prepare(
    `UPDATE exercises
     SET title = ?, topic = ?, grade = ?, level = ?, description = ?,
         requirements_json = ?, hints_json = ?, xp_reward = ?
     WHERE id = ?`
  ).run(
    String(title).trim(),
    topic,
    Number(grade),
    level,
    String(description).trim(),
    requirements ? JSON.stringify(requirements) : existing.requirements_json,
    hints ? JSON.stringify(hints) : existing.hints_json,
    Number(xp_reward),
    id
  );

  res.json({ ok: true });
});

router.delete('/:id', requireAuth, requireTeacher, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM exercises WHERE id = ?').run(id);
  res.json({ ok: true });
});

export default router;
