export const SCRATCH_TOPICS = ['Vẽ hình', 'Hoa văn', 'Giải toán', 'Game', 'Ôn thi Tin học trẻ'];

export function computeScratchStudentAnalytics({
  users = [],
  submissions = [],
  lessonProgress = [],
  exercises = [],
  gradeFilter = 'all'
} = {}) {
  const exMap = new Map((exercises || []).map((e) => [e.id, e]));
  let studentUsers = (users || []).filter((u) => u.role === 'student');

  if (gradeFilter && gradeFilter !== 'all') {
    studentUsers = studentUsers.filter((u) => Number(u.grade) === Number(gradeFilter));
  }

  const students = studentUsers.map((st) => {
    const stSubs = (submissions || [])
      .filter((s) => (s.user_id ?? s.userId) === st.id)
      .map((s) => {
        const exId = s.exercise_id ?? s.exerciseId;
        const ex = exMap.get(exId);
        return {
          id: s.id,
          exerciseId: exId,
          topic: s.topic || ex?.topic || 'Khác',
          level: ex?.level || 'co-ban',
          score: Number(s.score || 0),
          passed: Boolean(s.passed),
          blockCount: Number(s.block_count ?? s.blockCount ?? 0),
          createdAt: s.created_at ?? s.createdAt ?? ''
        };
      })
      .sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));

    const completedLessons = (lessonProgress || []).filter(
      (lp) => (lp.user_id ?? lp.userId) === st.id && Boolean(lp.completed ?? 1)
    ).length;

    const bestByEx = new Map();
    for (const s of stSubs) {
      bestByEx.set(s.exerciseId, Math.max(bestByEx.get(s.exerciseId) || 0, s.score));
    }
    const bestScores = [...bestByEx.values()];
    const avgBestScore = bestScores.length
      ? Number((bestScores.reduce((a, b) => a + b, 0) / bestScores.length).toFixed(2))
      : null;

    const passedExSet = new Set(stSubs.filter((s) => s.passed).map((s) => s.exerciseId));
    const passedExercises = passedExSet.size;
    const perfectCount = [...bestByEx.entries()].filter(([, sc]) => sc >= 10).length;

    // Trend calculation: recent half vs earlier half
    let earlierAvg = null;
    let recentAvg = null;
    let trendDelta = 0;
    let trendLabel = 'Chưa luyện tập';

    if (stSubs.length === 1) {
      recentAvg = Number(stSubs[0].score.toFixed(2));
      trendLabel = 'Mới bắt đầu';
    } else if (stSubs.length >= 2) {
      const mid = Math.floor(stSubs.length / 2);
      const early = stSubs.slice(0, mid);
      const recent = stSubs.slice(mid);
      earlierAvg = Number((early.reduce((a, s) => a + s.score, 0) / early.length).toFixed(2));
      recentAvg = Number((recent.reduce((a, s) => a + s.score, 0) / recent.length).toFixed(2));
      trendDelta = Number((recentAvg - earlierAvg).toFixed(2));

      if (trendDelta >= 1.0) trendLabel = 'Tiến bộ mạnh';
      else if (trendDelta >= 0.3) trendLabel = 'Tiến bộ';
      else if (trendDelta <= -0.5) trendLabel = 'Giảm phong độ';
      else trendLabel = 'Ổn định';
    }

    // Topic mastery map
    const topicStats = {};
    for (const t of SCRATCH_TOPICS) {
      const list = stSubs.filter((s) => s.topic === t);
      if (list.length === 0) {
        topicStats[t] = { attempts: 0, bestScore: null, passedCount: 0 };
      } else {
        topicStats[t] = {
          attempts: list.length,
          bestScore: Math.max(...list.map((x) => x.score)),
          passedCount: new Set(list.filter((x) => x.passed).map((x) => x.exerciseId)).size
        };
      }
    }

    const strongTopics = SCRATCH_TOPICS.filter((t) => (topicStats[t].bestScore ?? 0) >= 8.0);
    const weakTopics = SCRATCH_TOPICS.filter((t) => topicStats[t].bestScore === null || topicStats[t].bestScore < 7.5);

    const advancedPassed = [...passedExSet].filter((exId) => {
      const ex = exMap.get(exId);
      return ex && (ex.level === 'nang-cao' || ex.topic === 'Ôn thi Tin học trẻ');
    }).length;

    // Composite Selection Score (0..100) for Tin hoc tre / Scratch THCS
    const masteryPart = avgBestScore !== null ? (avgBestScore / 10) * 35 : 0; // 35 pts
    const breadthPart = Math.min(1, passedExercises / 5) * 25; // 25 pts
    const advancedPart = advancedPassed >= 2 ? 15 : advancedPassed === 1 ? 10 : strongTopics.length >= 2 ? 5 : 0; // 15 pts
    const xp = Number(st.xp || 0);
    const engagementPart = Math.min(1, (xp / 500) * 0.65 + (completedLessons / 6) * 0.35) * 15; // 15 pts
    const trendPart =
      stSubs.length === 0
        ? 0
        : stSubs.length === 1
        ? recentAvg >= 8
          ? 6
          : 4
        : Math.max(0, Math.min(10, 5 + trendDelta * 2.5)); // 10 pts

    const selectionScore = Math.round(
      Math.max(0, Math.min(100, masteryPart + breadthPart + advancedPart + engagementPart + trendPart))
    );

    let tier = 'CanBoiDuong';
    let tierLabel = 'Cần bồi dưỡng nền';
    if (selectionScore >= 65 && (avgBestScore ?? 0) >= 8.0 && passedExercises >= 2) {
      tier = 'DoiTuyen';
      tierLabel = 'Đề xuất ĐỘI TUYỂN';
    } else if (selectionScore >= 38 || (trendDelta >= 0.4 && passedExercises >= 1) || (avgBestScore ?? 0) >= 8.0) {
      tier = 'TiemNang';
      tierLabel = 'Tiềm năng / Dự bị';
    }

    let recommendationHint = '';
    if (stSubs.length === 0) {
      recommendationHint = 'Chưa nộp bài Scratch; nên giao bài Cơ bản chủ đề Vẽ hình để đánh giá ban đầu.';
    } else if (tier === 'DoiTuyen') {
      recommendationHint = weakTopics.length
        ? `Nổi bật ở ${strongTopics.join(', ') || 'các bài đã làm'}; nên luyện thêm ${weakTopics[0]} (mức Nâng cao) để hoàn thiện kỹ năng thi Tin học trẻ.`
        : `Thành thạo đa dạng chuyên đề Scratch (${strongTopics.join(', ')}), rất phù hợp dự thi Tin học trẻ.`;
    } else if (trendDelta >= 0.4) {
      recommendationHint = `Đang tiến bộ (+${trendDelta}đ); nên thử thách thêm bài Khá/Nâng cao chuyên đề ${weakTopics[0] || 'Giải toán'}.`;
    } else {
      recommendationHint = `Nên củng cố vòng lặp & tư duy logic ở chuyên đề ${weakTopics[0] || 'Vẽ hình'}.`;
    }

    return {
      id: st.id,
      username: st.username,
      full_name: st.full_name ?? st.fullName,
      grade: st.grade,
      class_name: st.class_name ?? st.className,
      xp,
      badges: Array.isArray(st.badges) ? st.badges : [],
      completed_lessons: completedLessons,
      total_submissions: stSubs.length,
      passed_exercises: passedExercises,
      perfect_count: perfectCount,
      advanced_passed: advancedPassed,
      avg_best_score: avgBestScore,
      topicStats,
      strongTopics,
      weakTopics,
      earlierAvg,
      recentAvg,
      trendDelta,
      trendLabel,
      selectionScore,
      tier,
      tierLabel,
      recommendationHint,
      lastSubmittedAt: stSubs.length ? stSubs[stSubs.length - 1].createdAt : null
    };
  });

  students.sort(
    (a, b) =>
      b.selectionScore - a.selectionScore ||
      (b.avg_best_score ?? 0) - (a.avg_best_score ?? 0) ||
      b.xp - a.xp
  );

  const topicAverages = {};
  for (const t of SCRATCH_TOPICS) {
    const vals = students.map((s) => s.topicStats[t]?.bestScore).filter((v) => v !== null);
    topicAverages[t] = vals.length ? Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2)) : null;
  }

  return {
    students,
    summary: {
      totalStudents: students.length,
      teamCandidatesCount: students.filter((s) => s.tier === 'DoiTuyen').length,
      reserveCandidatesCount: students.filter((s) => s.tier === 'TiemNang').length,
      mostImprovedCount: students.filter((s) => s.trendDelta >= 0.3).length,
      needSupportCount: students.filter((s) => s.tier === 'CanBoiDuong').length,
      topicAverages
    }
  };
}

