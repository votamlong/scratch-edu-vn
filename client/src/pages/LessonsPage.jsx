import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, CheckCircle2, Clock, Filter, ArrowRight } from 'lucide-react';
import { apiRequest } from '../api/client.js';

const LEVEL_MAP = {
  'co-ban': { label: 'Cơ bản', cls: 'bg-emerald-100 text-emerald-700' },
  kha: { label: 'Khá', cls: 'bg-amber-100 text-amber-800' },
  'nang-cao': { label: 'Nâng cao – Ôn thi', cls: 'bg-rose-100 text-rose-700' }
};

const MODULES = [
  { key: 'all', label: 'Tất cả chuyên mục' },
  { key: 'lam-quen', label: '1. LÀM QUEN' },
  { key: 'khoi-lenh-co-ban', label: '2. KHỐI LỆNH CƠ BẢN' },
  { key: 'dieu-khien-logic', label: '3. ĐIỀU KHIỂN VÀ LOGIC' },
  { key: 'bien-du-lieu', label: '4. BIẾN VÀ DỮ LIỆU' },
  { key: 'mo-rong-nang-cao', label: '5. Mở rộng & Nâng cao' },
  { key: 'chuyen-de', label: '6. CHUYÊN ĐỀ' },
  { key: 'du-an-thuc-hanh', label: '7. Dự án thực hành' }
];

export default function LessonsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [grade, setGrade] = useState(searchParams.get('grade') || 'all');
  const [level, setLevel] = useState('all');
  const [moduleKey, setModuleKey] = useState(searchParams.get('module') || 'all');
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = new URLSearchParams();
    if (grade !== 'all') q.set('grade', grade);
    if (level !== 'all') q.set('level', level);
    if (moduleKey !== 'all') q.set('module_key', moduleKey);

    setLoading(true);
    apiRequest(`/api/lessons?${q.toString()}`)
      .then((d) => setLessons(d.lessons || []))
      .finally(() => setLoading(false));
  }, [grade, level, moduleKey]);

  const selectGrade = (g) => {
    setGrade(g);
    const next = new URLSearchParams(searchParams);
    if (g === 'all') next.delete('grade');
    else next.set('grade', g);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-8 h-8 text-[#4C97FF]" />
              Lộ trình Học Lý thuyết Scratch A–Z
            </h1>
            <p className="text-slate-600 text-sm mt-1">
              Mỗi bài học đều có minh họa khối lệnh chuẩn Scratch 3.0, bảng chạy tay từng bước và trắc nghiệm nhanh tích điểm XP.
            </p>
          </div>
          <Link
            to="/tai-lieu"
            className="shrink-0 bg-[#0FBD8C] hover:bg-emerald-600 text-white font-bold text-sm px-4 py-2.5 rounded-xl shadow-sm transition text-center"
          >
            📚 Xem Tài liệu PDF 12 chương
          </Link>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
            <Filter className="w-4 h-4" /> Khối lớp:
          </div>
          {['all', '6', '7', '8', '9'].map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => selectGrade(g)}
              className={`px-3.5 py-1.5 rounded-xl text-sm font-bold transition ${
                grade === g
                  ? 'bg-[#4C97FF] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {g === 'all' ? 'Tất cả' : `Lớp ${g}`}
            </button>
          ))}

          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700"
          >
            <option value="all">Mọi cấp độ</option>
            <option value="co-ban">Cơ bản</option>
            <option value="kha">Khá</option>
            <option value="nang-cao">Nâng cao – Ôn thi</option>
          </select>

          <select
            value={moduleKey}
            onChange={(e) => setModuleKey(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700"
          >
            {MODULES.map((m) => (
              <option key={m.key} value={m.key}>{m.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Lessons List */}
      {loading ? (
        <div className="text-center py-16 text-slate-500 font-medium">Đang tải danh sách bài học...</div>
      ) : lessons.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-slate-200 text-slate-500">
          Không tìm thấy bài học phù hợp với bộ lọc hiện tại. Hãy thử chọn "Tất cả".
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {lessons.map((lesson) => {
            const lvl = LEVEL_MAP[lesson.level] || LEVEL_MAP['co-ban'];
            const done = Boolean(lesson.progress?.completed);
            return (
              <Link
                key={lesson.id}
                to={`/ly-thuyet/${lesson.slug}`}
                className="group bg-white rounded-2xl border-2 border-slate-200 hover:border-[#4C97FF] p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold bg-blue-100 text-blue-700 px-2.5 py-0.5 rounded-full">
                      Lớp {lesson.grade}
                    </span>
                    <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${lvl.cls}`}>
                      {lvl.label}
                    </span>
                    <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
                      {lesson.module_name}
                    </span>
                    {done && (
                      <span className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Đã học
                      </span>
                    )}
                  </div>

                  <h3 className="font-display text-lg font-bold text-slate-900 group-hover:text-[#4C97FF] transition">
                    {lesson.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{lesson.summary}</p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs font-semibold text-slate-500">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> ~{lesson.duration_minutes} phút • Có bảng chạy tay &amp; Quiz
                  </span>
                  <span className="text-[#4C97FF] font-bold flex items-center gap-1 group-hover:translate-x-1 transition">
                    Vào học <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
