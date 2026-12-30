import { ScratchRuntime } from '../client/src/scratch/scratchRuntime.js';
import { gradeScratchSubmission } from '../client/src/scratch/autoGrader.js';

export const GEMINI_MODELS = [
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Nhanh, cân bằng — Khuyên dùng)' },
  { id: 'gemini-4-neon', label: 'Gemini 4 Neon (Thông minh vượt trội)' },
  { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon (Tư duy thuật toán Tin học trẻ)' },
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Siêu nhanh, tiết kiệm)' }
];

const ALLOWED_MODELS = new Set(GEMINI_MODELS.map((m) => m.id));

const num = (n) => ({ shadow: { type: 'scratch_number', fields: { NUM: Number(n) || 0 } } });
const txt = (s) => ({ shadow: { type: 'scratch_text', fields: { TEXT: String(s ?? '') } } });
const blk = (type, fields = {}, inputs = {}, next = null) => {
  const b = { type };
  if (fields && Object.keys(fields).length > 0) b.fields = fields;
  if (inputs && Object.keys(inputs).length > 0) b.inputs = inputs;
  if (next) b.next = { block: next };
  return b;
};
const chain = (...blocks) => {
  const filtered = blocks.filter(Boolean);
  if (!filtered.length) return null;
  for (let i = 0; i < filtered.length - 1; i++) {
    filtered[i].next = { block: filtered[i + 1] };
  }
  return filtered[0];
};
const ws = (topBlocks) => ({
  blocks: {
    languageVersion: 0,
    blocks: topBlocks.map((b, idx) => ({ ...b, x: 40 + idx * 340, y: 40 }))
  }
});

const DRAWING_EXERCISE_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Tên bài tập Scratch vẽ hình/hoa văn ngắn gọn' },
    topic: { type: 'string', description: 'Vẽ hình | Hoa văn | Ôn thi Tin học trẻ' },
    description: { type: 'string', description: 'Mô tả đề bài rõ ràng bằng tiếng Việt' },
    xpReward: { type: 'integer' },
    requirements: { type: 'array', items: { type: 'string' }, description: '3-4 yêu cầu kỹ thuật cụ thể' },
    hints: { type: 'array', items: { type: 'string' }, description: '3 gợi ý từng bước' },
    sayIntroText: { type: 'string', description: 'Câu chào bằng khối Nói trước khi vẽ, hoặc để rỗng nếu không cần' },
    startX: { type: 'integer', description: 'Tọa độ x xuất phát (-150..150)' },
    startY: { type: 'integer', description: 'Tọa độ y xuất phát (-120..120)' },
    penColor: { type: 'string', description: 'Mã hex: #4C97FF | #0FBD8C | #9966FF | #FF6680 | #FF8C1A | #59C059' },
    penSize: { type: 'integer' },
    outerRepeat: { type: 'integer', description: 'Số lần lặp vòng ngoài (1..36)' },
    innerRepeat: { type: 'integer', description: 'Số lần lặp vòng trong nếu vẽ hoa văn lồng nhau (0 nếu chỉ 1 vòng lặp đơn, 3..12 nếu vẽ cánh hoa/đa giác lồng)' },
    steps: { type: 'integer', description: 'Số bước di chuyển mỗi cạnh (8..150)' },
    innerTurnDeg: { type: 'number', description: 'Góc xoay phải bên trong vòng lặp trong (hoặc góc xoay chính nếu innerRepeat=0)' },
    outerTurnDeg: { type: 'number', description: 'Góc xoay phải sau mỗi vòng trong (nếu innerRepeat > 0, VD: 360/outerRepeat)' },
    penColorChangePerOuter: { type: 'integer', description: '0 nếu 1 màu, hoặc 10..30 nếu đổi màu bút mỗi cánh' }
  },
  required: [
    'title',
    'topic',
    'description',
    'xpReward',
    'requirements',
    'hints',
    'sayIntroText',
    'startX',
    'startY',
    'penColor',
    'penSize',
    'outerRepeat',
    'innerRepeat',
    'steps',
    'innerTurnDeg',
    'outerTurnDeg',
    'penColorChangePerOuter'
  ]
};

