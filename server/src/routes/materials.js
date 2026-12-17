import express from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import db from '../db/database.js';
import { requireAuth, requireTeacher } from '../middleware/auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MATERIALS_ROOT = path.resolve(__dirname, '../../../materials');

export const DRIVE_FOLDERS = [
  { key: '01-LAM-QUEN', label: '1. LÀM QUEN', grade: 6 },
  { key: '02-KHOI-LENH-CO-BAN', label: '2. KHỐI LỆNH CƠ BẢN', grade: 6 },
  { key: '03-DIEU-KHIEN-VA-LOGIC', label: '3. ĐIỀU KHIỂN VÀ LOGIC', grade: 7 },
  { key: '04-BIEN-VA-DU-LIEU', label: '4. BIẾN VÀ DỮ LIỆU', grade: 8 },
  { key: '05-MO-RONG-NANG-CAO', label: '5. Mở rộng & Nâng cao', grade: 9 },
  { key: '06-CHUYEN-DE', label: '6. CHUYÊN ĐỀ', grade: 9 },
  { key: '07-DU-AN-THUC-HANH', label: '7. Dự án thực hành & Dự án mẫu', grade: 8 },
  { key: '08-TAI-LIEU-PDF-12-CHUONG', label: '8. Tài liệu PDF 12 chương', grade: 6 }
];

const VALID_FOLDER_KEYS = new Set(DRIVE_FOLDERS.map((f) => f.key));

const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    const folderKey = VALID_FOLDER_KEYS.has(req.body?.folder_key)
      ? req.body.folder_key
      : '08-TAI-LIEU-PDF-12-CHUONG';
    const targetDir = path.join(MATERIALS_ROOT, folderKey);
    fs.mkdirSync(targetDir, { recursive: true });
    cb(null, targetDir);
  },
  filename: (_req, file, cb) => {
    const safeName = Buffer.from(file.originalname, 'latin1')
      .toString('utf8')
      .replace(/[<>:"/\\|?*]/g, '_');
    cb(null, `${Date.now()}-${safeName}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }
});

const router = express.Router();

function scanDiskMaterials() {
  const diskFiles = [];
  for (const folder of DRIVE_FOLDERS) {
    const dir = path.join(MATERIALS_ROOT, folder.key);
    if (!fs.existsSync(dir)) continue;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isFile() || entry.name.startsWith('.')) continue;
      const ext = path.extname(entry.name).toLowerCase().replace('.', '');
      if (!['pdf', 'html', 'htm', 'sb3', 'json', 'png', 'jpg', 'jpeg', 'docx', 'pptx', 'txt'].includes(ext)) {
        continue;
      }
      diskFiles.push({
        id: `disk:${folder.key}/${entry.name}`,
        title: entry.name.replace(/^\d{13}-/, ''),
        folder_key: folder.key,
        chapter_number: null,
        grade: folder.grade,
        file_type: ext === 'htm' ? 'html' : ext,
        file_path: `/materials/${folder.key}/${encodeURIComponent(entry.name)}`,
        external_url: '',
        summary: `Tệp cục bộ trong thư mục materials/${folder.key}`,
        from_disk: true
      });
    }
  }
  return diskFiles;
}

router.get('/', (req, res) => {
  const { folder_key } = req.query;
  const dbRows = folder_key && folder_key !== 'all'
    ? db.prepare('SELECT * FROM materials WHERE folder_key = ? ORDER BY chapter_number ASC, id ASC').all(String(folder_key))
    : db.prepare('SELECT * FROM materials ORDER BY folder_key ASC, chapter_number ASC, id ASC').all();

  const knownPaths = new Set(dbRows.map((r) => r.file_path).filter(Boolean));
  const diskFiles = scanDiskMaterials().filter(
    (f) => !knownPaths.has(f.file_path) && (!folder_key || folder_key === 'all' || f.folder_key === folder_key)
  );

  res.json({
    folders: DRIVE_FOLDERS,
    materials: [...dbRows, ...diskFiles]
  });
});

router.post('/upload', requireAuth, requireTeacher, upload.single('file'), (req, res) => {
  const {
    title,
    folder_key = '08-TAI-LIEU-PDF-12-CHUONG',
    chapter_number = null,
    grade = 6,
    summary = '',
    external_url = ''
  } = req.body || {};

  const validFolder = VALID_FOLDER_KEYS.has(folder_key) ? folder_key : '08-TAI-LIEU-PDF-12-CHUONG';
  const file = req.file;

  if (!file && !external_url) {
    return res.status(400).json({ error: 'Vui lòng chọn file tải lên hoặc nhập liên kết Google Drive.' });
  }

  const ext = file ? path.extname(file.filename).toLowerCase().replace('.', '') : 'guide';
  const filePath = file ? `/materials/${validFolder}/${encodeURIComponent(file.filename)}` : '';
  const finalTitle =
    String(title || '').trim() ||
    (file ? file.filename.replace(/^\d{13}-/, '') : 'Tài liệu Scratch mới');

  // If teacher attaches a PDF to an existing chapter 1..12, update that chapter row directly!
  const chNum = chapter_number ? Number(chapter_number) : null;
  if (validFolder === '08-TAI-LIEU-PDF-12-CHUONG' && chNum >= 1 && chNum <= 12) {
    const existingCh = db
      .prepare('SELECT id FROM materials WHERE folder_key = ? AND chapter_number = ?')
      .get(validFolder, chNum);
    if (existingCh) {
      db.prepare(
        `UPDATE materials SET title = ?, file_type = ?, file_path = ?, external_url = COALESCE(NULLIF(?, ''), external_url),
         summary = COALESCE(NULLIF(?, ''), summary), uploaded_by = ? WHERE id = ?`
      ).run(finalTitle, ext === 'htm' ? 'html' : ext, filePath, external_url, summary, req.user.id, existingCh.id);
      return res.json({ ok: true, id: existingCh.id, file_path: filePath, updatedChapter: chNum });
    }
  }

  const ins = db
    .prepare(
      `INSERT INTO materials (title, folder_key, chapter_number, grade, file_type, file_path, external_url, summary, uploaded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      finalTitle,
      validFolder,
      chNum,
      Number(grade) || 6,
      ext === 'htm' ? 'html' : ext,
      filePath,
      String(external_url || '').trim(),
      String(summary || '').trim(),
      req.user.id
    );

  res.status(201).json({ ok: true, id: ins.lastInsertRowid, file_path: filePath });
});

router.delete('/:id', requireAuth, requireTeacher, (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare('SELECT * FROM materials WHERE id = ?').get(id);
  if (!row) return res.status(404).json({ error: 'Không tìm thấy tài liệu.' });
  db.prepare('DELETE FROM materials WHERE id = ?').run(id);
  res.json({ ok: true });
});

export default router;
