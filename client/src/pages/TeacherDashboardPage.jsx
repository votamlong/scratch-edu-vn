import React, { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import {
  Users,
  Download,
  PlusCircle,
  Upload,
  Trash2,
  ClipboardList,
  BarChart3,
  CheckCircle2,
  FolderPlus,
  KeyRound,
  ShieldCheck,
  Trophy,
  UserPlus,
  Wand2,
  Link2,
  Copy,
  Check,
  ExternalLink
} from 'lucide-react';
import { apiRequest, exportCsvBlob } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import ChangePasswordModal from '../components/ChangePasswordModal.jsx';
import TeacherAiPanel from '../components/TeacherAiPanel.jsx';
import { buildScratchExerciseLinks, copyTextToClipboard, isScratchCustomExercise } from '../utils/exerciseLinks.js';

export default function TeacherDashboardPage() {
  const { user, backendInfo, loading: authLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState(searchParams.get('tab') || 'students');
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [resetTargetAccount, setResetTargetAccount] = useState(null);

  const [gradeFilter, setGradeFilter] = useState('all');
  const [overview, setOverview] = useState({ stats: {}, students: [] });
  const [teachers, setTeachers] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [exFilter, setExFilter] = useState('all'); // 'all' | 'custom' | 'seed'
  const [exQuery, setExQuery] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [lastCreatedExercise, setLastCreatedExercise] = useState(null);
  const [folders, setFolders] = useState([]);
  const [statusMsg, setStatusMsg] = useState('');
  const [teacherForm, setTeacherForm] = useState({
    full_name: '',
    department: 'Tổ Tin học THCS',
    username: '',
    password: ''
  });

  // New exercise form
  const [exForm, setExForm] = useState({
    title: '',
    grade: 7,
    level: 'co-ban',
    topic: 'Vẽ hình',
    description: '',
    requirementsText: 'Dùng khối Cờ xanh và Đặt bút\nVẽ hình theo yêu cầu đề bài',
    hintsText: 'Dùng vòng lặp lặp lại N lần',
    maxBlocks: 20,
    xp_reward: 100
  });

  // Upload material form
  const [matForm, setMatForm] = useState({
    title: '',
    folder_key: '08-TAI-LIEU-PDF-12-CHUONG',
    chapter_number: '',
    grade: 6,
    summary: '',
    external_url: '',
    file: null
  });

  const loadData = async () => {
    const [ov, subs, exs, mats, teas] = await Promise.all([
      apiRequest(`/api/teacher/overview?grade=${gradeFilter}`),
      apiRequest(`/api/teacher/submissions?grade=${gradeFilter}`),
      apiRequest('/api/exercises'),
      apiRequest('/api/materials'),
      apiRequest('/api/teacher/teachers').catch(() => ({ teachers: [] }))
    ]);
    setOverview(ov);
    setSubmissions(subs.submissions || []);
    setExercises(exs.exercises || []);
    setFolders(mats.folders || []);
    setTeachers(teas.teachers || []);
  };

  useEffect(() => {
    if (user?.role === 'teacher') {
      loadData().catch(() => {});
    }
  }, [user, gradeFilter]);

  if (authLoading) return <div className="p-16 text-center text-slate-500">Đang tải trang quản trị...</div>;
  if (!user || user.role !== 'teacher') return <Navigate to="/dang-nhap" replace />;

  const handleExportCsv = async () => {
    const blob = await exportCsvBlob(gradeFilter);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bang-diem-scratch-khoi-${gradeFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateExercise = async (e) => {
    e.preventDefault();
    setStatusMsg('');
    setLastCreatedExercise(null);
    try {
      const res = await apiRequest('/api/exercises', {
        method: 'POST',
        body: JSON.stringify({
          ...exForm,
          requirements: exForm.requirementsText.split('\n').map((s) => s.trim()).filter(Boolean),
          hints: exForm.hintsText.split('\n').map((s) => s.trim()).filter(Boolean)
        })
      });
      setLastCreatedExercise({ id: res.id, slug: res.slug, title: exForm.title });
      setStatusMsg('✅ Đã thêm bài tập mới thành công!');
      setExForm((f) => ({ ...f, title: '', description: '' }));
      await loadData();
    } catch (err) {
      setStatusMsg(`❌ ${err.message}`);
    }
  };

  const handleCopyLink = async (text, key) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? '' : prev)), 2200);
    }
  };

  const customExercisesCount = useMemo(
    () => exercises.filter((ex) => isScratchCustomExercise(ex)).length,
    [exercises]
  );

  const visibleExercises = useMemo(() => {
    const q = exQuery.trim().toLowerCase();
    return [...exercises]
      .sort((a, b) => {
        const aC = isScratchCustomExercise(a) ? 1 : 0;
        const bC = isScratchCustomExercise(b) ? 1 : 0;
        if (aC !== bC) return bC - aC;
        if (aC && bC) return Number(b.id || 0) - Number(a.id || 0);
        return (a.order_index || 99) - (b.order_index || 99) || Number(a.id || 0) - Number(b.id || 0);
      })
      .filter((ex) => {
        if (exFilter === 'custom' && !isScratchCustomExercise(ex)) return false;
        if (exFilter === 'seed' && isScratchCustomExercise(ex)) return false;
        if (!q) return true;
        return (
          String(ex.title || '').toLowerCase().includes(q) ||
          String(ex.slug || '').toLowerCase().includes(q)
        );
      });
  }, [exercises, exFilter, exQuery]);

  const handleDeleteExercise = async (id) => {
    if (!window.confirm('Bạn có chắc muốn xóa bài tập này không?')) return;
    await apiRequest(`/api/exercises/${id}`, { method: 'DELETE' });
    await loadData();
  };

  const handleUploadMaterial = async (e) => {
    e.preventDefault();
    setStatusMsg('');
    try {
      const fd = new FormData();
      fd.append('title', matForm.title);
      fd.append('folder_key', matForm.folder_key);
      if (matForm.chapter_number) fd.append('chapter_number', matForm.chapter_number);
      fd.append('grade', String(matForm.grade));
      fd.append('summary', matForm.summary);
      fd.append('external_url', matForm.external_url);
      if (matForm.file) fd.append('file', matForm.file);

      await apiRequest('/api/materials/upload', { method: 'POST', body: fd });
      setStatusMsg('✅ Đã nạp tài liệu vào kho thành công! Học sinh có thể đọc ngay tại mục Kho tài liệu.');
      setMatForm((f) => ({ ...f, title: '', summary: '', external_url: '', file: null }));
    } catch (err) {
      setStatusMsg(`❌ ${err.message}`);
    }
  };

  const handleCreateTeacher = async (e) => {
    e.preventDefault();
    setStatusMsg('');
    try {
      const res = await apiRequest('/api/teacher/teachers', {
        method: 'POST',
        body: JSON.stringify(teacherForm)
      });
      setStatusMsg(`✅ ${res.message || 'Đã tạo tài khoản giáo viên mới thành công!'}`);
      setTeacherForm({ full_name: '', department: 'Tổ Tin học THCS', username: '', password: '' });
      await loadData();
    } catch (err) {
      setStatusMsg(`❌ ${err.message}`);
    }
  };

  const handleDeleteTeacher = async (t) => {
    setStatusMsg('');
    try {
      const res = await apiRequest(`/api/teacher/teachers/${t.id}`, { method: 'DELETE' });
      setStatusMsg(`✅ ${res.message || `Đã xóa tài khoản @${t.username}.`}`);
      await loadData();
    } catch (err) {
      setStatusMsg(`❌ ${err.message}`);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#4C97FF]">
            Bảng điều khiển Giáo viên Tin học THCS
          </span>
          <h1 className="font-display text-3xl font-bold text-slate-900">
            Xin chào, {user.full_name}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setResetTargetAccount(null);
              setPwModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 border border-slate-300 bg-slate-50 hover:bg-blue-50 hover:text-[#4C97FF] text-slate-700 font-bold text-sm px-3.5 py-2 rounded-xl transition"
          >
            <KeyRound className="w-4 h-4" /> Đổi mật khẩu GV
          </button>
          <select
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-700"
          >
            <option value="all">Tất cả khối 6–9</option>
            <option value="6">Khối 6</option>
            <option value="7">Khối 7</option>
            <option value="8">Khối 8</option>
            <option value="9">Khối 9</option>
          </select>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 bg-[#0FBD8C] hover:bg-emerald-600 text-white font-bold text-sm px-4 py-2 rounded-xl shadow-sm transition"
          >
            <Download className="w-4 h-4" /> Xuất bảng điểm CSV
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      {backendInfo?.initialized && (
        backendInfo.liveDb ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
            <div>
              <strong>
                ✓ Đang bật Dữ liệu Sống (
                {backendInfo.mode === 'github-db'
                  ? `Lưu trực tiếp trên GitHub Repo${backendInfo.repo ? `: ${backendInfo.repo}` : ''}`
                  : backendInfo.mode === 'cloudflare-d1'
                  ? 'Cloudflare D1 Cloud'
                  : 'SQLite Máy chủ'}
                ):
              </strong>{' '}
              Mọi học sinh đăng ký tài khoản và nộp bài từ bất kỳ thiết bị nào đều đồng bộ trực tiếp về bảng điểm Giáo viên.
            </div>
            <button
              type="button"
              onClick={loadData}
              className="rounded-xl bg-[#0FBD8C] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-600"
            >
              Làm mới danh sách ngay
            </button>
          </div>
        ) : (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
            <div className="font-bold text-sm">
              ⚠ Chế độ Dữ liệu Tạm trên trình duyệt — Bật lưu Database trên GitHub để nhận tài khoản học sinh từ mọi nơi!
            </div>
            <p className="mt-1">
              Để Worker <code className="font-mono font-bold">scratch-edu-vn</code> lưu toàn bộ học sinh &amp; điểm thi trực tiếp lên GitHub (<code className="font-mono font-bold">votamlong/scratch-edu-db</code>):
            </p>
            <ol className="mt-1.5 list-decimal space-y-0.5 pl-5">
              <li>Vào <strong>dash.cloudflare.com → Workers &amp; Pages → scratch-edu-vn → Settings → Variables and Secrets → Add</strong>.</li>
              <li>Chọn <strong>Type: Secret</strong>, điền <strong>Variable name:</strong> <code className="rounded bg-white px-1 font-mono font-bold">GITHUB_TOKEN</code> (dán token GitHub có quyền <code className="font-mono">repo</code>), bấm <strong>Deploy / Save</strong>.</li>
              <li>(Tùy chọn) Nếu dùng token chỉ cấp quyền cho <code className="font-mono">votamlong/officeedu-db</code>, thêm biến Plaintext <code className="font-mono font-bold">GITHUB_DB_REPO</code> = <code className="font-mono">votamlong/officeedu-db</code>.</li>
            </ol>
          </div>
        )
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Tổng học sinh', val: overview.stats?.totalStudents ?? 0, color: 'text-[#4C97FF]' },
          { label: 'Lượt nộp bài tự chấm', val: overview.stats?.totalSubmissions ?? 0, color: 'text-[#0FBD8C]' },
          { label: 'Điểm trung bình', val: `${overview.stats?.avgScore ?? 0} / 10`, color: 'text-[#FF8C1A]' },
          { label: 'Bài tập thực hành', val: overview.stats?.totalExercises ?? 0, color: 'text-[#9966FF]' }
        ].map((k) => (
          <div key={k.label} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className={`font-display text-3xl font-bold ${k.color}`}>{k.val}</div>
            <div className="text-xs font-semibold text-slate-500 mt-1">{k.label}</div>
          </div>
        ))}
      </div>

      {statusMsg && (
        <div className="bg-blue-50 border border-blue-200 text-blue-900 font-semibold text-sm px-4 py-3 rounded-2xl">
          {statusMsg}
        </div>
      )}

      <ChangePasswordModal
        open={pwModalOpen}
        targetAccount={resetTargetAccount}
        onClose={() => {
          setPwModalOpen(false);
          setResetTargetAccount(null);
        }}
        onSuccess={(msg) => setStatusMsg(`✅ ${msg}`)}
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'students', label: 'Danh sách Học sinh', icon: Users },
          { id: 'selection', label: 'Tuyển chọn & Tiến bộ', icon: Trophy },
          { id: 'ai-author', label: 'AI Gemini Soạn Đề', icon: Wand2 },
          { id: 'submissions', label: 'Bảng điểm Tự chấm', icon: BarChart3 },
          { id: 'exercises', label: 'Quản lý Bài tập', icon: ClipboardList },
          { id: 'materials', label: 'Nạp tài liệu PDF / HTML / SB3', icon: FolderPlus },
          { id: 'teachers', label: 'Quản lý Giáo viên', icon: ShieldCheck }
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold transition ${
                tab === t.id
                  ? 'bg-[#4C97FF] text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:border-[#4C97FF]'
              }`}
            >
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Students */}
      {tab === 'students' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2.5 pr-4">Họ và tên</th>
                <th className="py-2.5 pr-4">Tài khoản</th>
                <th className="py-2.5 pr-4">Khối / Lớp</th>
                <th className="py-2.5 pr-4">Bài lý thuyết</th>
                <th className="py-2.5 pr-4">Bài Đạt</th>
                <th className="py-2.5 pr-4">Điểm TB</th>
                <th className="py-2.5 pr-4">XP</th>
                <th className="py-2.5 text-right">Tài khoản</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {overview.students.map((st) => (
                <tr key={st.id} className="hover:bg-slate-50">
                  <td className="py-3 pr-4 font-bold text-slate-900">{st.full_name}</td>
                  <td className="py-3 pr-4 text-slate-500">@{st.username}</td>
                  <td className="py-3 pr-4">
                    <span className="bg-blue-50 text-blue-700 font-bold text-xs px-2.5 py-0.5 rounded-full">
                      Lớp {st.grade} ({st.class_name})
                    </span>
                  </td>
                  <td className="py-3 pr-4">{st.completed_lessons} bài</td>
                  <td className="py-3 pr-4 text-emerald-600 font-bold">{st.passed_exercises} bài</td>
                  <td className="py-3 pr-4 font-bold">{st.avg_best_score != null ? `${st.avg_best_score}/10` : '—'}</td>
                  <td className="py-3 pr-4 font-bold text-amber-600">{st.xp} XP</td>
                  <td className="py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setResetTargetAccount({ ...st, role: 'student' });
                        setPwModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:border-[#4C97FF] hover:bg-blue-50 hover:text-[#4C97FF]"
                    >
                      <KeyRound className="w-3 h-3" />
                      Đặt lại MK
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* AI Gemini Authoring & Tin hoc tre Selection */}
      {(tab === 'selection' || tab === 'ai-author') && (
        <TeacherAiPanel
          mode={tab}
          backendInfo={backendInfo}
          gradeFilter={gradeFilter}
          exercises={exercises}
          onSwitchMode={(nextTab) => setTab(nextTab)}
          onExercisePublished={loadData}
          onExerciseDeleted={loadData}
          onNotice={(msg) => setStatusMsg(msg)}
        />
      )}

      {/* Tab 2: Submissions */}
      {tab === 'submissions' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2.5 pr-4">Học sinh</th>
                <th className="py-2.5 pr-4">Lớp</th>
                <th className="py-2.5 pr-4">Bài tập</th>
                <th className="py-2.5 pr-4">Điểm tự chấm</th>
                <th className="py-2.5 pr-4">Số khối</th>
                <th className="py-2.5">Thời gian nộp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {submissions.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="py-3 pr-4 font-bold text-slate-900">{s.full_name}</td>
                  <td className="py-3 pr-4 text-slate-600">{s.class_name || `Lớp ${s.grade}`}</td>
                  <td className="py-3 pr-4">
                    <Link to={`/thuc-hanh/${s.exercise_slug}`} className="text-[#4C97FF] font-semibold hover:underline">
                      {s.exercise_title}
                    </Link>
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        s.passed ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {s.passed ? <CheckCircle2 className="w-3.5 h-3.5" /> : null}
                      {s.score} / 10
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-slate-600">{s.block_count}</td>
                  <td className="py-3 text-xs text-slate-500">{new Date(s.created_at).toLocaleString('vi-VN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 3: Manage Exercises */}
      {tab === 'exercises' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleCreateExercise} className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3.5">
            <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-[#4C97FF]" /> Thêm bài tập thực hành mới
            </h2>
            <input
              type="text"
              required
              placeholder="Tên bài tập (VD: Vẽ lục giác đều nhiều màu)"
              value={exForm.title}
              onChange={(e) => setExForm((f) => ({ ...f, title: e.target.value }))}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={exForm.grade}
                onChange={(e) => setExForm((f) => ({ ...f, grade: Number(e.target.value) }))}
                className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
              >
                <option value={6}>Lớp 6</option>
                <option value={7}>Lớp 7</option>
                <option value={8}>Lớp 8</option>
                <option value={9}>Lớp 9</option>
              </select>
              <select
                value={exForm.level}
                onChange={(e) => setExForm((f) => ({ ...f, level: e.target.value }))}
                className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
              >
                <option value="co-ban">Cơ bản</option>
                <option value="kha">Khá</option>
                <option value="nang-cao">Nâng cao</option>
              </select>
              <select
                value={exForm.topic}
                onChange={(e) => setExForm((f) => ({ ...f, topic: e.target.value }))}
                className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
              >
                <option value="Vẽ hình">Vẽ hình</option>
                <option value="Hoa văn">Hoa văn</option>
                <option value="Giải toán">Giải toán</option>
                <option value="Game">Game</option>
                <option value="Ôn thi Tin học trẻ">Tin học trẻ</option>
              </select>
            </div>
            <textarea
              rows={3}
              required
              placeholder="Mô tả đề bài chi tiết cho học sinh..."
              value={exForm.description}
              onChange={(e) => setExForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <textarea
              rows={2}
              placeholder="Danh sách yêu cầu (mỗi dòng 1 yêu cầu)"
              value={exForm.requirementsText}
              onChange={(e) => setExForm((f) => ({ ...f, requirementsText: e.target.value }))}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="submit"
              className="w-full bg-[#4C97FF] hover:bg-blue-600 text-white font-bold py-2.5 rounded-xl text-sm shadow-sm transition"
            >
              Lưu &amp; Tạo bài tập
            </button>
            {lastCreatedExercise && (() => {
              const links = buildScratchExerciseLinks(lastCreatedExercise.slug);
              return (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs space-y-2">
                  <div className="font-bold text-emerald-800">
                    ✓ Đã tạo &ldquo;{lastCreatedExercise.title}&rdquo; — Link giao học sinh:
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopyLink(links.url, `new-${lastCreatedExercise.slug}`)}
                      className="rounded-lg bg-[#4C97FF] px-2.5 py-1 text-[11px] font-bold text-white"
                    >
                      {copiedKey === `new-${lastCreatedExercise.slug}` ? '✓ Đã chép Link' : 'Sao chép Link'}
                    </button>
                    <Link
                      to={links.route}
                      className="rounded-lg bg-[#0FBD8C] px-2.5 py-1 text-[11px] font-bold text-white"
                    >
                      Mở bài ngay
                    </Link>
                  </div>
                </div>
              );
            })()}
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-1.5">
                <Link2 className="w-4 h-4 text-[#4C97FF]" />
                Quản lý Bài tập &amp; Link giao bài ({visibleExercises.length})
              </h2>
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {[
                  { id: 'all', label: `Tất cả (${exercises.length})` },
                  { id: 'custom', label: `🤖 Bài AI / GV (${customExercisesCount})` },
                  { id: 'seed', label: 'Bài mẫu hệ thống' }
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setExFilter(f.id)}
                    className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                      exFilter === f.id
                        ? 'bg-[#4C97FF] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <input
              type="text"
              value={exQuery}
              onChange={(e) => setExQuery(e.target.value)}
              placeholder="Tìm theo tên bài tập hoặc mã slug..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />

            <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
              {visibleExercises.map((ex) => {
                const links = buildScratchExerciseLinks(ex.slug);
                const isCustom = isScratchCustomExercise(ex);
                return (
                  <div key={ex.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                          {isCustom && (
                            <span className="rounded-full bg-indigo-100 text-[#4C97FF] px-2 py-0.5 font-bold">
                              {ex.createdByAi || String(ex.slug || '').startsWith('ai-') ? '🤖 AI Gemini tạo' : '✏️ GV tự tạo'}
                            </span>
                          )}
                          <span>Lớp {ex.grade} • {ex.topic} • +{ex.xp_reward} XP</span>
                        </div>
                        <div className="font-bold text-slate-900 text-sm mt-0.5 truncate">{ex.title}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteExercise(ex.id)}
                        className="p-2 rounded-lg border border-rose-200 bg-white text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition shrink-0"
                        title="Xóa bài tập"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <input
                        readOnly
                        value={links.url}
                        onClick={(e) => e.target.select()}
                        className="flex-1 min-w-[200px] rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-mono text-slate-700"
                      />
                      <button
                        type="button"
                        onClick={() => handleCopyLink(links.url, `ex-${ex.slug}`)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#4C97FF] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-blue-600"
                      >
                        {copiedKey === `ex-${ex.slug}` ? (
                          <><Check className="w-3 h-3" /> Đã chép</>
                        ) : (
                          <><Copy className="w-3 h-3" /> Copy Link</>
                        )}
                      </button>
                      <Link
                        to={links.route}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0FBD8C] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-600"
                      >
                        <ExternalLink className="w-3 h-3" /> Mở bài
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Upload Materials */}
      {tab === 'materials' && (
        <form onSubmit={handleUploadMaterial} className="max-w-2xl bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
            <Upload className="w-5 h-5 text-[#0FBD8C]" /> Nạp tài liệu HTML / PDF / SB3 vào Kho bài giảng
          </h2>
          <p className="text-xs text-slate-500">
            Chọn file tải từ máy tính (hoặc thư mục đã tải về từ Google Drive). Nếu nạp cho <strong>Tài liệu PDF 12 chương</strong>, chọn đúng số Chương (1–12) để đính kèm trực tiếp vào chương đó!
          </p>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Thư mục lưu trữ (khớp Drive)</label>
              <select
                value={matForm.folder_key}
                onChange={(e) => setMatForm((f) => ({ ...f, folder_key: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
              >
                {folders.map((f) => (
                  <option key={f.key} value={f.key}>{f.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Gắn vào Chương PDF (tuỳ chọn 1–12)</label>
              <select
                value={matForm.chapter_number}
                onChange={(e) => setMatForm((f) => ({ ...f, chapter_number: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
              >
                <option value="">— Không gắn chương cụ thể —</option>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((ch) => (
                  <option key={ch} value={ch}>Chương {ch}</option>
                ))}
              </select>
            </div>
          </div>

          <input
            type="text"
            placeholder="Tên hiển thị của tài liệu (để trống sẽ lấy tên file)"
            value={matForm.title}
            onChange={(e) => setMatForm((f) => ({ ...f, title: e.target.value }))}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />

          <input
            type="file"
            accept=".pdf,.html,.htm,.sb3,.json,.png,.jpg,.docx,.pptx"
            onChange={(e) => setMatForm((f) => ({ ...f, file: e.target.files?.[0] || null }))}
            className="w-full text-sm file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-blue-50 file:text-blue-700 file:font-bold hover:file:bg-blue-100"
          />

          <input
            type="url"
            placeholder="Hoặc dán liên kết Google Drive trực tiếp (tuỳ chọn)"
            value={matForm.external_url}
            onChange={(e) => setMatForm((f) => ({ ...f, external_url: e.target.value }))}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />

          <textarea
            rows={2}
            placeholder="Ghi chú ngắn cho học sinh..."
            value={matForm.summary}
            onChange={(e) => setMatForm((f) => ({ ...f, summary: e.target.value }))}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />

          <button
            type="submit"
            className="bg-[#0FBD8C] hover:bg-emerald-600 text-white font-bold px-6 py-2.5 rounded-xl text-sm shadow-sm transition"
          >
            Tải lên &amp; Lưu vào Kho tài liệu
          </button>
        </form>
      )}

      {/* Tab 5: Multi-Teacher Account Management */}
      {tab === 'teachers' && (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          <form onSubmit={handleCreateTeacher} className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3.5">
            <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-[#4C97FF]" /> Thêm tài khoản Giáo viên quản trị
            </h2>
            <p className="text-xs text-slate-500">
              Giáo viên mới tạo có toàn quyền xem bảng điểm, xuất CSV, thêm bài tập, nạp tài liệu và tự đổi mật khẩu sau khi đăng nhập.
            </p>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Họ và tên Giáo viên</label>
              <input
                type="text"
                required
                value={teacherForm.full_name}
                onChange={(e) => setTeacherForm({ ...teacherForm, full_name: e.target.value })}
                placeholder="VD: Thầy Trần Văn Minh"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#4C97FF]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tổ bộ môn / Đơn vị</label>
              <input
                type="text"
                value={teacherForm.department}
                onChange={(e) => setTeacherForm({ ...teacherForm, department: e.target.value })}
                placeholder="Tổ Tin học THCS"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#4C97FF]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tên đăng nhập (viết liền không dấu)</label>
              <input
                type="text"
                required
                minLength={3}
                value={teacherForm.username}
                onChange={(e) => setTeacherForm({ ...teacherForm, username: e.target.value })}
                placeholder="VD: gv_minhtran"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 font-mono text-sm focus:outline-none focus:border-[#4C97FF]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Mật khẩu khởi tạo (tối thiểu 4 ký tự)</label>
              <input
                type="password"
                required
                minLength={4}
                value={teacherForm.password}
                onChange={(e) => setTeacherForm({ ...teacherForm, password: e.target.value })}
                placeholder="••••••••"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#4C97FF]"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 bg-[#4C97FF] hover:bg-blue-600 text-white font-bold py-2.5 rounded-xl text-sm shadow-sm transition"
            >
              <UserPlus className="w-4 h-4" /> Tạo tài khoản Giáo viên
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Danh sách Giáo viên quản trị ({teachers.length})
              </h2>
              <button
                type="button"
                onClick={loadData}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700"
              >
                Làm mới
              </button>
            </div>
            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-100">
              {teachers.map((t) => {
                const isSelf = t.id === user.id || t.username === user.username;
                const isRoot = t.username === 'giaovien';
                return (
                  <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{t.full_name}</span>
                        {isSelf && (
                          <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-[#4C97FF]">
                            Đang đăng nhập
                          </span>
                        )}
                        {isRoot && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            Quản trị gốc
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">
                        @{t.username} • {t.class_name || 'Tổ Tin học THCS'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setResetTargetAccount({ ...t, role: 'teacher' });
                          setPwModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:border-[#4C97FF] hover:bg-blue-50 hover:text-[#4C97FF]"
                      >
                        <KeyRound className="w-3 h-3" />
                        Đặt lại MK
                      </button>
                      {!isSelf && !isRoot && (
                        <button
                          type="button"
                          onClick={() => handleDeleteTeacher(t)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Xóa tài khoản giáo viên"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