const IO_EXERCISE_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    topic: { type: 'string', description: 'Giải toán | Ôn thi Tin học trẻ' },
    description: { type: 'string' },
    xpReward: { type: 'integer' },
    requirements: { type: 'array', items: { type: 'string' } },
    hints: { type: 'array', items: { type: 'string' } },
    operation: {
      type: 'string',
      description: 'Chọn đúng 1 trong: sum | product | rectangle_perimeter | rectangle_area | sum_1_to_n | even_odd | pass_check'
    },
    question1: { type: 'string', description: 'Câu hỏi nhập biến thứ nhất (dùng cho mọi operation)' },
    var1Name: { type: 'string', description: 'Tên biến thứ nhất ngắn gọn không dấu hoặc tiếng Việt rõ, VD: a hoặc n' },
    question2: { type: 'string', description: 'Câu hỏi nhập biến thứ hai (dùng khi operation là sum, product, rectangle_perimeter, rectangle_area; để rỗng nếu chỉ cần 1 biến)' },
    var2Name: { type: 'string', description: 'Tên biến thứ hai, VD: b' },
    resultVarName: { type: 'string', description: 'Tên biến chứa kết quả số học, VD: KetQua hoặc Tong hoặc DienTich' },
    passThreshold: { type: 'number', description: 'Ngưỡng điểm/số nếu operation là pass_check, VD: 5 hoặc 8' },
    sayPrefix: { type: 'string', description: 'Chuỗi lời thoại trước kết quả, VD: "Kết quả tính được là: "' },
    testCaseInputs: {
      type: 'array',
      description: '3 bộ dữ liệu test đầu vào (mỗi phần tử gồm label và mảng 1 hoặc 2 số dạng chuỗi)',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          input1: { type: 'string' },
          input2: { type: 'string' }
        },
        required: ['label', 'input1', 'input2']
      }
    }
  },
  required: [
    'title',
    'topic',
    'description',
    'xpReward',
    'requirements',
    'hints',
    'operation',
    'question1',
    'var1Name',
    'question2',
    'var2Name',
    'resultVarName',
    'passThreshold',
    'sayPrefix',
    'testCaseInputs'
  ]
};

export const SCRATCH_SELECTION_SCHEMA = {
  type: 'object',
  properties: {
    summaryOverview: { type: 'string' },
    officialTeam: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          username: { type: 'string' },
          full_name: { type: 'string' },
          reason: { type: 'string' },
          strengths: { type: 'string' },
          focusAreas: { type: 'string' }
        },
        required: ['username', 'full_name', 'reason', 'strengths', 'focusAreas']
      }
    },
    reserveTeam: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          username: { type: 'string' },
          full_name: { type: 'string' },
          reason: { type: 'string' },
          potential: { type: 'string' }
        },
        required: ['username', 'full_name', 'reason', 'potential']
      }
    },
    mostImproved: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          username: { type: 'string' },
          full_name: { type: 'string' },
          progressNote: { type: 'string' }
        },
        required: ['username', 'full_name', 'progressNote']
      }
    },
    needSupport: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          username: { type: 'string' },
          full_name: { type: 'string' },
          weakTopics: { type: 'string' },
          recommendedAction: { type: 'string' }
        },
        required: ['username', 'full_name', 'weakTopics', 'recommendedAction']
      }
    },
    recommendedExercisesToAssign: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          topic: { type: 'string', description: 'Vẽ hình | Hoa văn | Giải toán | Ôn thi Tin học trẻ' },
          level: { type: 'string', description: 'co-ban | kha | nang-cao' },
          mode: { type: 'string', description: 'drawing | io' },
          title: { type: 'string' },
          why: { type: 'string' }
        },
        required: ['topic', 'level', 'mode', 'title', 'why']
      }
    }
  },
  required: [
    'summaryOverview',
    'officialTeam',
    'reserveTeam',
    'mostImproved',
    'needSupport',
    'recommendedExercisesToAssign'
  ]
};

function extractInteractionText(data) {
  if (typeof data?.output_text === 'string' && data.output_text.trim()) {
    return data.output_text.trim();
  }
  if (Array.isArray(data?.steps)) {
    const chunks = [];
    for (const step of data.steps) {
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        for (const item of step.content) {
          if (item?.type === 'text' && typeof item.text === 'string') chunks.push(item.text);
        }
      }
    }
    if (chunks.length) return chunks.join('').trim();
  }
  if (Array.isArray(data?.outputs)) {
    const chunks = [];
    for (const out of data.outputs) {
      if (typeof out?.text === 'string') chunks.push(out.text);
    }
    if (chunks.length) return chunks.join('').trim();
  }
  return '';
}

