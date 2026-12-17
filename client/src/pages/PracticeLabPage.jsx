import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Flag,
  Square,
  StepForward,
  RotateCcw,
  Lightbulb,
  CheckCircle2,
  XCircle,
  Download,
  Upload,
  Send,
  Sparkles,
  Wand2,
  ClipboardCheck
} from 'lucide-react';
import ScratchEditor from '../scratch/ScratchEditor.jsx';
import StageCanvas from '../scratch/StageCanvas.jsx';
import { ScratchRuntime, createInitialStageState } from '../scratch/scratchRuntime.js';
import { gradeScratchSubmission } from '../scratch/autoGrader.js';
import {
  exportWorkspaceJson,
  exportWorkspaceSb3,
  importProjectFile
} from '../scratch/sb3Helper.js';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

const SANDBOX_EXERCISE = {
  id: 0,
  slug: 'tu-do',
  title: 'Sân chơi Scratch 3.0 Tự do (Sandbox)',
  grade: 6,
  topic: 'Sáng tạo tự do',
  description: 'Thỏa sức kéo thả mọi khối lệnh chuẩn Scratch 3.0, vẽ hình học, làm toán, hoặc nhập/xuất tệp dự án .sb3 và .json!',
  requirements: [],
  hints: ['Kéo khối "⚑ khi bấm vào cờ xanh" từ nhóm Sự kiện để bắt đầu kịch bản của em.'],
  starterBlocks: {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'event_whenflagclicked',
          x: 40,
          y: 40,
          next: {
            block: {
              type: 'looks_say',
              inputs: { MESSAGE: { shadow: { type: 'scratch_text', fields: { TEXT: 'Xin chào ScratchEdu VN!' } } } }
            }
          }
        }
      ]
    }
  },
  solutionBlocks: null,
  graderConfig: null,
  stageConfig: { costume: 'cat', x: 0, y: 0, direction: 90, showGrid: true, gameMode: 'none' }
};

