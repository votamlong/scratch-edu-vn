import { ScratchRuntime } from './scratchRuntime.js';
import { BLOCK_TYPE_LABELS } from './scratchBlocks.js';

function collectBlockStats(workspaceJson) {
  const counts = {};
  let totalBlocks = 0;

  function walk(node, isShadow = false) {
    if (!node || typeof node !== 'object') return;
    if (!isShadow && node.type && node.type !== 'scratch_number' && node.type !== 'scratch_text') {
      totalBlocks++;
      counts[node.type] = (counts[node.type] || 0) + 1;
    }
    if (node.inputs) {
      for (const inp of Object.values(node.inputs)) {
        if (inp?.block) walk(inp.block, false);
        else if (inp?.shadow) walk(inp.shadow, true);
      }
    }
    if (node.next?.block) {
      walk(node.next.block, false);
    }
  }

  for (const top of workspaceJson?.blocks?.blocks || []) {
    walk(top, false);
  }
  return { counts, totalBlocks };
}

function analyzeDrawingGeometry(state) {
  const segs = state.penSegments || [];
  if (segs.length === 0) {
    return {
      segmentCount: 0,
      width: 0,
      height: 0,
      aspectRatio: 0,
      closedDistance: Infinity,
      distinctColors: 0
    };
  }
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const colors = new Set();
  for (const s of segs) {
    minX = Math.min(minX, s.x1, s.x2);
    maxX = Math.max(maxX, s.x1, s.x2);
    minY = Math.min(minY, s.y1, s.y2);
    maxY = Math.max(maxY, s.y1, s.y2);
    colors.add(String(s.color || '#4C97FF').toLowerCase());
  }
  const width = maxX - minX;
  const height = maxY - minY;
  const first = segs[0];
  const last = segs[segs.length - 1];
  const closedDistance = Math.hypot(last.x2 - first.x1, last.y2 - first.y1);
  const aspectRatio = height > 0 ? width / height : 0;

  return {
    segmentCount: segs.length,
    width: Math.round(width),
    height: Math.round(height),
    aspectRatio: Math.round(aspectRatio * 100) / 100,
    closedDistance: Math.round(closedDistance * 10) / 10,
    distinctColors: colors.size
  };
}