function parseJsonSafe(rawText) {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

export async function callGeminiStructured({ apiKey, model, input, schema, fetchImpl = fetch }) {
  const cleanKey = String(apiKey || '').trim();
  if (!cleanKey) {
    throw new Error('Vui lòng nhập Gemini API Key trước khi gọi AI.');
  }
  const chosenModel = ALLOWED_MODELS.has(model) ? model : 'gemini-4-hydrogen';

  const res = await fetchImpl('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': cleanKey
    },
    body: JSON.stringify({
      model: chosenModel,
      input,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema
      }
    })
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const firstErr = Array.isArray(payload) ? payload[0] : payload;
    const rawMsg = firstErr?.error?.message || firstErr?.message || `Lỗi Gemini API (${res.status})`;
    if (/location is not supported/i.test(rawMsg)) {
      throw new Error(
        `Google Gemini từ chối khu vực IP đang gọi API ("${rawMsg}"). Hãy tải lại trang (Ctrl+F5) để trình duyệt tại Việt Nam gọi thẳng Gemini (không qua máy chủ trung gian Hồng Kông), hoặc tắt VPN nếu đang bật.`
      );
    }
    throw new Error(rawMsg);
  }

  const text = extractInteractionText(payload);
  if (!text) throw new Error('Gemini không trả về nội dung JSON hợp lệ.');
  return { data: parseJsonSafe(text), modelUsed: chosenModel };
}

function moduleForTopic(topic, level) {
  if (topic === 'Vẽ hình') return { module_key: 'khoi-lenh-co-ban', module_name: 'KHỐI LỆNH CƠ BẢN' };
  if (topic === 'Hoa văn') return { module_key: 'dieu-khien-logic', module_name: 'ĐIỀU KHIỂN VÀ LOGIC' };
  if (topic === 'Giải toán') return { module_key: 'bien-va-du-lieu', module_name: 'BIẾN VÀ DỮ LIỆU' };
  if (level === 'nang-cao' || topic === 'Ôn thi Tin học trẻ') {
    return { module_key: 'mo-rong-nang-cao', module_name: 'MỞ RỘNG & NÂNG CAO' };
  }
  return { module_key: 'du-an-thuc-hanh', module_name: 'DỰ ÁN THỰC HÀNH' };
}

function computeGeometryFromState(state) {
  const segs = state.penSegments || [];
  if (!segs.length) return { segmentCount: 0, width: 0, height: 0, closedDistance: Infinity, distinctColors: 0 };
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const colors = new Set();
  for (const s of segs) {
    minX = Math.min(minX, s.x1, s.x2);
    maxX = Math.max(maxX, s.x1, s.x2);
    minY = Math.min(minY, s.y1, s.y2);
    maxY = Math.max(maxY, s.y1, s.y2);
    colors.add(String(s.color || '#4C97FF').toLowerCase());
  }
  const first = segs[0];
  const last = segs[segs.length - 1];
  return {
    segmentCount: segs.length,
    width: Math.round(maxX - minX),
    height: Math.round(maxY - minY),
    closedDistance: Math.round(Math.hypot(last.x2 - first.x1, last.y2 - first.y1) * 10) / 10,
    distinctColors: colors.size
  };
}

/**
 * Compile Gemini DSL output into Blockly JSON + execute ScratchRuntime + verify 10/10 auto-grader.
 */
