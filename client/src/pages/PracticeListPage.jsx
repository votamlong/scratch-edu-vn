import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Blocks, CheckCircle2, Filter, Sparkles, Trophy, PlusCircle } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { isScratchCustomExercise } from '../utils/exerciseLinks.js';

const LEVEL_MAP = {
  'co-ban': { label: 'Cơ bản', cls: 'bg-emerald-100 text-emerald-700' },
  kha: { label: 'Khá', cls: 'bg-amber-100 text-amber-800' },
  'nang-cao': { label: 'Nâng cao – Ôn thi', cls: 'bg-rose-100 text-rose-700' }
};

export default function PracticeListPage() {
  const [grade, setGrade] = useState('all');
  const [level, setLevel] = useState('all');
  const [topic, setTopic] = useState('all');
  const [aiOnly, setAiOnly] = useState(false);
  const [exercises, setExercises] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = new URLSearchParams();
    if (grade !== 'all') q.set('grade', grade);
    if (level !== 'all') q.set('level', level);
    if (topic !== 'all') q.set('topic', topic);

    setLoading(true);
    apiRequest(`/api/exercises?${q.toString()}`)
      .then((d) => {
        let list = [...(d.exercises || [])];
        if (aiOnly) list = list.filter((e) => isScratchCustomExercise(e));
        list.sort((a, b) => {
          const aC = isScratchCustomExercise(a) ? 1 : 0;
          const bC = isScratchCustomExercise(b) ? 1 : 0;
          if (aC !== bC) return bC - aC;
          return 0;
        });
        setExercises(list);
      })
      .finally(() => setLoading(false));
  }, [grade, level, topic, aiOnly]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-slate-900 flex items-center gap-2">
              <Blocks className="w-8 h-8 text-[#FF8C1A]" />
              Phòng Thực hành Scratch &amp; Tự động chấm bài
            </h1>
            <p className="text-slate-600 text-sm mt-1">
              Chọn dự án mẫu hoặc bài tập luyện thi Tin học trẻ. Kéo thả khối lệnh, chạy thử trên sân khấu 4:3 và nhận điểm tự chấm 2 lớp!
            </p>
          </div>
          <Link
            to="/thuc-hanh/tu-do"
            className="shrink-0 inline-flex items-center justify-center gap-2 bg-[#4C97FF] hover:bg-blue-600 text-white font-bold text-sm px-5 py-2.5 rounded-xl shadow-sm transition"
          >
            <PlusCircle className="w-4 h-4" /> Mở Sân chơi Tự do (Sandbox)
          </Link>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100">
          <span className="flex items-center gap-1 text-xs font-bold text-slate-500">
            <Filter className="w-4 h-4" /> Lọc:
          </span>
          {['all', '6', '7', '8', '9'].map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGrade(g)}
              className={`px-3 py-1.5 rounded-xl text-sm font-bold transition ${
                grade === g ? 'bg-[#FF8C1A] text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {g === 'all' ? 'Tất cả khối' : `Lớp ${g}`}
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
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700"
          >
            <option value="all">Mọi chuyên đề</option>
            <option value="Vẽ hình">Vẽ hình</option>
            <option value="Hoa văn">Hoa văn</option>
            <option value="Giải toán">Giải toán</option>
            <option value="Game">Game tương tác</option>
            <option value="Ôn thi Tin học trẻ">Ôn thi Tin học trẻ</option>
          </select>

          <button
            type="button"
            onClick={() => setAiOnly((v) => !v)}
            className={`px-3 py-1.5 rounded-xl text-sm font-bold transition ${
              aiOnly ? 'bg-[#4C97FF] text-white shadow-sm' : 'bg-indigo-50 text-[#4C97FF] hover:bg-indigo-100'
            }`}
          >
            {aiOnly ? '✓ Đang lọc Bài GV / AI' : '🤖 Bài GV / AI giao'}
          </button>
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="text-center py-16 text-slate-500">Đang tải danh sách bài tập...</div>
      ) : exercises.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-slate-200 text-slate-500">
          Chưa có bài tập nào khớp bộ lọc.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {exercises.map((ex) => {
            const lvl = LEVEL_MAP[ex.level] || LEVEL_MAP['co-ban'];
            const best = ex.userStats?.best_score;
            const passed = Boolean(ex.userStats?.passed);
            return (
              <Link
                key={ex.id}
                to={`/thuc-hanh/${ex.slug}`}
                className="group bg-white rounded-2xl border-2 border-slate-200 hover:border-[#4C97FF] p-5 shadow-sm hover:shadow-lg transition flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold bg-blue-100 text-blue-700 px-2.5 py-0.5 rounded-full">
                      Lớp {ex.grade}
                    </span>
                    {isScratchCustomExercise(ex) && (
                      <span className="text-[11px] font-bold bg-indigo-100 text-[#4C97FF] px-2 py-0.5 rounded-full">
                        🤖 GV / AI giao
                      </span>
                    )}
                    <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${lvl.cls}`}>
                      {lvl.label}
                    </span>
                    <span className="text-xs font-bold bg-purple-100 text-purple-700 px-2.5 py-0.5 rounded-full">
                      {ex.topic}
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-bold text-slate-900 group-hover:text-[#4C97FF] transition">
                    {ex.title}
                  </h3>
                  <p className="text-sm text-slate-600 line-clamp-3 leading-relaxed">
                    {ex.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                    <Sparkles className="w-3.5 h-3.5" /> +{ex.xp_reward} XP
                  </span>
                  {best != null ? (
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full ${
                        passed ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {passed ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Trophy className="w-3.5 h-3.5" />}
                      Cao nhất: {best}/10
                    </span>
                  ) : (
                    <span className="text-xs font-bold text-[#4C97FF] group-hover:translate-x-1 transition">
                      Bắt đầu làm →
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
