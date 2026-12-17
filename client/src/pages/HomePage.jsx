import React from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Blocks,
  Trophy,
  CheckCircle2,
  ArrowRight,
  FolderOpen,
  Sparkles,
  Play
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const GRADE_ROADMAP = [
  {
    grade: 6,
    color: '#4C97FF',
    bg: 'bg-blue-50 border-blue-200',
    badge: 'Cơ bản',
    title: 'Tin học Lớp 6',
    desc: 'Làm quen giao diện Scratch 3.0, nhân vật, sân khấu, tọa độ (x, y), Chuyển động – Hiển thị – Âm thanh và thuật toán tuần tự.'
  },
  {
    grade: 7,
    color: '#0FBD8C',
    bg: 'bg-emerald-50 border-emerald-200',
    badge: 'Cơ bản → Khá',
    title: 'Tin học Lớp 7',
    desc: 'Cấu trúc rẽ nhánh (Nếu... thì...), vòng lặp (Lặp lại N lần, Mãi mãi), Bút vẽ hình học, hình tròn và hoa văn ngôi sao.'
  },
  {
    grade: 8,
    color: '#FF8C1A',
    bg: 'bg-orange-50 border-orange-200',
    badge: 'Khá → Nâng cao',
    title: 'Tin học Lớp 8',
    desc: 'Biến số, phép toán, chuỗi, danh sách (List), cảm biến bàn phím/va chạm, đố vui toán học và dự án Game tương tác.'
  },
  {
    grade: 9,
    color: '#FF6680',
    bg: 'bg-rose-50 border-rose-200',
    badge: 'Nâng cao – Ôn thi',
    title: 'Lớp 9 & Tin học trẻ',
    desc: 'Khối của tôi (Hàm có tham số), lặp lồng nhau, hoa văn vòng tròn lồng nhau, giải toán số học và luyện đề Tin học trẻ.'
  }
];

const DRIVE_MODULES = [
  { key: 'lam-quen', num: '01', name: 'LÀM QUEN', color: '#4C97FF', desc: 'Sân khấu 4:3, tọa độ, nhân vật' },
  { key: 'khoi-lenh-co-ban', num: '02', name: 'KHỐI LỆNH CƠ BẢN', color: '#9966FF', desc: 'Chuyển động, Hiển thị, Âm thanh' },
  { key: 'dieu-khien-logic', num: '03', name: 'ĐIỀU KHIỂN VÀ LOGIC', color: '#FFAB19', desc: 'Rẽ nhánh Nếu...Thì, Vòng lặp, Bút vẽ' },
  { key: 'bien-du-lieu', num: '04', name: 'BIẾN VÀ DỮ LIỆU', color: '#FF8C1A', desc: 'Biến số, Chuỗi, Danh sách, Cảm biến' },
  { key: 'mo-rong-nang-cao', num: '05', name: 'Mở rộng & Nâng cao', color: '#FF6680', desc: 'Phát tin, Bản sao, Khối của tôi' },
  { key: 'chuyen-de', num: '06', name: 'CHUYÊN ĐỀ', color: '#0FBD8C', desc: 'Vẽ hình, Hoa văn, Giải toán, Tin học trẻ' },
  { key: 'du-an-thuc-hanh', num: '07', name: 'Dự án thực hành', color: '#5CB1D6', desc: '6+ dự án mẫu có tự chấm điểm' },
  { key: 'tai-lieu-12-chuong', num: '08', name: 'Tài liệu PDF 12 chương', color: '#59C059', desc: 'Thư viện giáo trình & tra cứu PDF', to: '/tai-lieu' }
];

const FEATURED_PROJECTS = [
  { slug: 've-hinh-tron', title: 'Vẽ hình tròn đều', grade: 'Lớp 7', topic: 'Vẽ hình', color: '#0FBD8C' },
  { slug: 'hoa-van-ngoi-sao', title: 'Hoa văn ngôi sao', grade: 'Lớp 7', topic: 'Hoa văn', color: '#FFBF00' },
  { slug: 'hoa-van-hoa-vong-tron-long-nhau', title: 'Hoa văn hoa (Vòng tròn lồng nhau)', grade: 'Lớp 9', topic: 'Khối của tôi', color: '#FF6680' },
  { slug: 'do-vui-toan-hoc', title: 'Đố vui toán học', grade: 'Lớp 8', topic: 'Giải toán', color: '#9966FF' },
  { slug: 'game-hung-do-vat', title: 'Game hứng đồ vật', grade: 'Lớp 8', topic: 'Game', color: '#FF8C1A' },
  { slug: 'ne-chuong-ngai-vat', title: 'Né chướng ngại vật', grade: 'Lớp 8', topic: 'Game', color: '#4C97FF' }
];

