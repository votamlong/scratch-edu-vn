import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Blocks,
  Calculator,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  Loader2,
  PenTool,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
  Trophy,
  UserCheck,
  Wand2
} from 'lucide-react';
import { GEMINI_MODELS } from '@shared/scratchGeminiAi.js';
import { buildFallbackScratchTeamAnalysis } from '@shared/studentAnalytics.js';
import { apiRequest } from '../api/client.js';
import { buildScratchExerciseLinks, copyTextToClipboard, isScratchCustomExercise } from '../utils/exerciseLinks.js';

const GEMINI_KEY_STORAGE = 'scratchedu_gemini_key_v1';
const GEMINI_MODEL_STORAGE = 'scratchedu_gemini_model_v1';

const SCRATCH_PRESETS = {
  drawing: [
    'Vẽ ngôi sao 5 cánh đều rực rỡ bằng vòng lặp (góc xoay 144°)',
    'Hoa văn Mandala 12 hình vuông xoay tròn đổi màu bút',
    'Vẽ hình lục giác đều và đa giác 8 cạnh khép kín (Ôn thi Tin học trẻ)'
  ],
  io: [
    'Tính chu vi và diện tích hình chữ nhật từ 2 cạnh nhập vào',
    'Tính tổng các số từ 1 đến N dùng vòng lặp Lặp lại N lần',
    'Kiểm tra số chẵn hay số lẻ bằng phép chia lấy dư (mod 2)'
  ]
};

