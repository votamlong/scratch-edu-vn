import bcrypt from 'bcryptjs';
import db from './database.js';
import { LESSONS_SEED } from './seedLessons.js';
import { EXERCISES_SEED } from './seedExercises.js';

const DRIVE_FOLDER_URL = 'https://drive.google.com/drive/folders/1wPvW5nkPFjqobrxyOBs-pcpSUm7B72of';

const PDF_12_CHAPTERS = [
  { ch: 1, grade: 6, title: 'Chương 1: Giới thiệu Scratch 3.0 & Giao diện lập trình', summary: 'Làm quen sân khấu, nhân vật, phông nền, kho khối lệnh và cách lưu/mở dự án .sb3.' },
  { ch: 2, grade: 6, title: 'Chương 2: Hệ tọa độ & Nhóm lệnh Chuyển động', summary: 'Tọa độ (x, y), hướng di chuyển, trượt mượt (glide), bật lại khi chạm cạnh.' },
  { ch: 3, grade: 6, title: 'Chương 3: Hiển thị, Trang phục & Âm thanh sống động', summary: 'Chuyển đổi trang phục tạo hoạt ảnh, bóng nói/suy nghĩ, hiệu ứng màu sắc và âm thanh.' },
  { ch: 4, grade: 7, title: 'Chương 4: Cấu trúc Vòng lặp & Tối ưu lệnh', summary: 'Lặp lại N lần, Lặp mãi mãi, Lặp cho đến khi và bài tập phân tích vòng lặp.' },
  { ch: 5, grade: 7, title: 'Chương 5: Bút vẽ (Pen) & Vẽ đa giác, hình tròn', summary: 'Công thức góc xoay 360°/n, vẽ tam giác, hình vuông, lục giác, hình tròn.' },
  { ch: 6, grade: 7, title: 'Chương 6: Rẽ nhánh Nếu...Thì & Biểu thức Logic', summary: 'So sánh >, <, =; toán tử logic VÀ, HOẶC, KHÔNG PHẢI và rẽ nhánh lồng nhau.' },
  { ch: 7, grade: 8, title: 'Chương 7: Biến số, Phép toán & Nhập xuất dữ liệu', summary: 'Khai báo biến, gán/tăng giảm giá trị, khối Hỏi & Trả lời, làm ứng dụng đố vui.' },
  { ch: 8, grade: 8, title: 'Chương 8: Cảm biến & Lập trình Game tương tác', summary: 'Điều khiển bàn phím/chuột, phát hiện va chạm, đồng hồ bấm giờ, hệ thống điểm & mạng.' },
  { ch: 9, grade: 8, title: 'Chương 9: Xử lý Chuỗi (String) & Danh sách (List)', summary: 'Thao tác ký tự, độ dài chuỗi, duyệt danh sách, tìm giá trị lớn nhất/nhỏ nhất.' },
  { ch: 10, grade: 9, title: 'Chương 10: Phát tin (Broadcast) & Bản sao (Clone)', summary: 'Điều phối nhiều nhân vật bằng thông điệp, tạo mưa vật rơi/đạn bắn bằng bản sao.' },
  { ch: 11, grade: 9, title: 'Chương 11: Khối của tôi (Hàm có tham số) & Hoa văn nghệ thuật', summary: 'Tạo thủ tục tái sử dụng, đệ quy cơ bản, vẽ hoa văn ngôi sao và vòng tròn lồng nhau.' },
  { ch: 12, grade: 9, title: 'Chương 12: Tuyển tập Đề ôn thi Tin học trẻ THCS có lời giải', summary: 'Tổng hợp dạng bài vẽ hình nâng cao, giải toán số học, xử lý dãy số và trò chơi hoàn chỉnh.' }
];

