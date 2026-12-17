import jwt from 'jsonwebtoken';
import db from '../db/database.js';

export const JWT_SECRET = process.env.JWT_SECRET || 'scratch-edu-vn-thcs-secret-2026';

export function signToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: 'Vui lòng đăng nhập để tiếp tục.' });
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = db
      .prepare('SELECT id, username, full_name, role, grade, class_name, xp, badges, created_at FROM users WHERE id = ?')
      .get(payload.id);
    if (!user) {
      return res.status(401).json({ error: 'Tài khoản không tồn tại.' });
    }
    user.badges = JSON.parse(user.badges || '[]');
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' });
  }
}

export function optionalAuth(req, _res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return next();
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = db
      .prepare('SELECT id, username, full_name, role, grade, class_name, xp, badges, created_at FROM users WHERE id = ?')
      .get(payload.id);
    if (user) {
      user.badges = JSON.parse(user.badges || '[]');
      req.user = user;
    }
  } catch {
    // ignore invalid optional token
  }
  next();
}

export function requireTeacher(req, res, next) {
  if (!req.user || req.user.role !== 'teacher') {
    return res.status(403).json({ error: 'Chức năng này chỉ dành cho Giáo viên.' });
  }
  next();
}