export default function TeacherAiPanel({
  mode = 'selection',
  backendInfo,
  gradeFilter = 'all',
  exercises = [],
  onSwitchMode,
  onExercisePublished,
  onExerciseDeleted,
  onNotice
}) {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem(GEMINI_KEY_STORAGE) || '');
  const [showKey, setShowKey] = useState(false);
  const [model, setModel] = useState(() => localStorage.getItem(GEMINI_MODEL_STORAGE) || 'gemini-4-hydrogen');

  // Analytics & Team Selection
  const [analytics, setAnalytics] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [targetExam, setTargetExam] = useState('Đội tuyển Tin học trẻ THCS (Bảng A/B Scratch)');
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState('');

  // Authoring
  const [genForm, setGenForm] = useState({
    mode: 'drawing',
    grade: 7,
    level: 'nang-cao',
    topic: 'Hoa văn',
    focusSkills: '',
    customInstructions: ''
  });
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');
  const [generatedBundle, setGeneratedBundle] = useState(null);
  const [publishing, setPublishing] = useState(false);
  const [publishedExercise, setPublishedExercise] = useState(null);
  const [copiedKey, setCopiedKey] = useState('');

  const saveGeminiConfig = () => {
    const k = String(apiKey || '').trim();
    setApiKey(k);
    if (k) localStorage.setItem(GEMINI_KEY_STORAGE, k);
    else localStorage.removeItem(GEMINI_KEY_STORAGE);
    localStorage.setItem(GEMINI_MODEL_STORAGE, model);
    onNotice?.(k ? '✅ Đã lưu Gemini API Key cục bộ trên trình duyệt.' : 'ℹ️ Đã xóa Gemini API Key cục bộ.');
  };

  const loadAnalytics = async () => {
    setLoadingAnalytics(true);
    try {
      const res = await apiRequest(`/api/teacher/analytics?grade=${gradeFilter}`);
      setAnalytics(res.analytics);
    } catch (err) {
      setAnalysisError(err.message);
    } finally {
      setLoadingAnalytics(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, [gradeFilter]);

  const handleRunSelectionAnalysis = async (forceOffline = false) => {
    setAnalysisError('');
    if (forceOffline || (!apiKey.trim() && !backendInfo?.hasServerGeminiKey)) {
      if (analytics) {
        setAiAnalysis(buildFallbackScratchTeamAnalysis(analytics));
        if (!forceOffline) {
          onNotice?.('ℹ️ Chưa nhập Gemini API Key — đã hiển thị phân tích định lượng nhanh trên hệ thống.');
        }
      }
      return;
    }

    setAnalyzing(true);
    try {
      const res = await apiRequest('/api/teacher/ai/analyze-students', {
        method: 'POST',
        body: JSON.stringify({
          apiKey: apiKey.trim(),
          model,
          grade: gradeFilter,
          targetExam
        })
      });
      if (res.analytics) setAnalytics(res.analytics);
      setAiAnalysis(res.analysis);
    } catch (err) {
      setAnalysisError(err.message);
      if (analytics) setAiAnalysis(buildFallbackScratchTeamAnalysis(analytics));
    } finally {
      setAnalyzing(false);
    }
  };

  const handleGenerateExercise = async (e) => {
    e?.preventDefault();
    setGenError('');
    if (!apiKey.trim() && !backendInfo?.hasServerGeminiKey) {
      setGenError('Vui lòng dán Gemini API Key (AIza...) vào ô cấu hình phía trên.');
      return;
    }
    setGenerating(true);
    try {
      const res = await apiRequest('/api/teacher/ai/generate-problem', {
        method: 'POST',
        body: JSON.stringify({
          apiKey: apiKey.trim(),
          model,
          ...genForm
        })
      });
      setGeneratedBundle(res);
      onNotice?.(
        `✅ AI Gemini đã soạn xong "${res.exercise.title}" (Kiểm tra lời giải mẫu: ${res.verification?.solutionScore}/10).`
      );
    } catch (err) {
      setGenError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyLink = async (text, key) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? '' : prev)), 2200);
    }
  };

  const customExercises = useMemo(
    () =>
      [...(exercises || [])]
        .filter((ex) => isScratchCustomExercise(ex))
        .sort((a, b) => Number(b.id || 0) - Number(a.id || 0)),
    [exercises]
  );

  const handlePublishExercise = async () => {
    if (!generatedBundle?.exercise) return;
    setPublishing(true);
    setGenError('');
    try {
      const res = await apiRequest('/api/exercises', {
        method: 'POST',
        body: JSON.stringify({ ...generatedBundle.exercise, createdByAi: true })
      });
      setPublishedExercise({
        id: res.id,
        slug: res.slug,
        title: generatedBundle.exercise.title
      });
      onNotice?.(`✅ Đã xuất bản bài tập "${generatedBundle.exercise.title}" lên Phòng Thực hành cho học sinh!`);
      setGeneratedBundle(null);
      await onExercisePublished?.();
    } catch (err) {
      setGenError(err.message);
    } finally {
      setPublishing(false);
    }
  };

  const jumpToAuthorWithContext = ({ exerciseMode, grade, level, topic, focusSkills }) => {
    const safeMode = exerciseMode === 'io' ? 'io' : 'drawing';
    setGenForm({
      mode: safeMode,
      grade: [6, 7, 8, 9].includes(Number(grade)) ? Number(grade) : 7,
      level: level || 'kha',
      topic: topic || (safeMode === 'io' ? 'Giải toán' : 'Vẽ hình'),
      focusSkills: focusSkills || '',
      customInstructions: ''
    });
    onSwitchMode?.('ai-author');
  };

  const summary = analytics?.summary || {};
  const rankedStudents = analytics?.students || [];

  const tierBadge = (tier, label) => {
    if (tier === 'DoiTuyen') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
          <Trophy className="h-3 w-3" /> {label}
        </span>
      );
    }
    if (tier === 'TiemNang') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
          <Sparkles className="h-3 w-3" /> {label}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
        {label}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Shared Gemini API Key Config */}
      <div className="rounded-3xl border border-blue-200 bg-gradient-to-r from-blue-50 via-sky-50 to-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#4C97FF] text-white">
                <KeyRound className="h-4 w-4" />
              </span>
              <h2 className="font-display text-base font-bold text-slate-900">
                Cấu hình Gemini API Key &amp; Mô hình AI
              </h2>
              {backendInfo?.hasServerGeminiKey && (
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                  ✓ Đã cấu hình Key máy chủ
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Dán Gemini API Key cá nhân (lưu an toàn trong trình duyệt) để AI tự soạn đề Scratch (kèm khối lệnh mẫu &amp; test tự chấm 10/10) và cố vấn chọn học sinh đi thi Tin học trẻ.
            </p>
          </div>

          <div className="flex flex-1 flex-wrap items-center gap-2 sm:min-w-[420px]">
            <div className="relative flex-1 min-w-[210px]">
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={backendInfo?.hasServerGeminiKey ? 'Đang dùng Key máy chủ (hoặc nhập Key riêng)...' : 'Dán Gemini API Key (AIza...)...'}
                className="w-full rounded-xl border border-blue-200 bg-white py-2 pl-3 pr-9 font-mono text-xs outline-none focus:border-[#4C97FF]"
              />
              <button
                type="button"
                onClick={() => setShowKey((s) => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:border-[#4C97FF]"
            >
              {GEMINI_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={saveGeminiConfig}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#4C97FF] px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-600"
            >
              <Save className="h-3.5 w-3.5" />
              Lưu Key
            </button>
          </div>
        </div>
      </div>

      {/* MODE 1: SELECTION ANALYTICS */}
      {mode === 'selection' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-xs font-semibold text-slate-500">Tổng học sinh theo bộ lọc</div>
              <div className="mt-1 font-display text-2xl font-bold text-slate-900">{summary.totalStudents ?? 0}</div>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-sm">
              <div className="text-xs font-bold text-emerald-700">Đề xuất Đội tuyển</div>
              <div className="mt-1 font-display text-2xl font-bold text-emerald-700">{summary.teamCandidatesCount ?? 0}</div>
              <div className="text-[11px] text-emerald-700">Điểm tuyển chọn ≥ 65 &amp; ĐTB ≥ 8</div>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 shadow-sm">
              <div className="text-xs font-bold text-amber-800">Tiềm năng / Dự bị</div>
              <div className="mt-1 font-display text-2xl font-bold text-amber-700">{summary.reserveCandidatesCount ?? 0}</div>
              <div className="text-[11px] text-amber-700">Cần bồi dưỡng thêm chuyên đề nâng cao</div>
            </div>
            <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 shadow-sm">
              <div className="text-xs font-bold text-[#4C97FF]">Học sinh tiến bộ</div>
              <div className="mt-1 font-display text-2xl font-bold text-[#4C97FF]">{summary.mostImprovedCount ?? 0}</div>
              <div className="text-[11px] text-blue-700">Cần nền tảng thêm: {summary.needSupportCount ?? 0} em</div>
            </div>
          </div>

          {/* Gemini Advisor Box */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
                  <Sparkles className="h-5 w-5 text-[#FF8C1A]" />
                  Cố vấn AI Tuyển chọn Đội tuyển Tin học trẻ (Scratch)
                </h3>
                <p className="text-xs text-slate-500">
                  Phân tích đồng thời điểm tự chấm 2 lớp, mức độ nắm vững các chuyên đề (Vẽ hình, Hoa văn, Giải toán, Game) và đà tiến bộ qua từng lần nộp
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={targetExam}
                  onChange={(e) => setTargetExam(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 sm:w-72"
                  placeholder="Mục tiêu kỳ thi..."
                />
                <button
                  type="button"
                  onClick={() => handleRunSelectionAnalysis(false)}
                  disabled={analyzing || loadingAnalytics}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#4C97FF] px-4 py-2 text-xs font-bold text-white shadow hover:bg-blue-600 disabled:opacity-60"
                >
                  {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                  {analyzing ? 'Gemini đang phân tích...' : 'Phân tích Tuyển chọn bằng AI'}
                </button>
                <button
                  type="button"
                  onClick={() => handleRunSelectionAnalysis(true)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  <Cpu className="h-3.5 w-3.5" />
                  Gợi ý nhanh (Offline)
                </button>
                <button
                  type="button"
                  onClick={loadAnalytics}
                  className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                >
                  <RefreshCw className={`h-4 w-4 ${loadingAnalytics ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {analysisError && (
              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700">
                {analysisError}
              </div>
            )}

            {aiAnalysis && (
              <div className="mt-5 space-y-4 border-t border-slate-100 pt-4">
                <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-xs leading-relaxed text-slate-800">
                  <div className="mb-1 flex items-center gap-2 font-bold text-[#4C97FF]">
                    <UserCheck className="h-4 w-4" />
                    Nhận định ({aiAnalysis.source === 'gemini-ai' ? `Gemini ${aiAnalysis.modelUsed}` : 'Phân tích định lượng tự động'}):
                  </div>
                  {aiAnalysis.summaryOverview}
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
                    <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                      <Trophy className="h-4 w-4" /> Đề xuất Đội tuyển Chính thức ({aiAnalysis.officialTeam?.length || 0})
                    </h4>
                    <div className="space-y-2">
                      {(aiAnalysis.officialTeam || []).map((st, idx) => (
                        <div key={idx} className="rounded-xl bg-white p-2.5 text-xs shadow-xs">
                          <div className="font-bold text-slate-900">
                            {st.full_name} <span className="font-mono text-[11px] text-slate-400">@{st.username}</span>
                          </div>
                          <div className="mt-0.5 text-slate-600">{st.reason}</div>
                          <div className="mt-1 text-[11px] text-emerald-700"><strong>Thế mạnh:</strong> {st.strengths}</div>
                          <div className="text-[11px] text-amber-700"><strong>Cần rèn thêm:</strong> {st.focusAreas}</div>
                        </div>
                      ))}
                      {!aiAnalysis.officialTeam?.length && <p className="text-xs text-slate-400">Chưa có ứng viên đạt ngưỡng đội tuyển.</p>}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
                    <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-amber-800">
                      <TrendingUp className="h-4 w-4" /> Tiến bộ nổi bật &amp; Dự bị
                    </h4>
                    <div className="space-y-2">
                      {(aiAnalysis.mostImproved || []).map((st, idx) => (
                        <div key={`imp-${idx}`} className="rounded-xl bg-white p-2.5 text-xs shadow-xs">
                          <div className="font-bold text-slate-900">
                            {st.full_name} <span className="font-mono text-[11px] text-slate-400">@{st.username}</span>
                          </div>
                          <div className="mt-0.5 text-emerald-700">{st.progressNote}</div>
                        </div>
                      ))}
                      {(aiAnalysis.reserveTeam || []).slice(0, 3).map((st, idx) => (
                        <div key={`res-${idx}`} className="rounded-xl bg-white p-2.5 text-xs shadow-xs">
                          <div className="font-bold text-slate-900">
                            {st.full_name} <span className="font-mono text-[11px] text-slate-400">@{st.username}</span>
                          </div>
                          <div className="mt-0.5 text-slate-600">{st.reason} — {st.potential}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {!!aiAnalysis.recommendedExercisesToAssign?.length && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="mb-2 text-xs font-bold text-slate-800">Đề xuất bài tập Scratch nên giao thêm (bấm để AI soạn ngay):</div>
                    <div className="grid gap-2.5 md:grid-cols-3">
                      {aiAnalysis.recommendedExercisesToAssign.map((rec, idx) => (
                        <div key={idx} className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3 text-xs">
                          <div>
                            <span className="inline-block rounded-md bg-[#FF8C1A] px-2 py-0.5 text-[10px] font-bold text-white">
                              {rec.topic} • {rec.level}
                            </span>
                            <div className="mt-1.5 font-bold text-slate-900">{rec.title}</div>
                            <p className="mt-1 text-[11px] text-slate-500">{rec.why}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              jumpToAuthorWithContext({
                                exerciseMode: rec.mode || (rec.topic === 'Giải toán' ? 'io' : 'drawing'),
                                grade: gradeFilter !== 'all' ? Number(gradeFilter) : 8,
                                level: rec.level,
                                topic: rec.topic,
                                focusSkills: rec.title
                              })
                            }
                            className="mt-2.5 inline-flex items-center justify-center gap-1 rounded-lg bg-blue-50 py-1.5 text-[11px] font-bold text-[#4C97FF] hover:bg-blue-100"
                          >
                            <Wand2 className="h-3.5 w-3.5" />
                            Soạn ngay đề này bằng AI
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Ranking Table */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Bảng Xếp hạng Tuyển chọn &amp; Xu hướng Tiến bộ ({rankedStudents.length} học sinh)
              </h3>
              <span className="text-xs text-slate-500">
                Thang 0–100 (35đ chất lượng bài • 25đ số bài đạt • 15đ bài nâng cao • 15đ XP/lý thuyết • 10đ tiến bộ)
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                  <tr>
                    <th className="px-3 py-3">#</th>
                    <th className="px-3 py-3">Học sinh</th>
                    <th className="px-3 py-3">Điểm Tuyển chọn</th>
                    <th className="px-3 py-3">Xếp loại</th>
                    <th className="px-3 py-3">ĐTB / Bài đạt</th>
                    <th className="px-3 py-3">Xu hướng Tiến bộ</th>
                    <th className="px-3 py-3">Nhận xét &amp; Bồi dưỡng</th>
                    <th className="px-3 py-3 text-right">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rankedStudents.map((st, idx) => {
                    const weakTopic = st.weakTopics[0] || 'Vẽ hình';
                    const suggestedMode = weakTopic === 'Giải toán' ? 'io' : 'drawing';
                    return (
                      <tr key={st.id} className="hover:bg-slate-50">
                        <td className="px-3 py-3 font-bold text-slate-500">{idx + 1}</td>
                        <td className="px-3 py-3">
                          <div className="font-bold text-slate-900">{st.full_name}</div>
                          <div className="text-[11px] text-slate-400">
                            @{st.username} • Lớp {st.class_name || st.grade} (Khối {st.grade}) • {st.xp} XP
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <span className="w-8 font-display text-sm font-bold text-slate-900">{st.selectionScore}</span>
                            <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${st.selectionScore}%`,
                                  backgroundColor:
                                    st.selectionScore >= 65 ? '#0FBD8C' : st.selectionScore >= 38 ? '#FFAB19' : '#94A3B8'
                                }}
                              />
                            </div>
                          </div>
                          <div className="mt-0.5 text-[10px] text-slate-400">
                            {st.perfect_count} bài 10đ • {st.advanced_passed} bài nâng cao
                          </div>
                        </td>
                        <td className="px-3 py-3">{tierBadge(st.tier, st.tierLabel)}</td>
                        <td className="px-3 py-3 font-bold text-slate-800">
                          {st.avg_best_score != null ? `${st.avg_best_score}/10` : '—'} • {st.passed_exercises} bài
                        </td>
                        <td className="px-3 py-3">
                          <div
                            className={`inline-flex items-center gap-1 font-bold ${
                              st.trendDelta >= 0.3
                                ? 'text-emerald-600'
                                : st.trendDelta <= -0.5
                                ? 'text-rose-600'
                                : 'text-slate-600'
                            }`}
                          >
                            {st.trendDelta >= 0.3 && <TrendingUp className="h-3.5 w-3.5" />}
                            {st.trendDelta <= -0.5 && <TrendingDown className="h-3.5 w-3.5" />}
                            {st.trendLabel}
                            {st.trendDelta !== 0 && ` (${st.trendDelta > 0 ? '+' : ''}${st.trendDelta})`}
                          </div>
                        </td>
                        <td className="max-w-xs px-3 py-3 text-[11px] text-slate-600">{st.recommendationHint}</td>
                        <td className="px-3 py-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              jumpToAuthorWithContext({
                                exerciseMode: suggestedMode,
                                grade: st.grade || 7,
                                level: st.tier === 'DoiTuyen' ? 'nang-cao' : 'kha',
                                topic: weakTopic,
                                focusSkills: st.recommendationHint
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11px] font-bold text-[#4C97FF] hover:bg-blue-100"
                          >
                            <Wand2 className="h-3 w-3" />
                            Giao đề AI
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODE 2: AI GEMINI SCRATCH AUTHORING */}
      {mode === 'ai-author' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleGenerateExercise} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
            <div>
              <h3 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
                <Wand2 className="h-5 w-5 text-[#4C97FF]" />
                AI Gemini Soạn Bài Tập Scratch
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                AI tự sinh đề bài, khung khối khởi đầu, bộ khối lời giải mẫu và chạy kiểm thử qua Auto-Grader 2 lớp đạt 10/10 trước khi xuất bản.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'drawing', label: 'Vẽ hình / Hoa văn (Bút vẽ)', icon: PenTool, color: '#0FBD8C' },
                { id: 'io', label: 'Giải toán / Logic (Hỏi & Trả lời)', icon: Calculator, color: '#FF8C1A' }
              ].map((item) => {
                const Icon = item.icon;
                const active = genForm.mode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setGenForm({
                        ...genForm,
                        mode: item.id,
                        topic: item.id === 'io' ? 'Giải toán' : 'Vẽ hình'
                      })
                    }
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                      active ? 'text-white shadow-sm' : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                    style={active ? { backgroundColor: item.color, borderColor: item.color } : undefined}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-slate-700">Khối lớp</label>
                <select
                  value={genForm.grade}
                  onChange={(e) => setGenForm({ ...genForm, grade: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-bold"
                >
                  {[6, 7, 8, 9].map((g) => (
                    <option key={g} value={g}>Khối {g}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">Cấp độ</label>
                <select
                  value={genForm.level}
                  onChange={(e) => setGenForm({ ...genForm, level: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-bold"
                >
                  <option value="co-ban">Cơ bản</option>
                  <option value="kha">Khá</option>
                  <option value="nang-cao">Nâng cao</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">Chuyên đề</label>
                <select
                  value={genForm.topic}
                  onChange={(e) => setGenForm({ ...genForm, topic: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-bold"
                >
                  <option value="Vẽ hình">Vẽ hình</option>
                  <option value="Hoa văn">Hoa văn</option>
                  <option value="Giải toán">Giải toán</option>
                  <option value="Ôn thi Tin học trẻ">Ôn thi Tin học trẻ</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">Gợi ý chủ đề nhanh &amp; Kỹ năng trọng tâm</label>
              <textarea
                rows={2}
                value={genForm.focusSkills}
                onChange={(e) => setGenForm({ ...genForm, focusSkills: e.target.value })}
                placeholder="VD: Vẽ bông hoa 12 cánh hình vuông xoay 30 độ đổi màu bút..."
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#4C97FF]"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {(SCRATCH_PRESETS[genForm.mode] || []).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setGenForm({ ...genForm, focusSkills: preset })}
                    className="rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600 hover:bg-blue-50 hover:text-[#4C97FF]"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </div>

            {genError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {genError}
              </div>
            )}

            <button
              type="submit"
              disabled={generating}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#4C97FF] py-3 text-xs font-bold text-white shadow hover:bg-blue-600 disabled:opacity-60"
            >
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {generating ? 'Gemini AI đang soạn khối lệnh & chấm thử...' : 'AI Gemini Tạo Đề + Khối mẫu + Máy chấm'}
            </button>
          </form>

          {/* Preview & Published Link Result */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7 space-y-4">
            {publishedExercise && (() => {
              const links = buildScratchExerciseLinks(publishedExercise.slug);
              return (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs space-y-2.5">
                  <div className="flex items-center gap-2 font-bold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    Đã xuất bản bài &ldquo;{publishedExercise.title}&rdquo; — Link giao cho học sinh:
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      readOnly
                      value={links.url}
                      onClick={(e) => e.target.select()}
                      className="flex-1 min-w-[220px] rounded-xl border border-emerald-300 bg-white px-3 py-1.5 font-mono text-[11px] text-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() => handleCopyLink(links.url, `pub-${publishedExercise.slug}`)}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#4C97FF] px-3 py-1.5 font-bold text-white hover:bg-blue-600"
                    >
                      {copiedKey === `pub-${publishedExercise.slug}` ? (
                        <><Check className="h-3.5 w-3.5" /> Đã chép Link</>
                      ) : (
                        <><Copy className="h-3.5 w-3.5" /> Sao chép Link</>
                      )}
                    </button>
                    <Link
                      to={links.route}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#0FBD8C] px-3 py-1.5 font-bold text-white hover:bg-emerald-600"
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> Mở bài làm thử
                    </Link>
                  </div>
                </div>
              );
            })()}

            {!generatedBundle ? (
              <div className="flex h-full min-h-[340px] flex-col items-center justify-center text-center text-slate-400">
                <Blocks className="mb-3 h-10 w-10 text-blue-200" />
                <p className="font-display text-base font-bold text-slate-600">Chưa có bản nháp bài tập Scratch AI</p>
                <p className="mt-1 max-w-md text-xs">
                  Chọn dạng bài bên trái rồi bấm tạo đề. Hệ thống sẽ biên dịch ra khối Scratch Blockly thật và chạy kiểm thử qua Auto-Grader 2 lớp ngay tại đây trước khi xuất bản.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="flex-1 min-w-[240px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
                        Lớp {generatedBundle.exercise.grade} • {generatedBundle.exercise.topic}
                      </span>
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-[#4C97FF]">
                        Model: {generatedBundle.modelUsed}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          generatedBundle.verification?.solutionPassed
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        Lời giải mẫu: {generatedBundle.verification?.solutionScore}/10 ({generatedBundle.verification?.blockCount} khối) • Đề gốc: {generatedBundle.verification?.starterScore}/10
                      </span>
                    </div>

                    <input
                      type="text"
                      value={generatedBundle.exercise.title}
                      onChange={(e) =>
                        setGeneratedBundle({
                          ...generatedBundle,
                          exercise: { ...generatedBundle.exercise, title: e.target.value }
                        })
                      }
                      className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-1.5 font-display text-base font-bold text-slate-900"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handlePublishExercise}
                    disabled={publishing}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0FBD8C] px-4 py-2.5 text-xs font-bold text-white shadow hover:bg-emerald-600 disabled:opacity-60"
                  >
                    {publishing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Award className="h-4 w-4" />}
                    Xuất bản cho Học sinh
                  </button>
                </div>

                <p className="text-xs leading-relaxed text-slate-600">{generatedBundle.exercise.description}</p>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl bg-slate-50 p-3.5 text-xs">
                    <div className="mb-1.5 font-bold text-slate-800">
                      Yêu cầu đề bài ({generatedBundle.exercise.requirements?.length || 0}):
                    </div>
                    <ul className="list-disc space-y-1 pl-4 text-slate-600">
                      {(generatedBundle.exercise.requirements || []).map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-2xl bg-emerald-50/50 p-3.5 text-xs">
                    <div className="mb-1.5 font-bold text-emerald-700">Kết quả chạy thử Auto-Grader 2 lớp:</div>
                    <div className="max-h-40 space-y-1 overflow-y-auto pr-1 text-[11px]">
                      {(generatedBundle.verification?.layer1 || []).map((c, i) => (
                        <div key={`l1-${i}`} className={c.passed ? 'text-emerald-800' : 'text-rose-700'}>
                          {c.passed ? '✓' : '✗'} <strong>L1:</strong> {c.label}
                        </div>
                      ))}
                      {(generatedBundle.verification?.layer2 || []).map((c, i) => (
                        <div key={`l2-${i}`} className={c.passed ? 'text-emerald-800' : 'text-rose-700'}>
                          {c.passed ? '✓' : '✗'} <strong>L2:</strong> {c.label}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Published AI & Custom Scratch Exercise Links Tracker */}
          <div className="lg:col-span-12 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
                  <Link2 className="h-4 w-4 text-[#4C97FF]" />
                  Danh sách Bài tập AI &amp; Giáo viên đã xuất bản ({customExercises.length})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Kiểm soát toàn bộ link bài tập Scratch đã tạo bằng AI để gửi nhanh cho học sinh hoặc mở làm thử / xóa khi cần.
                </p>
              </div>
            </div>

            {customExercises.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-xs text-slate-500">
                Chưa có bài tập AI / tùy chỉnh nào được xuất bản. Sau khi bấm <strong>Xuất bản cho Học sinh</strong>, đường dẫn giao bài sẽ tự lưu tại đây.
              </div>
            ) : (
              <div className="space-y-2.5">
                {customExercises.map((ex) => {
                  const links = buildScratchExerciseLinks(ex.slug);
                  return (
                    <div
                      key={ex.id}
                      className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="rounded-full bg-indigo-100 text-[#4C97FF] px-2.5 py-0.5 font-bold">
                            {ex.createdByAi || String(ex.slug || '').startsWith('ai-') ? '🤖 Bài AI Gemini' : '✏️ Bài GV tạo'}
                          </span>
                          <span className="rounded-full bg-white border border-slate-200 px-2.5 py-0.5 font-semibold text-slate-700">
                            Lớp {ex.grade} • {ex.topic} • +{ex.xp_reward} XP
                          </span>
                          <code className="text-[10px] text-slate-500">Slug: {ex.slug}</code>
                        </div>
                        <div className="font-bold text-sm text-slate-900 truncate">{ex.title}</div>
                        <input
                          readOnly
                          value={links.url}
                          onClick={(e) => e.target.select()}
                          className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-mono text-slate-700"
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopyLink(links.url, `list-${ex.slug}`)}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#4C97FF] px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-600"
                        >
                          {copiedKey === `list-${ex.slug}` ? (
                            <><Check className="h-3.5 w-3.5" /> Đã chép Link</>
                          ) : (
                            <><Copy className="h-3.5 w-3.5" /> Copy Link</>
                          )}
                        </button>
                        <Link
                          to={links.route}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#0FBD8C] px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-600"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Mở bài
                        </Link>
                        <button
                          type="button"
                          onClick={async () => {
                            if (window.confirm(`Xóa bài tập "${ex.title}" khỏi hệ thống?`)) {
                              await apiRequest(`/api/exercises/${ex.id}`, { method: 'DELETE' });
                              await onExerciseDeleted?.();
                            }
                          }}
                          className="rounded-xl border border-rose-200 bg-white p-2 text-rose-600 hover:bg-rose-50"
                          title="Xóa bài tập"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