export function buildFallbackScratchTeamAnalysis(analytics) {
  const list = analytics?.students || [];
  const official = list.filter((s) => s.tier === 'DoiTuyen').slice(0, 6);
  const reserve = list.filter((s) => s.tier === 'TiemNang').slice(0, 6);
  const improved = [...list]
    .filter((s) => s.trendDelta > 0 || (s.total_submissions >= 2 && (s.avg_best_score ?? 0) >= 7.5))
    .sort((a, b) => b.trendDelta - a.trendDelta || (b.avg_best_score ?? 0) - (a.avg_best_score ?? 0))
    .slice(0, 5);
  const support = list.filter((s) => s.tier === 'CanBoiDuong').slice(0, 6);

  const missingTopics = new Set();
  for (const s of [...official, ...reserve]) {
    for (const w of s.weakTopics || []) missingTopics.add(w);
  }
  const focusList = missingTopics.size ? [...missingTopics] : ['Giải toán', 'Ôn thi Tin học trẻ'];

  return {
    source: 'local-heuristic',
    summaryOverview:
      list.length === 0
        ? 'Chưa có học sinh nào trong bộ lọc khối lớp hiện tại.'
        : `Hệ thống đã phân tích ${list.length} học sinh dựa trên điểm tự chấm 2 lớp (cấu trúc khối + chạy kiểm thử Sandbox Scratch), số chuyên đề đạt, điểm XP và xu hướng tiến bộ. Hiện có ${official.length} ứng viên Đội tuyển và ${reserve.length} học sinh tiềm năng/dự bị.`,
    officialTeam: official.map((s) => ({
      username: s.username,
      full_name: s.full_name,
      reason: `Điểm tuyển chọn ${s.selectionScore}/100, ĐTB ${s.avg_best_score ?? 0}/10, đạt ${s.passed_exercises} bài (${s.xp} XP).`,
      strengths: s.strongTopics.length ? s.strongTopics.join(', ') : 'Nền tảng vững',
      focusAreas: s.weakTopics.length ? `Rèn thêm ${s.weakTopics[0]} mức Nâng cao` : 'Luyện đề tổng hợp Tin học trẻ giới hạn số khối'
    })),
    reserveTeam: reserve.map((s) => ({
      username: s.username,
      full_name: s.full_name,
      reason: `Điểm tuyển chọn ${s.selectionScore}/100 (${s.trendLabel}).`,
      potential: s.recommendationHint
    })),
    mostImproved: improved.map((s) => ({
      username: s.username,
      full_name: s.full_name,
      progressNote:
        s.trendDelta > 0
          ? `Tăng +${s.trendDelta} điểm ở các lần nộp gần đây (TB gần đây ${s.recentAvg}/10).`
          : `Duy trì kết quả ổn định qua ${s.total_submissions} lượt nộp (TB ${s.avg_best_score ?? 0}/10).`
    })),
    needSupport: support.map((s) => ({
      username: s.username,
      full_name: s.full_name,
      weakTopics: s.weakTopics.slice(0, 2).join(', ') || 'Chưa làm đủ bài',
      recommendedAction: s.recommendationHint
    })),
    recommendedExercisesToAssign: focusList.slice(0, 3).map((topic) => ({
      topic,
      level: official.length > 0 ? 'nang-cao' : 'kha',
      mode: topic === 'Giải toán' ? 'io' : 'drawing',
      title:
        topic === 'Vẽ hình'
          ? 'Vẽ đa giác đều và hình sao lồng nhau bằng vòng lặp'
          : topic === 'Hoa văn'
          ? 'Vẽ hoa văn Mandala lặp lồng nhau đổi màu bút'
          : topic === 'Giải toán'
          ? 'Tính tổng và kiểm tra điều kiện số học'
          : 'Bài toán tổng hợp ôn thi Tin học trẻ THCS',
      why: `Tăng cường kỹ năng chuyên đề ${topic} cho học sinh mục tiêu đội tuyển.`
    }))
  };
}
