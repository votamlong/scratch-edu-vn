import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Award, BookOpen, CheckCircle2, KeyRound, Sparkles, Trophy } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import ChangePasswordModal from '../components/ChangePasswordModal.jsx';

export default function ProfilePage() {
  const { user, badgeCatalog, profileData, loading } = useAuth();
  const [pwModalOpen, setPwModalOpen] = useState(false);

  if (loading) return <div className="p-16 text-center text-slate-500">Đang tải hồ sơ...</div>;
  if (!user) return <Navigate to="/dang-nhap" replace />;

  const level = Math.floor((user.xp || 0) / 150) + 1;
  const nextLevelXp = level * 150;
  const progressPct = Math.min(100, Math.round((((user.xp || 0) % 150) / 150) * 100));

  const earnedBadges = (user.badges || []).map((id) => badgeCatalog[id]).filter(Boolean);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      {/* Banner */}
      <div className="bg-gradient-to-r from-[#4C97FF] via-[#6C7BFF] to-[#9966FF] text-white rounded-3xl p-6 sm:p-8 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold bg-white/20 px-3 py-1 rounded-full">
            Học sinh Khối {user.grade} • Lớp {user.class_name || `${user.grade}A1`}
          </div>
          <h1 className="font-display text-3xl font-bold">{user.full_name}</h1>
          <div className="text-sm text-white/85">Tài khoản: @{user.username}</div>
          <button
            type="button"
            onClick={() => setPwModalOpen(true)}
            className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-white/20 hover:bg-white/30 px-3.5 py-1.5 text-xs font-bold text-white transition"
          >
            <KeyRound className="w-3.5 h-3.5" />
            Đổi mật khẩu tài khoản
          </button>
        </div>

        <div className="bg-white/15 backdrop-blur border border-white/25 rounded-2xl p-4 min-w-[220px] space-y-2">
          <div className="flex items-center justify-between font-bold text-sm">
            <span className="flex items-center gap-1">
              <Sparkles className="w-4 h-4 text-[#FFE066]" /> Cấp độ {level}
            </span>
            <span>{user.xp} / {nextLevelXp} XP</span>
          </div>
          <div className="h-2.5 bg-black/25 rounded-full overflow-hidden">
            <div className="h-full bg-[#FFBF00] rounded-full transition-all" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      </div>

      {/* Stats */}
      <ChangePasswordModal open={pwModalOpen} onClose={() => setPwModalOpen(false)} />
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-100 text-[#4C97FF] flex items-center justify-center">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-display font-bold text-slate-900">
              {profileData.lessonProgress.filter((l) => l.completed).length}
            </div>
            <div className="text-xs font-semibold text-slate-500">Bài lý thuyết đã hoàn thành</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-[#0FBD8C] flex items-center justify-center">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-display font-bold text-slate-900">
              {profileData.bestScores.filter((b) => b.passed).length}
            </div>
            <div className="text-xs font-semibold text-slate-500">Bài thực hành Đạt yêu cầu</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-display font-bold text-slate-900">{earnedBadges.length}</div>
            <div className="text-xs font-semibold text-slate-500">Huy hiệu Scratch đã đạt</div>
          </div>
        </div>
      </div>

      {/* Badges */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
          <Award className="w-5 h-5 text-amber-500" /> Bộ sưu tập Huy hiệu
        </h2>
        {earnedBadges.length === 0 ? (
          <p className="text-sm text-slate-500">Hoàn thành bài học và bài tập để mở khóa huy hiệu đầu tiên!</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {earnedBadges.map((b) => (
              <div key={b.id} className="flex items-center gap-3 bg-amber-50/70 border border-amber-200 rounded-2xl p-3.5">
                <span className="text-3xl">{b.icon}</span>
                <div>
                  <div className="font-bold text-slate-900 text-sm">{b.name}</div>
                  <div className="text-xs text-slate-600">{b.desc}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Submission History */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-900">Lịch sử nộp bài &amp; Tự chấm</h2>
        {profileData.submissions.length === 0 ? (
          <p className="text-sm text-slate-500">
            Chưa có lượt nộp bài nào.{' '}
            <Link to="/thuc-hanh" className="text-[#4C97FF] font-bold hover:underline">Bắt đầu thực hành ngay →</Link>
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 pr-4">Bài tập</th>
                  <th className="py-2.5 pr-4">Chuyên đề</th>
                  <th className="py-2.5 pr-4">Điểm</th>
                  <th className="py-2.5 pr-4">Số khối</th>
                  <th className="py-2.5">Thời gian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {profileData.submissions.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-4 font-semibold">
                      <Link to={`/thuc-hanh/${s.exercise_slug}`} className="text-[#4C97FF] hover:underline">
                        {s.exercise_title}
                      </Link>
                    </td>
                    <td className="py-2.5 pr-4 text-slate-600">{s.topic}</td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          s.passed ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {s.passed && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {s.score}/10
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 text-slate-600">{s.block_count} khối</td>
                    <td className="py-2.5 text-slate-500 text-xs">{new Date(s.created_at).toLocaleString('vi-VN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