export async function normalizeAndVerifyScratchExercise(raw, opts = {}) {
  const mode = opts.mode === 'io' ? 'io' : 'drawing';
  const grade = [6, 7, 8, 9].includes(Number(opts.grade)) ? Number(opts.grade) : 7;
  const level = ['co-ban', 'kha', 'nang-cao'].includes(opts.level) ? opts.level : 'kha';
  const title = String(raw?.title || 'Bài tập Scratch AI').trim();
  const topic = String(raw?.topic || (mode === 'io' ? 'Giải toán' : 'Vẽ hình')).trim();
  const mod = moduleForTopic(topic, level);
  const slugBase =
    title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'bai-ai-scratch';
  const slug = `ai-${slugBase}-${Date.now().toString(36).slice(-4)}`;

  const stageConfig = {
    costume: 'cat',
    x: mode === 'drawing' ? Number(raw?.startX ?? 0) : 0,
    y: mode === 'drawing' ? Number(raw?.startY ?? 0) : -20,
    direction: 90,
    showGrid: mode === 'drawing',
    gameMode: 'none'
  };

  let starterBlocks;
  let solutionBlocks;
  let graderConfig;

  if (mode === 'drawing') {
    const startX = Math.max(-160, Math.min(160, Number(raw?.startX ?? 0)));
    const startY = Math.max(-120, Math.min(120, Number(raw?.startY ?? 0)));
    const validColors = ['#4C97FF', '#0FBD8C', '#9966FF', '#FF6680', '#FF8C1A', '#FFBF00', '#59C059', '#EF4444', '#1E293B'];
    const penColor = validColors.includes(raw?.penColor) ? raw.penColor : '#4C97FF';
    const penSize = Math.max(1, Math.min(8, Number(raw?.penSize) || 3));
    const outerRepeat = Math.max(1, Math.min(36, Math.floor(Number(raw?.outerRepeat) || 4)));
    const innerRepeat = Math.max(0, Math.min(18, Math.floor(Number(raw?.innerRepeat) || 0)));
    const steps = Math.max(8, Math.min(160, Math.round(Number(raw?.steps) || 80)));
    const innerTurnDeg = Number(raw?.innerTurnDeg) || 90;
    const outerTurnDeg = Number(raw?.outerTurnDeg) || (innerRepeat > 0 ? Math.round((360 / outerRepeat) * 10) / 10 : 0);
    const colorChange = Math.max(0, Math.min(60, Math.round(Number(raw?.penColorChangePerOuter) || 0)));
    const sayIntro = String(raw?.sayIntroText || '').trim();

    starterBlocks = ws([
      chain(
        blk('event_whenflagclicked'),
        blk('pen_clear'),
        blk('motion_gotoxy', {}, { X: num(startX), Y: num(startY) }),
        blk('motion_pointindirection', {}, { DIRECTION: num(90) })
      )
    ]);

    let loopBlock;
    if (innerRepeat > 0) {
      loopBlock = blk(
        'control_repeat',
        {},
        {
          TIMES: num(outerRepeat),
          SUBSTACK: {
            block: chain(
              blk(
                'control_repeat',
                {},
                {
                  TIMES: num(innerRepeat),
                  SUBSTACK: {
                    block: chain(
                      blk('motion_movesteps', {}, { STEPS: num(steps) }),
                      blk('motion_turnright', {}, { DEGREES: num(innerTurnDeg) })
                    )
                  }
                }
              ),
              outerTurnDeg ? blk('motion_turnright', {}, { DEGREES: num(outerTurnDeg) }) : null,
              colorChange > 0 ? blk('pen_changecolorby', {}, { COLOR: num(colorChange) }) : null
            )
          }
        }
      );
    } else {
      loopBlock = blk(
        'control_repeat',
        {},
        {
          TIMES: num(outerRepeat),
          SUBSTACK: {
            block: chain(
              blk('motion_movesteps', {}, { STEPS: num(steps) }),
              blk('motion_turnright', {}, { DEGREES: num(innerTurnDeg) }),
              colorChange > 0 ? blk('pen_changecolorby', {}, { COLOR: num(colorChange) }) : null
            )
          }
        }
      );
    }

    solutionBlocks = ws([
      chain(
        blk('event_whenflagclicked'),
        blk('pen_clear'),
        blk('motion_gotoxy', {}, { X: num(startX), Y: num(startY) }),
        blk('motion_pointindirection', {}, { DIRECTION: num(90) }),
        sayIntro ? blk('looks_say', {}, { MESSAGE: txt(sayIntro) }) : null,
        blk('pen_setcolor', { COLOR: penColor }),
        blk('pen_setsize', {}, { SIZE: num(penSize) }),
        blk('pen_down'),
        loopBlock
      )
    ]);

    // Run real ScratchRuntime to measure exact ground truth geometry
    const rt = new ScratchRuntime({ workspaceJson: solutionBlocks, stageConfig, headless: true, maxSteps: 6000 });
    const simState = await rt.runFlagScripts();
    const geom = computeGeometryFromState(simState);

    const tests = [];
    if (sayIntro) {
      tests.push({ id: 'has_say', label: 'Nhân vật có lời chào trước khi vẽ', check: 'hasSay' });
    }
    const segCount = Math.max(1, geom.segmentCount);
    const minSeg = Math.max(1, Math.floor(segCount * 0.9));
    const maxSeg = Math.max(segCount, Math.ceil(segCount * 1.1));
    tests.push({
      id: 'segment_count',
      label: `Số đoạn nét vẽ chuẩn (${segCount} nét)`,
      check: 'segmentCountRange',
      min: minSeg,
      max: maxSeg
    });
    if (simState.totalTurn > 0) {
      tests.push({
        id: 'total_turn',
        label: `Tổng góc xoay chính xác (~${Math.round(simState.totalTurn)}°)`,
        check: 'totalTurnApprox',
        target: Math.round(simState.totalTurn),
        tolerance: Math.max(10, Math.round(simState.totalTurn * 0.05))
      });
    }
    if (geom.closedDistance <= 8) {
      tests.push({
        id: 'closed_path',
        label: 'Đường vẽ khép kín đẹp về điểm xuất phát',
        check: 'closedPath',
        tolerance: 8
      });
    }
    if (geom.width >= 30 && geom.height >= 30) {
      tests.push({
        id: 'bounding_box',
        label: `Kích thước hình rõ nét (tối thiểu ${Math.max(20, Math.floor(geom.width * 0.65))}×${Math.max(20, Math.floor(geom.height * 0.65))} bước)`,
        check: 'boundingBoxMin',
        minWidth: Math.max(20, Math.floor(geom.width * 0.65)),
        minHeight: Math.max(20, Math.floor(geom.height * 0.65))
      });
    }
    if (geom.distinctColors >= 2) {
      tests.push({
        id: 'distinct_colors',
        label: `Đổi màu bút phong phú (≥ ${Math.min(4, geom.distinctColors)} màu)`,
        check: 'distinctColors',
        min: Math.min(4, geom.distinctColors)
      });
    }

    graderConfig = {
      type: 'drawing',
      requiredBlocks: ['event_whenflagclicked', 'pen_down', 'motion_movesteps', 'control_repeat'],
      maxBlocks: 35,
      tests
    };
  } else {
    // IO / Algorithmic mode
    const op = ['sum', 'product', 'rectangle_perimeter', 'rectangle_area', 'sum_1_to_n', 'even_odd', 'pass_check'].includes(
      raw?.operation
    )
      ? raw.operation
      : 'sum';
    const twoVarOps = new Set(['sum', 'product', 'rectangle_perimeter', 'rectangle_area']);
    const needsTwoVars = twoVarOps.has(op);
    const v1 = String(raw?.var1Name || 'a').trim() || 'a';
    const v2 = String(raw?.var2Name || 'b').trim() || 'b';
    const resVar = String(raw?.resultVarName || 'KetQua').trim() || 'KetQua';
    const q1 = String(raw?.question1 || `Nhập giá trị ${v1}:`);
    const q2 = String(raw?.question2 || `Nhập giá trị ${v2}:`);
    const sayPrefix = String(raw?.sayPrefix || 'Kết quả: ');
    const threshold = Number(raw?.passThreshold ?? 5);

    starterBlocks = ws([
      chain(
        blk('event_whenflagclicked'),
        blk('sensing_askandwait', {}, { QUESTION: txt(q1) }),
        blk('data_setvariableto', { VARIABLE: v1 }, { VALUE: { block: blk('sensing_answer') } })
      )
    ]);

    const bodyBlocks = [
      blk('event_whenflagclicked'),
      blk('sensing_askandwait', {}, { QUESTION: txt(q1) }),
      blk('data_setvariableto', { VARIABLE: v1 }, { VALUE: { block: blk('sensing_answer') } })
    ];

    if (needsTwoVars) {
      bodyBlocks.push(
        blk('sensing_askandwait', {}, { QUESTION: txt(q2) }),
        blk('data_setvariableto', { VARIABLE: v2 }, { VALUE: { block: blk('sensing_answer') } })
      );
    }

    const reqBlocks = ['event_whenflagclicked', 'sensing_askandwait', 'data_setvariableto', 'looks_say'];

    if (op === 'sum' || op === 'product' || op === 'rectangle_area') {
      reqBlocks.push('operator_arithmetic');
      const mathOp = op === 'sum' ? 'ADD' : 'MUL';
      bodyBlocks.push(
        blk(
          'data_setvariableto',
          { VARIABLE: resVar },
          {
            VALUE: {
              block: blk(
                'operator_arithmetic',
                { OP: mathOp },
                {
                  A: { block: blk('data_variable', { VARIABLE: v1 }) },
                  B: { block: blk('data_variable', { VARIABLE: v2 }) }
                }
              )
            }
          }
        ),
        blk(
          'looks_say',
          {},
          {
            MESSAGE: {
              block: blk(
                'operator_join',
                {},
                { STRING1: txt(sayPrefix), STRING2: { block: blk('data_variable', { VARIABLE: resVar }) } }
              )
            }
          }
        )
      );
    } else if (op === 'rectangle_perimeter') {
      reqBlocks.push('operator_arithmetic');
      bodyBlocks.push(
        blk(
          'data_setvariableto',
          { VARIABLE: resVar },
          {
            VALUE: {
              block: blk(
                'operator_arithmetic',
                { OP: 'MUL' },
                {
                  A: num(2),
                  B: {
                    block: blk(
                      'operator_arithmetic',
                      { OP: 'ADD' },
                      {
                        A: { block: blk('data_variable', { VARIABLE: v1 }) },
                        B: { block: blk('data_variable', { VARIABLE: v2 }) }
                      }
                    )
                  }
                }
              )
            }
          }
        ),
        blk(
          'looks_say',
          {},
          {
            MESSAGE: {
              block: blk(
                'operator_join',
                {},
                { STRING1: txt(sayPrefix), STRING2: { block: blk('data_variable', { VARIABLE: resVar }) } }
              )
            }
          }
        )
      );
    } else if (op === 'sum_1_to_n') {
      reqBlocks.push('control_repeat', 'data_changevariableby');
      bodyBlocks.push(
        blk('data_setvariableto', { VARIABLE: 'i' }, { VALUE: num(1) }),
        blk('data_setvariableto', { VARIABLE: resVar }, { VALUE: num(0) }),
        blk(
          'control_repeat',
          {},
          {
            TIMES: { block: blk('data_variable', { VARIABLE: v1 }) },
            SUBSTACK: {
              block: chain(
                blk('data_changevariableby', { VARIABLE: resVar }, { VALUE: { block: blk('data_variable', { VARIABLE: 'i' }) } }),
                blk('data_changevariableby', { VARIABLE: 'i' }, { VALUE: num(1) })
              )
            }
          }
        ),
        blk(
          'looks_say',
          {},
          {
            MESSAGE: {
              block: blk(
                'operator_join',
                {},
                { STRING1: txt(sayPrefix), STRING2: { block: blk('data_variable', { VARIABLE: resVar }) } }
              )
            }
          }
        )
      );
    } else if (op === 'even_odd') {
      reqBlocks.push('control_if_else', 'operator_mod', 'operator_compare');
      bodyBlocks.push(
        blk(
          'control_if_else',
          {},
          {
            CONDITION: {
              block: blk(
                'operator_compare',
                { OP: 'EQ' },
                {
                  A: {
                    block: blk(
                      'operator_mod',
                      {},
                      { A: { block: blk('data_variable', { VARIABLE: v1 }) }, B: num(2) }
                    )
                  },
                  B: num(0)
                }
              )
            },
            SUBSTACK: { block: blk('looks_say', {}, { MESSAGE: txt('Số chẵn') }) },
            SUBSTACK2: { block: blk('looks_say', {}, { MESSAGE: txt('Số lẻ') }) }
          }
        )
      );
    } else {
      // pass_check
      reqBlocks.push('control_if_else', 'operator_compare');
      bodyBlocks.push(
        blk(
          'control_if_else',
          {},
          {
            CONDITION: {
              block: blk(
                'operator_compare',
                { OP: 'LT' },
                { A: { block: blk('data_variable', { VARIABLE: v1 }) }, B: num(threshold) }
              )
            },
            SUBSTACK: { block: blk('looks_say', {}, { MESSAGE: txt('Chưa đạt') }) },
            SUBSTACK2: { block: blk('looks_say', {}, { MESSAGE: txt('Đạt') }) }
          }
        )
      );
    }

    solutionBlocks = ws([chain(...bodyBlocks)]);

    const rawCases =
      Array.isArray(raw?.testCaseInputs) && raw.testCaseInputs.length
        ? raw.testCaseInputs.slice(0, 4)
        : [
            { label: 'Test 1', input1: '4', input2: '5' },
            { label: 'Test 2', input1: '7', input2: '8' },
            { label: 'Test 3', input1: '10', input2: '3' }
          ];

    const testCases = [];
    for (let i = 0; i < rawCases.length; i++) {
      const rc = rawCases[i];
      const inputs = needsTwoVars ? [String(rc.input1 ?? '4'), String(rc.input2 ?? '5')] : [String(rc.input1 ?? '5')];
      const rt = new ScratchRuntime({
        workspaceJson: solutionBlocks,
        stageConfig,
        headless: true,
        virtualInputs: inputs,
        maxSteps: 6000
      });
      const st = await rt.runFlagScripts();
      const lastSay = String(st.sayHistory[st.sayHistory.length - 1] ?? '');

      const tc = {
        id: `tc_${i + 1}`,
        label: String(rc.label || `Test ${i + 1} (${inputs.join(', ')})`),
        inputs
      };
      if (op === 'even_odd' || op === 'pass_check') {
        tc.expectedSayContains = lastSay;
      } else {
        tc.expectedVar = { name: resVar, value: Number(st.variables[resVar] ?? 0) };
        if (lastSay) tc.expectedSayContains = String(st.variables[resVar] ?? '');
      }
      testCases.push(tc);
    }

    graderConfig = {
      type: 'io',
      requiredBlocks: [...new Set(reqBlocks)],
      maxBlocks: 30,
      testCases
    };
  }

  const exercise = {
    slug,
    title,
    module_key: mod.module_key,
    module_name: mod.module_name,
    topic,
    grade,
    level,
    description: String(raw?.description || '').trim(),
    requirements: Array.isArray(raw?.requirements) && raw.requirements.length ? raw.requirements.map(String) : ['Hoàn thành chương trình Scratch đúng yêu cầu.'],
    hints: Array.isArray(raw?.hints) && raw.hints.length ? raw.hints.map(String) : ['Kiểm tra lại thứ tự các khối lệnh.'],
    starterBlocks,
    solutionBlocks,
    graderConfig,
    stageConfig,
    xp_reward: Math.max(50, Math.min(250, Number(raw?.xpReward) || (level === 'nang-cao' ? 140 : 100))),
    order_index: 99,
    createdByAi: true
  };

  const solutionReport = await gradeScratchSubmission(solutionBlocks, exercise);
  const starterReport = await gradeScratchSubmission(starterBlocks, exercise);

  return {
    exercise,
    verification: {
      solutionScore: solutionReport.score,
      solutionPassed: solutionReport.passed,
      starterScore: starterReport.score,
      blockCount: solutionReport.blockCount,
      layer1: solutionReport.layer1,
      layer2: solutionReport.layer2,
      summary: solutionReport.summary
    }
  };
}