export async function gradeScratchSubmission(workspaceJson, exercise) {
  const graderConfig = exercise.graderConfig || {};
  const stageConfig = exercise.stageConfig || {};
  const { counts, totalBlocks } = collectBlockStats(workspaceJson);

  // ==================== LAYER 1: STATIC BLOCK STRUCTURE ====================
  const layer1 = [];
  const required = graderConfig.requiredBlocks || ['event_whenflagclicked'];

  for (const reqType of required) {
    const ok = (counts[reqType] || 0) > 0;
    const label = BLOCK_TYPE_LABELS[reqType] || reqType;
    layer1.push({
      id: `req_${reqType}`,
      label: `Sử dụng khối bắt buộc: "${label}"`,
      passed: ok,
      hint: ok ? 'Đã sử dụng đúng khối lệnh yêu cầu.' : `Hãy kéo thêm khối "${label}" vào kịch bản của em.`
    });
  }

  if (graderConfig.maxBlocks) {
    const withinLimit = totalBlocks > 0 && totalBlocks <= graderConfig.maxBlocks;
    layer1.push({
      id: 'max_blocks',
      label: `Tối ưu số khối lệnh (≤ ${graderConfig.maxBlocks} khối, hiện có ${totalBlocks} khối)`,
      passed: withinLimit,
      hint: withinLimit
        ? 'Chương trình gọn gàng, đạt chuẩn tối ưu!'
        : totalBlocks === 0
          ? 'Chưa có khối lệnh nào trên vùng lập trình.'
          : 'Hãy dùng vòng lặp (Lặp lại) để rút gọn bớt các khối lặp đi lặp lại.'
    });
  }

  // ==================== LAYER 2: DYNAMIC EXECUTION TEST CASES ====================
  const layer2 = [];
  const mode = graderConfig.type || 'drawing';

  if (mode === 'drawing') {
    const rt = new ScratchRuntime({
      workspaceJson,
      stageConfig,
      headless: true,
      maxSteps: 6000
    });
    const state = await rt.runFlagScripts();
    const geom = analyzeDrawingGeometry(state);

    for (const t of graderConfig.tests || []) {
      let passed = false;
      let detail = '';

      if (t.check === 'hasSay') {
        passed = state.sayHistory.length > 0 && state.sayHistory.some((s) => String(s).trim().length > 0);
        detail = passed
          ? `Nhân vật đã nói: "${state.sayHistory[0]}"`
          : 'Chưa thấy nhân vật dùng khối "nói" để chào hỏi.';
      } else if (t.check === 'segmentCountRange') {
        passed = geom.segmentCount >= t.min && geom.segmentCount <= t.max;
        detail = `Đã vẽ ${geom.segmentCount} đoạn nét (yêu cầu từ ${t.min} đến ${t.max} đoạn).`;
      } else if (t.check === 'totalTurnApprox') {
        const diff = Math.abs(state.totalTurn - t.target);
        passed = diff <= (t.tolerance ?? 10);
        detail = `Tổng góc xoay đo được: ${Math.round(state.totalTurn)}° (mục tiêu ${t.target}°).`;
      } else if (t.check === 'closedPath') {
        passed = geom.segmentCount > 0 && geom.closedDistance <= (t.tolerance ?? 8);
        detail = passed
          ? `Đường vẽ khép kín đẹp (sai số ${geom.closedDistance} bước).`
          : `Đường vẽ chưa khép kín (cách điểm đầu ${geom.segmentCount ? geom.closedDistance : '∞'} bước). Kiểm tra lại số lần lặp và góc xoay!`;
      } else if (t.check === 'boundingBoxMin') {
        passed = geom.width >= t.minWidth && geom.height >= t.minHeight;
        detail = `Kích thước hình vẽ: ${geom.width} × ${geom.height} bước.`;
      } else if (t.check === 'aspectRatio') {
        passed = geom.segmentCount > 0 && geom.aspectRatio >= t.min && geom.aspectRatio <= t.max;
        detail = `Tỉ lệ Rộng/Cao đo được: ${geom.aspectRatio} (yêu cầu gần 1.0).`;
      } else if (t.check === 'distinctColors') {
        passed = geom.distinctColors >= t.min;
        detail = `Phát hiện ${geom.distinctColors} màu bút khác nhau (yêu cầu ≥ ${t.min} màu).`;
      } else if (t.check === 'minBlockType') {
        const cnt = counts[t.blockType] || 0;
        passed = cnt >= t.count;
        detail = `Số lượng khối "${BLOCK_TYPE_LABELS[t.blockType] || t.blockType}": ${cnt}/${t.count}.`;
      } else if (t.check === 'hasMyBlock') {
        passed = (counts['procedures_define'] || 0) >= 1 && (counts['procedures_call'] || 0) >= 1;
        detail = passed
          ? 'Đã định nghĩa và gọi thành công Khối của tôi!'
          : 'Cần có ít nhất 1 khối "định nghĩa khối" và 1 khối "gọi khối" trong nhóm Khối của tôi.';
      }

      layer2.push({ id: t.id, label: t.label, passed, detail });
    }
  } else if (mode === 'io') {
    for (const tc of graderConfig.testCases || []) {
      const rt = new ScratchRuntime({
        workspaceJson,
        stageConfig,
        headless: true,
        virtualInputs: tc.inputs || [],
        maxSteps: 6000
      });
      const state = await rt.runFlagScripts();

      let varOk = true;
      let actualVar = undefined;
      if (tc.expectedVar) {
        actualVar = state.variables[tc.expectedVar.name];
        varOk = Number(actualVar) === Number(tc.expectedVar.value);
      }

      let sayOk = true;
      const lastSay = state.sayHistory[state.sayHistory.length - 1] ?? '';
      const allSay = state.sayHistory.join(' | ');
      if (tc.expectedSayContains !== undefined) {
        sayOk = allSay.includes(String(tc.expectedSayContains));
      }

      const passed = varOk && sayOk;
      let detail = '';
      if (passed) {
        detail = `Đạt! Biến ${tc.expectedVar?.name ?? ''} = ${actualVar ?? 'OK'}, Nhân vật nói: "${lastSay}".`;
      } else {
        const parts = [];
        if (!varOk) {
          parts.push(`Biến "${tc.expectedVar.name}" mong đợi ${tc.expectedVar.value} nhưng nhận được ${actualVar ?? 'chưa đặt'}`);
        }
        if (!sayOk) {
          parts.push(`Nhân vật chưa nói ra kết quả "${tc.expectedSayContains}" (đã nói: "${lastSay || 'không có'}")`);
        }
        detail = parts.join('. ') + '.';
      }

      layer2.push({ id: tc.id, label: tc.label, passed, detail });
    }
  } else if (mode === 'game') {
    for (const t of graderConfig.tests || []) {
      let passed = false;
      let detail = '';

      if (t.check === 'initialVar') {
        const rt = new ScratchRuntime({ workspaceJson, stageConfig, headless: true, maxSteps: 120 });
        const st = await rt.runFlagScripts();
        const actual = st.variables[t.name];
        passed = Number(actual) === Number(t.value);
        detail = passed
          ? `Biến "${t.name}" đã được khởi tạo đúng bằng ${t.value}.`
          : `Biến "${t.name}" mong đợi khởi tạo = ${t.value}, nhưng đo được: ${actual ?? 'chưa đặt'}.`;
      } else if (t.check === 'keyMovesX' || t.check === 'keyMovesY') {
        const baseRt = new ScratchRuntime({ workspaceJson, stageConfig, headless: true, maxSteps: 160 });
        const baseSt = await baseRt.runFlagScripts();

        const keyRt = new ScratchRuntime({
          workspaceJson,
          stageConfig,
          headless: true,
          virtualKeys: new Set([t.key]),
          maxSteps: 160
        });
        const keySt = await keyRt.runFlagScripts();

        const delta = t.check === 'keyMovesX' ? keySt.x - baseSt.x : keySt.y - baseSt.y;
        passed = t.direction === 'positive' ? delta > 1 : delta < -1;
        detail = passed
          ? `Giả lập nhấn phím "${t.key}": nhân vật di chuyển chính xác (Δ = ${Math.round(delta)} bước).`
          : `Khi nhấn phím "${t.key}", nhân vật chưa di chuyển đúng hướng mong đợi (Δ = ${Math.round(delta)}).`;
      } else if (t.check === 'collisionUpdatesVar') {
        const baseRt = new ScratchRuntime({ workspaceJson, stageConfig, headless: true, maxSteps: 120 });
        const baseSt = await baseRt.runFlagScripts();

        const hitRt = new ScratchRuntime({
          workspaceJson,
          stageConfig,
          headless: true,
          virtualTouching: new Set([t.target]),
          maxSteps: 120
        });
        const hitSt = await hitRt.runFlagScripts();

        const v0 = Number(baseSt.variables[t.varName] ?? 0);
        const v1 = Number(hitSt.variables[t.varName] ?? 0);
        const diff = v1 - v0;
        passed = t.delta === 'positive' ? diff > 0 : diff < 0;
        detail = passed
          ? `Khi chạm đối tượng: biến "${t.varName}" thay đổi đúng (${v0} → ${v1}).`
          : `Chưa thấy biến "${t.varName}" ${t.delta === 'positive' ? 'tăng' : 'giảm'} khi va chạm (${v0} → ${v1}).`;
      } else if (t.check === 'stopsOnZeroLives') {
        const hitRt = new ScratchRuntime({
          workspaceJson,
          stageConfig,
          headless: true,
          virtualTouching: new Set([t.target]),
          maxSteps: 400
        });
        const hitSt = await hitRt.runFlagScripts();
        const lives = Number(hitSt.variables[t.varName] ?? 3);
        passed = hitSt.stopped && lives <= 0;
        detail = passed
          ? `Khi "${t.varName}" giảm về ${lives}, trò chơi đã tự động dừng (Game Over)!`
          : `Khi chạm liên tiếp đến lúc hết mạng (${t.varName} = ${lives}), hệ thống chưa thấy lệnh "dừng [tất cả]" được kích hoạt.`;
      }

      layer2.push({ id: t.id, label: t.label, passed, detail });
    }
  }

  // ==================== CALCULATE SCORE (0..10) ====================
  const l1Passed = layer1.filter((x) => x.passed).length;
  const l2Passed = layer2.filter((x) => x.passed).length;
  const l1Ratio = layer1.length > 0 ? l1Passed / layer1.length : 1;
  const l2Ratio = layer2.length > 0 ? l2Passed / layer2.length : 1;

  const rawScore = totalBlocks === 0 ? 0 : (l1Ratio * 3 + l2Ratio * 7);
  const score = Math.round(rawScore * 10) / 10;
  const passed = score >= 7.0;

  let summary = '';
  if (score === 10) {
    summary = 'Tuyệt vời! Bài làm đạt điểm tuyệt đối 10/10 — Đúng cả cấu trúc khối lệnh lẫn tất cả test cases!';
  } else if (score >= 8) {
    summary = 'Rất tốt! Bài làm đã đạt yêu cầu, hãy xem lại mục màu đỏ (nếu có) để vươn tới điểm 10 hoàn hảo.';
  } else if (score >= 7) {
    summary = 'Đạt yêu cầu! Em đã hoàn thành cơ bản bài tập, hãy kiểm tra thêm các gợi ý bên dưới để tối ưu hơn.';
  } else {
    summary = 'Chưa đạt! Em hãy đọc kỹ các tiêu chí màu đỏ bên dưới, bấm "Xem gợi ý" rồi chỉnh sửa và nộp lại nhé!';
  }

  return {
    score,
    maxScore: 10,
    passed,
    blockCount: totalBlocks,
    summary,
    layer1,
    layer2
  };
}
