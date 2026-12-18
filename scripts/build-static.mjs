import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const MATERIALS_DIR = path.join(ROOT, 'materials');
const PUBLIC_DIR = path.join(ROOT, 'client', 'public');
const PUBLIC_MATERIALS = path.join(PUBLIC_DIR, 'materials');

const DRIVE_FOLDERS = [
  { key: '01-LAM-QUEN', label: '1. LÀM QUEN', grade: 6 },
  { key: '02-KHOI-LENH-CO-BAN', label: '2. KHỐI LỆNH CƠ BẢN', grade: 6 },
  { key: '03-DIEU-KHIEN-VA-LOGIC', label: '3. ĐIỀU KHIỂN VÀ LOGIC', grade: 7 },
  { key: '04-BIEN-VA-DU-LIEU', label: '4. BIẾN VÀ DỮ LIỆU', grade: 8 },
  { key: '05-MO-RONG-NANG-CAO', label: '5. Mở rộng & Nâng cao', grade: 9 },
  { key: '06-CHUYEN-DE', label: '6. CHUYÊN ĐỀ', grade: 9 },
  { key: '07-DU-AN-THUC-HANH', label: '7. Dự án thực hành & Dự án mẫu', grade: 8 },
  { key: '08-TAI-LIEU-PDF-12-CHUONG', label: '8. Tài liệu PDF 12 chương', grade: 6 }
];

const SUPPORTED_EXTS = new Set(['pdf', 'html', 'htm', 'sb3', 'json', 'png', 'jpg', 'jpeg', 'docx', 'pptx', 'txt']);

function buildMaterialsManifest() {
  fs.mkdirSync(PUBLIC_MATERIALS, { recursive: true });
  const diskMaterials = [];

  for (const folder of DRIVE_FOLDERS) {
    const srcDir = path.join(MATERIALS_DIR, folder.key);
    if (!fs.existsSync(srcDir)) continue;
    const dstDir = path.join(PUBLIC_MATERIALS, folder.key);
    fs.mkdirSync(dstDir, { recursive: true });

    for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
      if (!entry.isFile() || entry.name.startsWith('.')) continue;
      const ext = path.extname(entry.name).toLowerCase().replace('.', '');
      if (!SUPPORTED_EXTS.has(ext)) continue;

      fs.copyFileSync(path.join(srcDir, entry.name), path.join(dstDir, entry.name));
      diskMaterials.push({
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

  fs.writeFileSync(
    path.join(PUBLIC_DIR, 'materials-manifest.json'),
    JSON.stringify(diskMaterials, null, 2),
    'utf8'
  );
  console.log(`[ScratchEdu Build] Đã đồng bộ ${diskMaterials.length} học liệu vào client/public/materials-manifest.json`);
}

buildMaterialsManifest();

if (!fs.existsSync(path.join(ROOT, 'client', 'node_modules'))) {
  execSync('npm --prefix client install', { cwd: ROOT, stdio: 'inherit' });
}
execSync('npm --prefix client run build', { cwd: ROOT, stdio: 'inherit' });