export async function generateScratchExerciseWithGemini({
  apiKey,
  model = 'gemini-4-hydrogen',
  mode = 'drawing',
  grade = 7,
  level = 'kha',
  topic = 'Vẽ hình',
  focusSkills = '',
  customInstructions = '',
  fetchImpl = fetch
}) {
  const safeMode = mode === 'io' ? 'io' : 'drawing';
  const levelLabel = level === 'co-ban' ? 'Cơ bản' : level === 'nang-cao' ? 'Nâng cao – Ôn thi Tin học trẻ' : 'Khá';

  const schema = safeMode === 'io' ? IO_EXERCISE_SCHEMA : DRAWING_EXERCISE_SCHEMA;
  const prompt =
    safeMode === 'drawing'
      ? `Bạn là Chuyên gia EdTech lập trình Scratch 3.0 & Huấn luyện viên Tin học trẻ THCS.
Hãy thiết kế 01 bài tập Scratch CHỦ ĐỀ VẼ HÌNH / HOA VĂN BẰNG BÚT VẼ.

THÔNG SỐ:
- Khối lớp: Lớp ${grade}
- Cấp độ: ${levelLabel}
- Chủ đề / Bối cảnh: ${topic || 'Vẽ hình'}
- Kỹ năng trọng tâm: ${focusSkills || 'Vòng lặp lồng nhau / Đa giác đều / Hoa văn đổi màu'}
- Yêu cầu thêm: ${customInstructions || 'Hình vẽ đẹp, góc xoay chuẩn toán học để khép kín (VD: 360 / số cạnh), kích thước vừa sân khấu Scratch 480x360.'}

LƯU Ý QUAN TRỌNG:
- Nếu chỉ vẽ 1 hình đơn (tam giác, vuông, lục giác, ngôi sao 5 cánh = 144°, hình tròn 36 cạnh): đặt innerRepeat = 0, outerRepeat = số cạnh, innerTurnDeg = góc xoay (VD 360/số cạnh).
- Nếu vẽ hoa văn nhiều cánh lặp lồng nhau: đặt innerRepeat >= 3 (số cạnh 1 hình nhỏ), outerRepeat >= 4 (số lần xoay), outerTurnDeg = 360 / outerRepeat, penColorChangePerOuter = 10..25.
Trả về đúng JSON Schema.`
      : `Bạn là Chuyên gia EdTech lập trình Scratch 3.0 & Huấn luyện viên Tin học trẻ THCS.
Hãy thiết kế 01 bài tập Scratch CHỦ ĐỀ THUẬT TOÁN / GIẢI TOÁN (Nhập - Tính toán - Xuất kết quả bằng Hỏi & Trả lời).

THÔNG SỐ:
- Khối lớp: Lớp ${grade}
- Cấp độ: ${levelLabel}
- Chủ đề: ${topic || 'Giải toán'}
- Kỹ năng trọng tâm: ${focusSkills || 'Biến số, Phép tính, Vòng lặp hoặc Câu lệnh điều kiện Nếu...thì...không thì'}
- Yêu cầu thêm: ${customInstructions || 'Gắn với tình huống thực tế học sinh THCS hoặc đề thi Tin học trẻ.'}

CHỌN ĐÚNG 1 TRONG 7 DẠNG OPERATION:
- sum (tổng 2 số a + b)
- product (tích 2 số a * b)
- rectangle_perimeter (chu vi hình chữ nhật 2*(a+b))
- rectangle_area (diện tích hình chữ nhật a*b)
- sum_1_to_n (tính tổng S = 1 + 2 + ... + n dùng vòng lặp)
- even_odd (kiểm tra số n chẵn hay lẻ bằng mod 2)
- pass_check (so sánh điểm số nhập vào với ngưỡng passThreshold để báo Đạt / Chưa đạt)

Trả về đúng JSON Schema.`;

  const { data, modelUsed } = await callGeminiStructured({
    apiKey,
    model,
    input: prompt,
    schema,
    fetchImpl
  });

  const normalized = await normalizeAndVerifyScratchExercise(data, { mode: safeMode, grade, level });
  return {
    ...normalized,
    modelUsed
  };
}