export function seedDatabase() {
  // 1. Seed Users (idempotent by username)
  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users (username, password_hash, full_name, role, grade, class_name, xp, badges)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const hash123456 = bcrypt.hashSync('123456', 10);

  insertUser.run('giaovien', hash123456, 'Cô Nguyễn Thị Lan', 'teacher', 9, 'Tổ Tin học THCS', 9999, JSON.stringify(['teacher_pro']));
  insertUser.run('hocsinh', hash123456, 'Trần Minh Khang', 'student', 7, '7A1', 240, JSON.stringify(['first_steps', 'pen_artist']));
  insertUser.run('an_lop6', hash123456, 'Lê Bảo An', 'student', 6, '6A2', 130, JSON.stringify(['first_steps']));
  insertUser.run('ha_lop8', hash123456, 'Phạm Thu Hà', 'student', 8, '8A1', 420, JSON.stringify(['first_steps', 'pen_artist', 'game_maker']));
  insertUser.run('duc_lop9', hash123456, 'Nguyễn Hoàng Đức', 'student', 9, '9A1', 680, JSON.stringify(['first_steps', 'pen_artist', 'pattern_master', 'math_warrior', 'tin_hoc_tre']));

  // 2. Seed Lessons
  const upsertLesson = db.prepare(`
    INSERT INTO lessons (slug, module_key, module_name, title, summary, grade, level, order_index, duration_minutes, content_json, quiz_json, exercise_slug)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET
      module_key = excluded.module_key,
      module_name = excluded.module_name,
      title = excluded.title,
      summary = excluded.summary,
      grade = excluded.grade,
      level = excluded.level,
      order_index = excluded.order_index,
      duration_minutes = excluded.duration_minutes,
      content_json = excluded.content_json,
      quiz_json = excluded.quiz_json,
      exercise_slug = excluded.exercise_slug
  `);

  for (const l of LESSONS_SEED) {
    upsertLesson.run(
      l.slug,
      l.module_key,
      l.module_name,
      l.title,
      l.summary,
      l.grade,
      l.level,
      l.order_index,
      l.duration_minutes,
      l.content_json,
      l.quiz_json,
      l.exercise_slug || null
    );
  }

  // 3. Seed Exercises
  const upsertExercise = db.prepare(`
    INSERT INTO exercises (
      slug, title, module_key, module_name, topic, grade, level, description,
      requirements_json, hints_json, starter_blocks_json, solution_blocks_json,
      grader_config_json, stage_config_json, xp_reward, order_index
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET
      title = excluded.title,
      module_key = excluded.module_key,
      module_name = excluded.module_name,
      topic = excluded.topic,
      grade = excluded.grade,
      level = excluded.level,
      description = excluded.description,
      requirements_json = excluded.requirements_json,
      hints_json = excluded.hints_json,
      starter_blocks_json = excluded.starter_blocks_json,
      solution_blocks_json = excluded.solution_blocks_json,
      grader_config_json = excluded.grader_config_json,
      stage_config_json = excluded.stage_config_json,
      xp_reward = excluded.xp_reward,
      order_index = excluded.order_index
  `);

  for (const e of EXERCISES_SEED) {
    upsertExercise.run(
      e.slug,
      e.title,
      e.module_key,
      e.module_name,
      e.topic,
      e.grade,
      e.level,
      e.description,
      e.requirements_json,
      e.hints_json,
      e.starter_blocks_json,
      e.solution_blocks_json,
      e.grader_config_json,
      e.stage_config_json,
      e.xp_reward,
      e.order_index
    );
  }

  // 4. Seed Materials (12 PDF chapters + Drive folder references if table empty)
  const matCount = db.prepare('SELECT COUNT(*) as c FROM materials').get().c;
  if (matCount === 0) {
    const insertMat = db.prepare(`
      INSERT INTO materials (title, folder_key, chapter_number, grade, file_type, file_path, external_url, summary)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const item of PDF_12_CHAPTERS) {
      insertMat.run(
        item.title,
        '08-TAI-LIEU-PDF-12-CHUONG',
        item.ch,
        item.grade,
        'pdf',
        '',
        DRIVE_FOLDER_URL,
        item.summary
      );
    }

    const driveModules = [
      { folder: '01-LAM-QUEN', grade: 6, title: 'Bộ bài giảng LÀM QUEN Scratch 3.0 (Google Drive)', summary: 'Tài liệu mở đầu giao diện, sân khấu, tọa độ. Chép file HTML/PDF/SB3 vào thư mục materials/01-LAM-QUEN.' },
      { folder: '02-KHOI-LENH-CO-BAN', grade: 6, title: 'Bộ tài liệu KHỐI LỆNH CƠ BẢN', summary: 'Chuyển động, Hiển thị, Âm thanh, Sự kiện. Chép file vào materials/02-KHOI-LENH-CO-BAN.' },
      { folder: '03-DIEU-KHIEN-VA-LOGIC', grade: 7, title: 'Bộ tài liệu ĐIỀU KHIỂN VÀ LOGIC', summary: 'Vòng lặp, rẽ nhánh và bài tập Bút vẽ. Chép file vào materials/03-DIEU-KHIEN-VA-LOGIC.' },
      { folder: '04-BIEN-VA-DU-LIEU', grade: 8, title: 'Bộ tài liệu BIẾN VÀ DỮ LIỆU', summary: 'Biến số, Phép toán, Chuỗi và Danh sách. Chép file vào materials/04-BIEN-VA-DU-LIEU.' },
      { folder: '05-MO-RONG-NANG-CAO', grade: 9, title: 'Bộ tài liệu Mở rộng & Nâng cao', summary: 'Broadcast, Clone, Khối của tôi và Đệ quy. Chép file vào materials/05-MO-RONG-NANG-CAO.' },
      { folder: '06-CHUYEN-DE', grade: 9, title: 'Bộ CHUYÊN ĐỀ Vẽ hình, Hoa văn, Giải toán, Game', summary: 'Các chuyên đề ôn luyện học sinh giỏi & Tin học trẻ. Chép file vào materials/06-CHUYEN-DE.' },
      { folder: '07-DU-AN-THUC-HANH', grade: 8, title: 'Kho Dự án thực hành & Dự án mẫu (.sb3)', summary: 'Các file .sb3 mẫu: Vẽ hình tròn, Hoa văn ngôi sao, Hoa văn hoa, Game hứng đồ vật, Né chướng ngại vật, Đố vui toán học.' }
    ];

    for (const m of driveModules) {
      insertMat.run(m.title, m.folder, null, m.grade, 'guide', '', DRIVE_FOLDER_URL, m.summary);
    }
  }

  // 5. Seed Sample Submissions & Lesson Progress (only if submissions table is empty)
  const subCount = db.prepare('SELECT COUNT(*) as c FROM submissions').get().c;
  if (subCount === 0) {
    const getUser = (u) => db.prepare('SELECT id FROM users WHERE username = ?').get(u)?.id;
    const getEx = (s) => db.prepare('SELECT id, solution_blocks_json FROM exercises WHERE slug = ?').get(s);
    const getLes = (s) => db.prepare('SELECT id FROM lessons WHERE slug = ?').get(s)?.id;

    const insertSub = db.prepare(`
      INSERT INTO submissions (user_id, exercise_id, blocks_json, score, max_score, passed, block_count, report_json)
      VALUES (?, ?, ?, ?, 10, ?, ?, ?)
    `);

    const seedSubs = [
      { user: 'hocsinh', slug: 'chao-hoi-va-ve-hinh-vuong', score: 10, passed: 1, blocks: 9 },
      { user: 'hocsinh', slug: 've-hinh-tron', score: 9.0, passed: 1, blocks: 10 },
      { user: 'an_lop6', slug: 'chao-hoi-va-ve-hinh-vuong', score: 8.5, passed: 1, blocks: 11 },
      { user: 'ha_lop8', slug: 'do-vui-toan-hoc', score: 10, passed: 1, blocks: 16 },
      { user: 'ha_lop8', slug: 'game-hung-do-vat', score: 9.5, passed: 1, blocks: 14 },
      { user: 'duc_lop9', slug: 'hoa-van-hoa-vong-tron-long-nhau', score: 10, passed: 1, blocks: 15 },
      { user: 'duc_lop9', slug: 'tong-so-chan-tin-hoc-tre', score: 10, passed: 1, blocks: 13 }
    ];

    for (const s of seedSubs) {
      const uid = getUser(s.user);
      const ex = getEx(s.slug);
      if (uid && ex) {
        insertSub.run(
          uid,
          ex.id,
          ex.solution_blocks_json,
          s.score,
          s.passed,
          s.blocks,
          JSON.stringify({
            summary: 'Bài làm mẫu đã đạt tiêu chuẩn tự động chấm 2 lớp.',
            layer1: [{ label: 'Đủ các khối lệnh bắt buộc', passed: true }],
            layer2: [{ label: 'Tất cả test cases đều Đạt', passed: true }]
          })
        );
      }
    }

    const hocsinhId = getUser('hocsinh');
    const les1 = getLes('lam-quen-scratch-3-va-he-toa-do');
    const les2 = getLes('khoi-lenh-chuyen-dong-hien-thi-am-thanh');
    if (hocsinhId && les1 && les2) {
      const insProg = db.prepare(`
        INSERT OR IGNORE INTO lesson_progress (user_id, lesson_id, completed, quiz_score, quiz_total)
        VALUES (?, ?, 1, ?, ?)
      `);
      insProg.run(hocsinhId, les1, 3, 3);
      insProg.run(hocsinhId, les2, 2, 2);
    }
  }
}