export default function PracticeLabPage() {
  const { slug } = useParams();
  const isSandbox = !slug || slug === 'tu-do';
  const { user, refreshMe } = useAuth();

  const editorRef = useRef(null);
  const runtimeRef = useRef(null);
  const askResolverRef = useRef(null);
  const fileInputRef = useRef(null);

  const [exercise, setExercise] = useState(isSandbox ? SANDBOX_EXERCISE : null);
  const [recentSubs, setRecentSubs] = useState([]);
  const [loading, setLoading] = useState(!isSandbox);
  const [initialWs, setInitialWs] = useState(isSandbox ? SANDBOX_EXERCISE.starterBlocks : null);
  const [stageState, setStageState] = useState(() => createInitialStageState(SANDBOX_EXERCISE.stageConfig));

  const [isStepMode, setIsStepMode] = useState(false);
  const [activeTab, setActiveTab] = useState('guide'); // 'guide' | 'grade' | 'log'
  const [revealedHints, setRevealedHints] = useState(0);
  const [gradeReport, setGradeReport] = useState(null);
  const [grading, setGrading] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  // Load exercise from backend
  useEffect(() => {
    if (runtimeRef.current) {
      runtimeRef.current.stop();
      runtimeRef.current = null;
    }
    setGradeReport(null);
    setRevealedHints(0);
    setActiveTab('guide');
    setIsStepMode(false);

    if (isSandbox) {
      setExercise(SANDBOX_EXERCISE);
      setInitialWs(SANDBOX_EXERCISE.starterBlocks);
      setStageState(createInitialStageState(SANDBOX_EXERCISE.stageConfig));
      setRecentSubs([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    apiRequest(`/api/exercises/${slug}`)
      .then((d) => {
        setExercise(d.exercise);
        setRecentSubs(d.recentSubmissions || []);
        setInitialWs(d.exercise.starterBlocks);
        setStageState(createInitialStageState(d.exercise.stageConfig || {}));
      })
      .catch(() => setExercise(null))
      .finally(() => setLoading(false));
  }, [slug, isSandbox]);

  // Global keyboard forwarding to ScratchRuntime (Arrow keys + Space)
  useEffect(() => {
    const mapKey = (e) => {
      if (e.key === 'ArrowLeft') return 'left';
      if (e.key === 'ArrowRight') return 'right';
      if (e.key === 'ArrowUp') return 'up';
      if (e.key === 'ArrowDown') return 'down';
      if (e.key === ' ') return 'space';
      return null;
    };
    const onDown = (e) => {
      const k = mapKey(e);
      if (!k || !runtimeRef.current?.state.running) return;
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
      e.preventDefault();
      runtimeRef.current.setKeyState(k, true);
    };
    const onUp = (e) => {
      const k = mapKey(e);
      if (!k || !runtimeRef.current) return;
      runtimeRef.current.setKeyState(k, false);
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (runtimeRef.current) runtimeRef.current.stop();
    };
  }, []);

  const stopProgram = () => {
    if (runtimeRef.current) {
      runtimeRef.current.stop();
      runtimeRef.current = null;
    }
    if (askResolverRef.current) {
      askResolverRef.current('');
      askResolverRef.current = null;
    }
    setIsStepMode(false);
    editorRef.current?.highlightBlock(null);
  };

  const startProgram = (stepMode = false) => {
    stopProgram();
    const wsJson = editorRef.current?.getWorkspaceJson();
    if (!wsJson) return;

    setIsStepMode(stepMode);
    if (stepMode) setActiveTab('log');

    const rt = new ScratchRuntime({
      workspaceJson: wsJson,
      stageConfig: exercise?.stageConfig || {},
      headless: false,
      stepMode,
      onStateChange: (nextState) => setStageState(nextState),
      onHighlightBlock: (blockId) => editorRef.current?.highlightBlock(blockId),
      onAsk: () =>
        new Promise((resolve) => {
          askResolverRef.current = resolve;
        })
    });

    runtimeRef.current = rt;
    rt.runFlagScripts().finally(() => {
      setIsStepMode(false);
    });
  };

  const handleNextStep = () => {
    if (runtimeRef.current && runtimeRef.current.state.running) {
      runtimeRef.current.triggerNextStep();
    } else {
      startProgram(true);
    }
  };

  const handleAnswerSubmit = (val) => {
    if (askResolverRef.current) {
      const res = askResolverRef.current;
      askResolverRef.current = null;
      res(val);
    }
  };

  const handleReset = () => {
    stopProgram();
    if (exercise?.starterBlocks) {
      editorRef.current?.loadWorkspaceJson(exercise.starterBlocks);
      setStageState(createInitialStageState(exercise.stageConfig || {}));
      showToast('Đã khôi phục khối lệnh ban đầu.');
    }
  };

  const handleLoadSolution = () => {
    stopProgram();
    if (exercise?.solutionBlocks) {
      editorRef.current?.loadWorkspaceJson(exercise.solutionBlocks);
      setStageState(createInitialStageState(exercise.stageConfig || {}));
      showToast('Đã nạp bài giải mẫu chuẩn Scratch 3.0! Bấm Cờ Xanh hoặc Nộp bài để xem kết quả.');
    }
  };

  const handleGradeAndSubmit = async () => {
    if (!exercise || isSandbox) return;
    stopProgram();
    const wsJson = editorRef.current?.getWorkspaceJson();
    if (!wsJson) return;

    setGrading(true);
    setActiveTab('grade');

    try {
      // 1. Run visual preview right away for drawing exercises so students see their shape!
      if (exercise.graderConfig?.type === 'drawing') {
        const previewRt = new ScratchRuntime({
          workspaceJson: wsJson,
          stageConfig: exercise.stageConfig || {},
          headless: true,
          maxSteps: 6000
        });
        const finalSt = await previewRt.runFlagScripts();
        setStageState(finalSt);
      }

      // 2. Run 2-Layer Auto-Grader
      const report = await gradeScratchSubmission(wsJson, exercise);
      let serverMeta = null;

      if (user && exercise.id > 0) {
        serverMeta = await apiRequest(`/api/exercises/${exercise.id}/submit`, {
          method: 'POST',
          body: JSON.stringify({
            blocks_json: wsJson,
            score: report.score,
            passed: report.passed,
            block_count: report.blockCount,
            report
          })
        });
        await refreshMe();
        // Refresh recent submissions
        const refreshed = await apiRequest(`/api/exercises/${slug}`);
        setRecentSubs(refreshed.recentSubmissions || []);
      }

      setGradeReport({
        ...report,
        earnedXp: serverMeta?.earnedXp || 0,
        savedToDb: Boolean(serverMeta)
      });
    } catch (err) {
      showToast(`Lỗi chấm bài: ${err.message}`);
    } finally {
      setGrading(false);
    }
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const wsJson = await importProjectFile(file);
      editorRef.current?.loadWorkspaceJson(wsJson);
      showToast(`Đã nhập dự án "${file.name}" thành công!`);
    } catch (err) {
      showToast(err.message);
    } finally {
      e.target.value = '';
    }
  };

  if (loading) {
    return <div className="p-16 text-center text-slate-500">Đang khởi tạo Phòng thực hành Scratch 3.0...</div>;
  }

  if (!exercise) {
    return (
      <div className="p-16 text-center space-y-3">
        <p className="text-slate-600 font-semibold">Không tìm thấy bài tập này.</p>
        <Link to="/thuc-hanh" className="text-[#4C97FF] font-bold hover:underline">← Quay lại danh sách bài tập</Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1600px] mx-auto px-3 sm:px-4 py-3 space-y-3">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-sm font-semibold px-4 py-3 rounded-2xl shadow-xl border border-slate-700">
          {toast}
        </div>
      )}

      {/* Top Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 px-3.5 py-2.5 shadow-sm flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            to="/thuc-hanh"
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition shrink-0"
            title="Quay lại danh sách bài tập"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate">
                {exercise.title}
              </h1>
              {!isSandbox && (
                <span className="hidden sm:inline-block text-[11px] font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full shrink-0">
                  Lớp {exercise.grade} • {exercise.topic}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Scratch Execution Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => startProgram(false)}
            className="inline-flex items-center gap-1.5 bg-[#0FBD8C] hover:bg-emerald-600 text-white font-bold text-xs sm:text-sm px-3.5 py-2 rounded-xl shadow-sm transition"
            title="Chạy kịch bản (Cờ Xanh)"
          >
            <Flag className="w-4 h-4 fill-current" /> Cờ Xanh
          </button>

          <button
            type="button"
            onClick={handleNextStep}
            className={`inline-flex items-center gap-1.5 font-bold text-xs sm:text-sm px-3 py-2 rounded-xl border transition ${
              isStepMode
                ? 'bg-amber-400 border-amber-500 text-slate-900 shadow-sm'
                : 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-800'
            }`}
            title="Chạy từng khối lệnh và làm sáng khối đang thực thi"
          >
            <StepForward className="w-4 h-4" />
            {isStepMode ? 'Bước tiếp' : 'Từng bước'}
          </button>

          <button
            type="button"
            onClick={stopProgram}
            className="inline-flex items-center gap-1 bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs sm:text-sm px-3 py-2 rounded-xl shadow-sm transition"
            title="Dừng chương trình (Nút Đỏ)"
          >
            <Square className="w-3.5 h-3.5 fill-current" /> Dừng
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs sm:text-sm px-2.5 py-2 rounded-xl transition"
            title="Làm lại từ đầu"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="hidden xl:inline">Làm lại</span>
          </button>

          {/* Import / Export .sb3 & .json */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".sb3,.json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs px-2.5 py-2 rounded-xl transition"
            title="Nhập dự án từ file .sb3 hoặc .json"
          >
            <Upload className="w-3.5 h-3.5" /> Nhập .sb3
          </button>
          <button
            type="button"
            onClick={() => exportWorkspaceSb3(editorRef.current?.getWorkspaceJson(), exercise.slug)}
            className="inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs px-2.5 py-2 rounded-xl transition"
            title="Xuất dự án định dạng Scratch 3.0 (.sb3)"
          >
            <Download className="w-3.5 h-3.5" /> Xuất .sb3
          </button>
          <button
            type="button"
            onClick={() => exportWorkspaceJson(editorRef.current?.getWorkspaceJson(), exercise.slug)}
            className="hidden 2xl:inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs px-2.5 py-2 rounded-xl transition"
            title="Xuất dự án JSON"
          >
            .JSON
          </button>

          {!isSandbox && (
            <button
              type="button"
              disabled={grading}
              onClick={handleGradeAndSubmit}
              className="inline-flex items-center gap-1.5 bg-gradient-to-r from-[#4C97FF] to-[#7C66FF] hover:opacity-95 text-white font-bold text-xs sm:text-sm px-4 py-2 rounded-xl shadow-md transition disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              {grading ? 'Đang chấm...' : 'Nộp bài & Tự chấm'}
            </button>
          )}
        </div>
      </div>

      {/* Main Split Workspace: Left Blockly Editor, Right Stage + Auto-Grader */}
      <div className="grid lg:grid-cols-12 gap-3.5 items-stretch">
        {/* Blockly Drag & Drop Area */}
        <div className="lg:col-span-7 xl:col-span-8 h-[600px] lg:h-[calc(100vh-155px)] min-h-[540px]">
          <ScratchEditor ref={editorRef} initialWorkspace={initialWs} />
        </div>

        {/* Stage + Guide / Auto-Grader Panel */}
        <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-3 lg:h-[calc(100vh-155px)] min-h-[540px]">
          {/* 4:3 Stage */}
          <StageCanvas
            stageState={stageState}
            showGridDefault={Boolean(exercise.stageConfig?.showGrid)}
            onAnswerSubmit={handleAnswerSubmit}
          />

          {/* Lower Tabbed Inspector */}
          <div className="flex-1 bg-white rounded-2xl border-2 border-slate-200 shadow-sm flex flex-col overflow-hidden min-h-[240px]">
            <div className="flex border-b border-slate-200 bg-slate-50 px-2 pt-2 gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('guide')}
                className={`px-3 py-2 text-xs font-bold rounded-t-xl transition ${
                  activeTab === 'guide'
                    ? 'bg-white text-[#4C97FF] border-t border-x border-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                📋 Đề bài &amp; Gợi ý
              </button>
              {!isSandbox && (
                <button
                  type="button"
                  onClick={() => setActiveTab('grade')}
                  className={`px-3 py-2 text-xs font-bold rounded-t-xl transition flex items-center gap-1 ${
                    activeTab === 'grade'
                      ? 'bg-white text-[#0FBD8C] border-t border-x border-slate-200'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  Kết quả Tự chấm
                  {gradeReport && (
                    <span
                      className={`ml-1 px-1.5 py-0.2 rounded-full text-[10px] ${
                        gradeReport.passed ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {gradeReport.score}/10
                    </span>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveTab('log')}
                className={`px-3 py-2 text-xs font-bold rounded-t-xl transition ${
                  activeTab === 'log'
                    ? 'bg-white text-amber-600 border-t border-x border-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                🔍 Chạy từng bước
              </button>
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto p-4 text-sm space-y-3">
              {activeTab === 'guide' && (
                <>
                  <p className="text-slate-700 leading-relaxed">{exercise.description}</p>

                  {exercise.requirements?.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Yêu cầu chấm điểm:
                      </div>
                      <ul className="space-y-1.5">
                        {exercise.requirements.map((req, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs text-slate-700 bg-slate-50 p-2 rounded-xl border border-slate-100">
                            <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center shrink-0 text-[11px]">
                              {i + 1}
                            </span>
                            <span>{req}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Progressive Hints + Solution Button */}
                  <div className="pt-2 flex flex-wrap gap-2">
                    {exercise.hints?.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setRevealedHints((h) => Math.min(exercise.hints.length, h + 1))}
                        className="inline-flex items-center gap-1.5 bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-xs px-3 py-2 rounded-xl transition"
                      >
                        <Lightbulb className="w-4 h-4" />
                        Xem gợi ý ({revealedHints}/{exercise.hints.length})
                      </button>
                    )}
                    {exercise.solutionBlocks && (
                      <button
                        type="button"
                        onClick={handleLoadSolution}
                        className="inline-flex items-center gap-1.5 bg-purple-100 hover:bg-purple-200 text-purple-900 font-bold text-xs px-3 py-2 rounded-xl transition"
                        title="Nạp lời giải mẫu để tham khảo và chạy thử"
                      >
                        <Wand2 className="w-4 h-4" /> Nạp lời giải mẫu
                      </button>
                    )}
                  </div>

                  {revealedHints > 0 && (
                    <div className="space-y-1.5">
                      {exercise.hints.slice(0, revealedHints).map((hint, idx) => (
                        <div key={idx} className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-xs text-amber-900">
                          <strong>Gợi ý {idx + 1}:</strong> {hint}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {activeTab === 'grade' && (
                <>
                  {!gradeReport ? (
                    <div className="text-center py-6 space-y-2 text-slate-500 text-xs">
                      <p>Bấm nút <strong>"Nộp bài &amp; Tự chấm"</strong> ở thanh công cụ phía trên để hệ thống kiểm tra cấu trúc khối lệnh và chạy toàn bộ test cases!</p>
                      {recentSubs.length > 0 && (
                        <div className="pt-3 text-left space-y-1.5">
                          <div className="font-bold text-slate-700">Lịch sử nộp gần đây:</div>
                          {recentSubs.map((s) => (
                            <div key={s.id} className="flex items-center justify-between bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
                              <span>{new Date(s.created_at).toLocaleString('vi-VN')}</span>
                              <span className={`font-bold ${s.passed ? 'text-emerald-600' : 'text-rose-600'}`}>
                                {s.score}/10 ({s.block_count} khối)
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {/* Score Banner */}
                      <div
                        className={`rounded-2xl p-3.5 border-2 ${
                          gradeReport.passed
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                            : 'bg-rose-50 border-rose-300 text-rose-900'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="font-display text-2xl font-bold">
                            Điểm: {gradeReport.score} / 10
                          </div>
                          <span
                            className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                              gradeReport.passed ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
                            }`}
                          >
                            {gradeReport.passed ? 'ĐẠT YÊU CẦU ✓' : 'CHƯA ĐẠT'}
                          </span>
                        </div>
                        <p className="text-xs mt-1 leading-relaxed">{gradeReport.summary}</p>
                        <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] font-bold">
                          <span>Tổng số khối: {gradeReport.blockCount}</span>
                          {gradeReport.earnedXp > 0 && (
                            <span className="inline-flex items-center gap-1 bg-amber-300 text-slate-900 px-2 py-0.5 rounded-full">
                              <Sparkles className="w-3 h-3" /> +{gradeReport.earnedXp} XP
                            </span>
                          )}
                          {!user && (
                            <Link to="/dang-nhap" className="underline text-blue-700">
                              Đăng nhập để lưu điểm vào bảng điểm!
                            </Link>
                          )}
                        </div>
                      </div>

                      {/* Layer 1 */}
                      <div className="space-y-1.5">
                        <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Lớp 1: Kiểm tra cấu trúc khối lệnh (30%)
                        </div>
                        {gradeReport.layer1.map((item) => (
                          <div
                            key={item.id}
                            className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 ${
                              item.passed
                                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                                : 'bg-rose-50/70 border-rose-200 text-rose-900'
                            }`}
                          >
                            {item.passed ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            ) : (
                              <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                            )}
                            <div>
                              <div className="font-bold">{item.label}</div>
                              <div className="opacity-85 mt-0.5">{item.hint}</div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Layer 2 */}
                      <div className="space-y-1.5">
                        <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Lớp 2: Kiểm tra kết quả chạy – Test Cases (70%)
                        </div>
                        {gradeReport.layer2.map((item) => (
                          <div
                            key={item.id}
                            className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 ${
                              item.passed
                                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                                : 'bg-rose-50/70 border-rose-200 text-rose-900'
                            }`}
                          >
                            {item.passed ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            ) : (
                              <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                            )}
                            <div>
                              <div className="font-bold">{item.label}</div>
                              <div className="opacity-85 mt-0.5">{item.detail}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {activeTab === 'log' && (
                <div className="space-y-2 text-xs">
                  <div className="text-slate-500">
                    Bấm nút <strong>"Từng bước"</strong> để chạy chậm từng khối lệnh, quan sát khối đang phát sáng màu vàng trên màn hình và sự thay đổi của biến số:
                  </div>
                  {(stageState.stepLog || []).length === 0 ? (
                    <div className="text-center py-6 text-slate-400">Chưa có nhật ký chạy từng bước.</div>
                  ) : (
                    <div className="space-y-1.5">
                      {stageState.stepLog.map((entry, idx) => (
                        <div key={idx} className="bg-slate-50 border border-slate-200 rounded-xl p-2 flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-slate-800">
                            #{entry.step} • {entry.label}
                          </span>
                          <span className="text-slate-500">
                            (x:{entry.x}, y:{entry.y})
                            {Object.keys(entry.vars || {}).length > 0 &&
                              ' | ' +
                                Object.entries(entry.vars)
                                  .map(([k, v]) => `${k}=${v}`)
                                  .join(', ')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