export async function analyzeScratchSelectionWithGemini({
  apiKey,
  model = 'gemini-4-hydrogen',
  analytics,
  targetExam = 'Đội tuyển Tin học trẻ THCS Bảng A/B (Scratch)',
  gradeFilter = 'all',
  fetchImpl = fetch
}) {
  const roster = (analytics?.students || []).slice(0, 45).map((s) => ({
    username: s.username,
    full_name: s.full_name,
    grade: s.grade,
    class_name: s.class_name,
    selectionScore: s.selectionScore,
    tierLabel: s.tierLabel,
    xp: s.xp,
    completed_lessons: s.completed_lessons,
    passed_exercises: s.passed_exercises,
    perfect_count: s.perfect_count,
    advanced_passed: s.advanced_passed,
    avg_best_score: s.avg_best_score,
    total_submissions: s.total_submissions,
    trendDelta: s.trendDelta,
    trendLabel: s.trendLabel,
    strongTopics: s.strongTopics,
    weakTopics: s.weakTopics
  }));

  const prompt = `Bạn là Huấn luyện viên Trưởng Đội tuyển Tin học trẻ (Scratch) cấp THCS.
Dựa trên dữ liệu thực tế từ hệ thống tự chấm ScratchEdu VN dưới đây, hãy đánh giá:
1. Em nào nổi trội, giải tốt các bài toán tư duy/vẽ hình/lập trình, nên chọn vào Đội tuyển chính thức (${targetExam}).
2. Em nào đang tiến bộ nhanh (trendDelta dương) hoặc có tiềm năng dự bị.
3. Em nào cần củng cố nền tảng và nên giao thêm bài tập chuyên đề nào.

BỘ LỌC KHỐI LỚP: ${gradeFilter && gradeFilter !== 'all' ? `Khối ${gradeFilter}` : 'Tất cả khối 6–9'}
THỐNG KÊ TỔNG QUAN: ${JSON.stringify(analytics?.summary || {})}
DANH SÁCH HỌC SINH:
${JSON.stringify(roster, null, 2)}

Hãy trả về nhận xét chi tiết bằng tiếng Việt, nêu đúng username & full_name từ danh sách trên, không tự bịa tên học sinh mới. Trả về đúng JSON Schema.`;

  const { data, modelUsed } = await callGeminiStructured({
    apiKey,
    model,
    input: prompt,
    schema: SCRATCH_SELECTION_SCHEMA,
    fetchImpl
  });

  return {
    analysis: {
      source: 'gemini-ai',
      modelUsed,
      ...data
    }
  };
}