const COLOR_PALETTE = [
  { name: 'Chuyển động', hex: '#4C97FF' },
  { name: 'Hiển thị', hex: '#9966FF' },
  { name: 'Âm thanh', hex: '#CF63CF' },
  { name: 'Sự kiện', hex: '#FFBF00' },
  { name: 'Điều khiển', hex: '#FFAB19' },
  { name: 'Cảm biến', hex: '#5CB1D6' },
  { name: 'Phép toán', hex: '#59C059' },
  { name: 'Biến số', hex: '#FF8C1A' },
  { name: 'Khối của tôi', hex: '#FF6680' },
  { name: 'Bút vẽ', hex: '#0FBD8C' }
];

export default function HomePage() {
  const { user } = useAuth();

  return (
    <div className="space-y-12 pb-16">
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#4C97FF] via-[#5E7CE2] to-[#9966FF] text-white">
        <div className="max-w-7xl mx-auto px-4 py-14 md:py-18 grid md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur px-3.5 py-1.5 rounded-full text-xs font-bold tracking-wide">
              <Sparkles className="w-4 h-4 text-[#FFE066]" />
              Nền tảng Tin học THCS — Lớp 6, 7, 8, 9 & Ôn thi Tin học trẻ
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold leading-tight">
              Học Scratch từ A–Z &amp; Thực hành <span className="text-[#FFE066]">Tự động chấm bài</span>
            </h1>
            <p className="text-white/90 text-base sm:text-lg max-w-2xl leading-relaxed">
              Kéo thả khối lệnh chuẩn màu Scratch 3.0 ngay trên trình duyệt, chạy thử từng bước trên sân khấu 4:3,
              và nhận phản hồi tự chấm điểm 2 lớp chi tiết trong tích tắc!
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/ly-thuyet"
                className="inline-flex items-center gap-2 bg-[#FFBF00] hover:bg-amber-400 text-slate-900 font-bold px-6 py-3 rounded-2xl shadow-lg transition"
              >
                <BookOpen className="w-5 h-5" />
                Bắt đầu học Lý thuyết A–Z
              </Link>
              <Link
                to="/thuc-hanh"
                className="inline-flex items-center gap-2 bg-white hover:bg-slate-100 text-[#4C97FF] font-bold px-6 py-3 rounded-2xl shadow-lg transition"
              >
                <Blocks className="w-5 h-5" />
                Sân chơi Kéo thả &amp; Tự chấm
              </Link>
              {!user && (
                <Link
                  to="/dang-nhap"
                  className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 text-white font-semibold px-5 py-3 rounded-2xl border border-white/30 transition"
                >
                  Đăng nhập thử ngay
                </Link>
              )}
            </div>
          </div>

          {/* Scratch 3.0 Visual Block Stack Mockup */}
          <div className="md:col-span-5">
            <div className="bg-white/12 backdrop-blur-md border border-white/25 rounded-3xl p-5 shadow-2xl space-y-2.5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-white/80">
                  Khối lệnh chuẩn Scratch 3.0
                </span>
                <span className="inline-flex items-center gap-1 bg-emerald-400 text-slate-900 text-xs font-bold px-2.5 py-0.5 rounded-full">
                  <Play className="w-3 h-3 fill-current" /> 10/10 Tự chấm
                </span>
              </div>
              <div className="space-y-1.5 text-sm font-bold text-white select-none">
                <div className="bg-[#FFBF00] text-slate-900 px-4 py-2 rounded-t-2xl rounded-b-lg shadow inline-block">
                  ⚑ khi bấm vào cờ xanh
                </div>
                <div className="bg-[#0FBD8C] px-4 py-2 rounded-lg shadow w-fit">đặt bút (bắt đầu vẽ)</div>
                <div className="bg-[#FFAB19] px-4 py-2 rounded-lg shadow space-y-1.5">
                  <div>lặp lại <span className="bg-white text-slate-900 px-2 py-0.5 rounded-full text-xs">36</span> lần</div>
                  <div className="pl-4 space-y-1.5">
                    <div className="bg-[#4C97FF] px-3 py-1.5 rounded-lg shadow-sm w-fit">
                      di chuyển <span className="bg-white text-slate-900 px-2 rounded-full text-xs">10</span> bước
                    </div>
                    <div className="bg-[#4C97FF] px-3 py-1.5 rounded-lg shadow-sm w-fit">
                      xoay phải ↻ <span className="bg-white text-slate-900 px-2 rounded-full text-xs">10</span> độ
                    </div>
                  </div>
                </div>
                <div className="bg-[#9966FF] px-4 py-2 rounded-lg shadow w-fit">
                  nói <span className="bg-white text-slate-900 px-2 py-0.5 rounded-full text-xs">Vẽ xong hình tròn rồi!</span>
                </div>
              </div>
              {/* 10 Color Palette Pills */}
              <div className="pt-3 flex flex-wrap gap-1.5">
                {COLOR_PALETTE.map((c) => (
                  <span
                    key={c.name}
                    className="inline-flex items-center gap-1 bg-white/95 text-slate-700 text-[11px] font-semibold px-2 py-0.5 rounded-full"
                  >
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.hex }} />
                    {c.name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Grade 6-9 Roadmap */}
      <section className="max-w-7xl mx-auto px-4 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Lộ trình Tin học THCS (Lớp 6 → Lớp 9)
            </h2>
            <p className="text-slate-600 text-sm">
              Chọn đúng khối lớp của em để học bài bản từ Cơ bản đến Nâng cao – Ôn thi Tin học trẻ.
            </p>
          </div>
          <Link to="/ly-thuyet" className="text-sm font-bold text-[#4C97FF] hover:underline flex items-center gap-1">
            Xem tất cả bài học <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {GRADE_ROADMAP.map((g) => (
            <Link
              key={g.grade}
              to={`/ly-thuyet?grade=${g.grade}`}
              className={`group rounded-2xl border-2 p-5 transition hover:-translate-y-1 hover:shadow-lg ${g.bg}`}
            >
              <div className="flex items-center justify-between mb-3">
                <span
                  className="text-white font-display font-bold text-sm px-3 py-1 rounded-full shadow-sm"
                  style={{ backgroundColor: g.color }}
                >
                  Khối {g.grade}
                </span>
                <span className="text-xs font-bold text-slate-500">{g.badge}</span>
              </div>
              <h3 className="font-display text-xl font-bold text-slate-900 mb-2 group-hover:text-[#4C97FF] transition">
                {g.title}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">{g.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* 8-Module Drive Curriculum Structure */}
      <section className="max-w-7xl mx-auto px-4 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              8 Chuyên mục bám sát Kho tài liệu Scratch
            </h2>
            <p className="text-slate-600 text-sm">
              Tổ chức chuẩn theo từng thư mục học liệu, sẵn sàng tra cứu và nạp thêm tài liệu HTML / PDF / SB3.
            </p>
          </div>
          <Link to="/tai-lieu" className="text-sm font-bold text-[#0FBD8C] hover:underline flex items-center gap-1">
            <FolderOpen className="w-4 h-4" /> Mở Kho tài liệu 12 chương
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {DRIVE_MODULES.map((m) => (
            <Link
              key={m.key}
              to={m.to || `/ly-thuyet?module=${m.key}`}
              className="bg-white rounded-2xl border border-slate-200 hover:border-[#4C97FF] p-4 shadow-sm hover:shadow-md transition flex items-start gap-3"
            >
              <div
                className="w-10 h-10 rounded-xl text-white font-display font-bold flex items-center justify-center shrink-0 shadow-sm"
                style={{ backgroundColor: m.color }}
              >
                {m.num}
              </div>
              <div className="min-w-0">
                <div className="font-display font-bold text-slate-900 text-base truncate">{m.name}</div>
                <div className="text-xs text-slate-500 mt-0.5">{m.desc}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Auto-Graded Projects */}
      <section className="max-w-7xl mx-auto px-4 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2">
              <Trophy className="w-7 h-7 text-[#FFBF00]" />
              Dự án thực hành mẫu có Tự động chấm bài
            </h2>
            <p className="text-slate-600 text-sm">
              Kéo thả trực tiếp trên trình duyệt, bấm Cờ Xanh chạy thử và bấm Nộp bài để nhận điểm thang 10 ngay lập tức.
            </p>
          </div>
          <Link to="/thuc-hanh" className="text-sm font-bold text-[#4C97FF] hover:underline flex items-center gap-1">
            Xem toàn bộ bài tập <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURED_PROJECTS.map((p) => (
            <Link
              key={p.slug}
              to={`/thuc-hanh/${p.slug}`}
              className="group bg-white rounded-2xl border border-slate-200 hover:border-[#4C97FF] p-5 shadow-sm hover:shadow-lg transition flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span
                    className="text-white text-xs font-bold px-2.5 py-1 rounded-full"
                    style={{ backgroundColor: p.color }}
                  >
                    {p.topic}
                  </span>
                  <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
                    {p.grade}
                  </span>
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900 group-hover:text-[#4C97FF] transition">
                  {p.title}
                </h3>
              </div>
              <div className="flex items-center justify-between text-xs font-bold text-emerald-600 pt-2 border-t border-slate-100">
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> Tự chấm 2 lớp + Gợi ý
                </span>
                <span className="text-[#4C97FF] group-hover:translate-x-1 transition">Làm bài →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
