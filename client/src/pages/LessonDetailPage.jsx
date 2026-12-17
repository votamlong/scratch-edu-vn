import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Blocks,
  CheckCircle2,
  Lightbulb,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  HelpCircle
} from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { SCRATCH_COLORS } from '../scratch/scratchBlocks.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function LessonDetailPage() {
  const { slug } = useParams();
  const { user, refreshMe } = useAuth();

  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [traceIdx, setTraceIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLoading(true);
    setTraceIdx(0);
    setAnswers({});
    setQuizResult(null);
    apiRequest(`/api/lessons/${slug}`)
      .then((d) => setLesson(d.lesson))
      .catch(() => setLesson(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return <div className="max-w-4xl mx-auto px-4 py-16 text-center text-slate-500">Đang tải nội dung bài học...</div>;
  }
  if (!lesson) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-slate-600 font-semibold">Không tìm thấy bài học này.</p>
        <Link to="/ly-thuyet" className="text-[#4C97FF] font-bold hover:underline">← Quay lại danh sách bài học</Link>
      </div>
    );
  }

  const { content, quiz } = lesson;
  const traceSteps = content.traceDemo?.steps || [];
  const currentTrace = traceSteps[traceIdx] || null;

  const handleSubmitQuiz = async () => {
    let correct = 0;
    quiz.forEach((q, idx) => {
      if (answers[idx] === q.correct) correct++;
    });

    setQuizResult({ correct, total: quiz.length, earnedXp: 0 });
    if (user) {
      setSaving(true);
      try {
        const res = await apiRequest(`/api/lessons/${lesson.id}/complete`, {
          method: 'POST',
          body: JSON.stringify({ quiz_score: correct, quiz_total: quiz.length })
        });
        setQuizResult({ correct, total: quiz.length, earnedXp: res.earnedXp || 0 });
        await refreshMe();
      } catch {
        // ignore save error
      } finally {
        setSaving(false);
      }
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6 pb-16">
      <Link to="/ly-thuyet" className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-[#4C97FF]">
        <ArrowLeft className="w-4 h-4" /> Quay lại Lộ trình Lý thuyết
      </Link>

      {/* Header Card */}
      <div className="bg-gradient-to-r from-[#4C97FF] to-[#7C66FF] text-white rounded-3xl p-6 sm:p-8 shadow-lg space-y-3">
        <div className="flex flex-wrap gap-2 text-xs font-bold">
          <span className="bg-white/20 px-3 py-1 rounded-full">Lớp {lesson.grade}</span>
          <span className="bg-white/20 px-3 py-1 rounded-full">{lesson.module_name}</span>
          {lesson.progress?.completed ? (
            <span className="bg-emerald-400 text-slate-900 px-3 py-1 rounded-full inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Đã hoàn thành
            </span>
          ) : null}
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold">{lesson.title}</h1>
        <p className="text-white/90 text-sm sm:text-base">{lesson.summary}</p>
      </div>

      {/* Objectives */}
      {content.objectives?.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5 space-y-2">
          <h2 className="font-display font-bold text-blue-900 flex items-center gap-2 text-lg">
            <Target className="w-5 h-5 text-[#4C97FF]" /> Mục tiêu bài học
          </h2>
          <ul className="space-y-1.5 text-sm text-blue-900/90">
            {content.objectives.map((obj, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#4C97FF] shrink-0 mt-0.5" />
                <span>{obj}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Theory Sections with Visual Scratch Blocks */}
      <div className="space-y-5">
        {(content.sections || []).map((sec, idx) => (
          <section key={idx} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h2 className="font-display text-xl font-bold text-slate-900">{sec.heading}</h2>
            <p className="text-slate-700 leading-relaxed whitespace-pre-line">{sec.body}</p>

            {/* Scratch 3.0 Visual Blocks */}
            {sec.blocks?.length > 0 && (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Minh họa khối lệnh Scratch 3.0
                </div>
                {sec.blocks.map((b, bi) => {
                  const bg = SCRATCH_COLORS[b.category] || '#4C97FF';
                  const darkText = b.category === 'events';
                  return (
                    <div
                      key={bi}
                      className={`px-3.5 py-2 rounded-xl font-bold text-sm shadow-sm w-fit max-w-full ${
                        darkText ? 'text-slate-900' : 'text-white'
                      }`}
                      style={{ backgroundColor: bg }}
                    >
                      {b.text}
                    </div>
                  );
                })}
              </div>
            )}

            {sec.tip && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-start gap-2.5 text-sm text-amber-900">
                <Lightbulb className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <span><strong>Mẹo ghi nhớ:</strong> {sec.tip}</span>
              </div>
            )}
          </section>
        ))}
      </div>

      {/* Interactive Step-by-Step Trace Table */}
      {traceSteps.length > 0 && (
        <section className="bg-white rounded-2xl border-2 border-indigo-200 p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                Mô phỏng từng bước (Step-by-step)
              </span>
              <h2 className="font-display text-xl font-bold text-slate-900">{content.traceDemo.title}</h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTraceIdx(0)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Chạy lại
              </button>
              <button
                type="button"
                disabled={traceIdx >= traceSteps.length - 1}
                onClick={() => setTraceIdx((i) => Math.min(traceSteps.length - 1, i + 1))}
                className="inline-flex items-center gap-1 px-4 py-1.5 rounded-xl bg-[#0FBD8C] hover:bg-emerald-600 disabled:opacity-40 text-white text-xs font-bold shadow-sm"
              >
                <Play className="w-3.5 h-3.5 fill-current" /> Bước tiếp theo ({traceIdx + 1}/{traceSteps.length})
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-12 gap-4 items-start">
            {/* Blocks sequence with active highlight */}
            <div className="md:col-span-7 space-y-2">
              {traceSteps.map((st, idx) => {
                const active = idx === traceIdx;
                const bg = SCRATCH_COLORS[st.category] || '#4C97FF';
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setTraceIdx(idx)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-bold transition flex items-center justify-between ${
                      active
                        ? 'ring-4 ring-amber-300 scale-[1.01] shadow-md'
                        : 'opacity-65 hover:opacity-90'
                    } ${st.category === 'events' ? 'text-slate-900' : 'text-white'}`}
                    style={{ backgroundColor: bg }}
                  >
                    <span>Bước {idx + 1}: {st.block}</span>
                    {active && <span className="text-[11px] bg-black/25 text-white px-2 py-0.5 rounded-full">Đang chạy</span>}
                  </button>
                );
              })}
            </div>

            {/* Live Variable Watch Table */}
            {currentTrace && (
              <div className="md:col-span-5 bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Bảng giá trị biến tại Bước {traceIdx + 1}
                </div>
                <div className="space-y-1.5">
                  {Object.entries(currentTrace.vars || {}).map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-sm">
                      <span className="font-semibold text-slate-600">{k}</span>
                      <span className="font-bold text-[#FF8C1A]">{String(v)}</span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-slate-600 bg-indigo-50 border border-indigo-100 rounded-xl p-2.5 leading-relaxed">
                  💡 {currentTrace.note}
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* End-of-Lesson Quick Quiz */}
      {quiz?.length > 0 && (
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
          <h2 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
            <HelpCircle className="w-6 h-6 text-[#9966FF]" />
            Trắc nghiệm nhanh cuối bài
          </h2>

          <div className="space-y-5">
            {quiz.map((q, qi) => (
              <div key={qi} className="space-y-2.5 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-900">
                  Câu {qi + 1}: {q.question}
                </div>
                <div className="grid sm:grid-cols-2 gap-2">
                  {q.options.map((opt, oi) => {
                    const selected = answers[qi] === oi;
                    let cls = 'bg-white border-slate-200 hover:border-[#4C97FF] text-slate-700';
                    if (quizResult) {
                      if (oi === q.correct) cls = 'bg-emerald-50 border-emerald-500 text-emerald-800 font-bold';
                      else if (selected && oi !== q.correct) cls = 'bg-rose-50 border-rose-400 text-rose-700';
                    } else if (selected) {
                      cls = 'bg-blue-50 border-[#4C97FF] text-blue-800 font-bold';
                    }
                    return (
                      <button
                        key={oi}
                        type="button"
                        onClick={() => !quizResult && setAnswers((a) => ({ ...a, [qi]: oi }))}
                        className={`text-left px-3.5 py-2.5 rounded-xl border-2 text-sm transition ${cls}`}
                      >
                        {String.fromCharCode(65 + oi)}. {opt}
                      </button>
                    );
                  })}
                </div>
                {quizResult && (
                  <div className="text-xs text-slate-600 bg-white rounded-lg p-2.5 border border-slate-200">
                    <strong>Giải thích:</strong> {q.explanation}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              disabled={saving || Object.keys(answers).length < quiz.length}
              onClick={handleSubmitQuiz}
              className="bg-[#9966FF] hover:bg-purple-600 disabled:opacity-50 text-white font-bold px-6 py-2.5 rounded-xl shadow-sm transition"
            >
              {saving ? 'Đang lưu kết quả...' : 'Kiểm tra đáp án & Hoàn thành bài học'}
            </button>

            {quizResult && (
              <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2 rounded-xl text-sm font-bold">
                <Sparkles className="w-4 h-4 text-amber-500" />
                Đúng {quizResult.correct}/{quizResult.total} câu!
                {quizResult.earnedXp > 0 && ` (+${quizResult.earnedXp} XP)`}
              </div>
            )}
          </div>
        </section>
      )}

      {/* CTA to Practice Exercise */}
      {lesson.exercise_slug && (
        <div className="bg-gradient-to-r from-[#0FBD8C] to-[#4C97FF] text-white rounded-3xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-white/85">Thực hành ngay kiến thức vừa học</div>
            <h3 className="font-display text-2xl font-bold mt-0.5">Mở Sân chơi Kéo thả Scratch &amp; Tự chấm điểm</h3>
          </div>
          <Link
            to={`/thuc-hanh/${lesson.exercise_slug}`}
            className="shrink-0 bg-[#FFBF00] hover:bg-amber-400 text-slate-900 font-bold px-6 py-3 rounded-2xl shadow-md inline-flex items-center gap-2 transition"
          >
            <Blocks className="w-5 h-5" /> Làm bài tập tương ứng →
          </Link>
        </div>
      )}
    </div>
  );
}
