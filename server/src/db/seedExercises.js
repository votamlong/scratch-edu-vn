// Helper tạo Blockly serialization JSON sạch, khớp 100% với bộ khối Scratch 3.0 của client
const num = (n) => ({
  shadow: { type: 'scratch_number', fields: { NUM: n } }
});

const txt = (s) => ({
  shadow: { type: 'scratch_text', fields: { TEXT: s } }
});

const block = (type, fields = {}, inputs = {}, next = null) => {
  const b = { type };
  if (fields && Object.keys(fields).length > 0) b.fields = fields;
  if (inputs && Object.keys(inputs).length > 0) b.inputs = inputs;
  if (next) b.next = { block: next };
  return b;
};

const chain = (...blocks) => {
  if (!blocks.length) return null;
  for (let i = 0; i < blocks.length - 1; i++) {
    blocks[i].next = { block: blocks[i + 1] };
  }
  return blocks[0];
};

const ws = (topBlocks) =>
  JSON.stringify({
    blocks: {
      languageVersion: 0,
      blocks: topBlocks.map((b, idx) => ({ ...b, x: 40 + idx * 340, y: 40 }))
    }
  });

export const EXERCISES_SEED = [
  // ==================== 1. LỚP 6: CHÀO HỎI & VẼ HÌNH VUÔNG ====================
  {
    slug: 'chao-hoi-va-ve-hinh-vuong',
    title: 'Vẽ hình vuông & Chào hỏi',
    module_key: 'khoi-lenh-co-ban',
    module_name: 'KHỐI LỆNH CƠ BẢN',
    topic: 'Vẽ hình',
    grade: 6,
    level: 'co-ban',
    order_index: 1,
    xp_reward: 80,
    description:
      'Lập trình cho nhân vật Mèo chào "Xin chào!" rồi dùng Bút vẽ vẽ một hình vuông đều cạnh 100 bước trên sân khấu.',
    requirements_json: JSON.stringify([
      'Bắt đầu bằng khối "khi bấm vào cờ xanh".',
      'Dùng khối "nói" để chào trước khi vẽ.',
      'Dùng "xóa tất cả" và "đặt bút" trong nhóm Bút vẽ.',
      'Vẽ hình vuông khép kín gồm 4 cạnh đều (di chuyển 100 bước, xoay phải 90 độ, dùng vòng lặp 4 lần càng tốt!).'
    ]),
    hints_json: JSON.stringify([
      'Bước 1: Kéo khối "khi bấm vào cờ xanh", ghép bên dưới khối "nói [Xin chào!] trong 1 giây".',
      'Bước 2: Vào nhóm Bút vẽ (màu xanh ngọc), kéo "xóa tất cả" và "đặt bút".',
      'Bước 3: Vào nhóm Điều khiển, kéo "lặp lại 4 lần", bên trong đặt "di chuyển 100 bước" và "xoay phải 90 độ".'
    ]),
    starter_blocks_json: ws([
      chain(
        block('event_whenflagclicked'),
        block('pen_clear'),
        block('motion_gotoxy', {}, { X: num(-50), Y: num(50) }),
        block('motion_pointindirection', {}, { DIRECTION: num(90) })
      )
    ]),
    solution_blocks_json: ws([
      chain(
        block('event_whenflagclicked'),
        block('pen_clear'),
        block('motion_gotoxy', {}, { X: num(-50), Y: num(50) }),
        block('motion_pointindirection', {}, { DIRECTION: num(90) }),
        block('looks_say', {}, { MESSAGE: txt('Xin chào! Tớ vẽ hình vuông đây!') }),
        block('pen_setcolor', { COLOR: '#4C97FF' }),
        block('pen_setsize', {}, { SIZE: num(3) }),
        block('pen_down'),
        block(
          'control_repeat',
          {},
          {
            TIMES: num(4),
            SUBSTACK: {
              block: chain(
                block('motion_movesteps', {}, { STEPS: num(100) }),
                block('motion_turnright', {}, { DEGREES: num(90) })
              )
            }
          }
        )
      )
    ]),
    stage_config_json: JSON.stringify({
      costume: 'cat',
      x: 0,
      y: 0,
      direction: 90,
      showGrid: true,
      gameMode: 'none'
    }),
    grader_config_json: JSON.stringify({
      type: 'drawing',
      requiredBlocks: ['event_whenflagclicked', 'pen_down', 'motion_movesteps'],
      recommendedBlocks: ['control_repeat'],
      maxBlocks: 25,
      tests: [
        { id: 'say_hello', label: 'Nhân vật có lời chào (dùng khối Nói)', check: 'hasSay' },
        { id: 'segments_4', label: 'Vẽ đủ 4 cạnh bằng Bút vẽ', check: 'segmentCountRange', min: 4, max: 4 },
        { id: 'total_turn_360', label: 'Tổng góc xoay khép kín 360° (mỗi góc 90°)', check: 'totalTurnApprox', target: 360, tolerance: 5 },
        { id: 'closed_shape', label: 'Hình vuông khép kín (quay về điểm xuất phát)', check: 'closedPath', tolerance: 5 },
        { id: 'min_size', label: 'Kích thước hình vuông rõ nét (rộng ≥ 60 bước)', check: 'boundingBoxMin', minWidth: 60, minHeight: 60 }
      ]
    })
  },

  // ==================== 2. LỚP 7: VẼ HÌNH TRÒN ====================
  {
    slug: 've-hinh-tron',
    title: 'Vẽ hình tròn đều bằng Bút vẽ',
    module_key: 'dieu-khien-logic',
    module_name: 'ĐIỀU KHIỂN VÀ LOGIC',
    topic: 'Vẽ hình',
    grade: 7,
    level: 'co-ban',
    order_index: 2,
    xp_reward: 100,
    description:
      'Dự án mẫu: Ứng dụng vòng lặp "lặp lại N lần" kết hợp nhóm Bút vẽ để vẽ một hình tròn mượt mà, khép kín trên sân khấu (ví dụ: lặp 36 lần, di chuyển 10 bước, xoay phải 10 độ).',
    requirements_json: JSON.stringify([
      'Dùng "xóa tất cả", "đặt bút" và bắt buộc dùng vòng lặp "lặp lại N lần".',
      'Vẽ tối thiểu 24 đoạn nhỏ liên tiếp để tạo hình tròn mượt (khuyên dùng 36 bước × 10° = 360°).',
      'Tổng góc xoay bằng 360° và nét vẽ khép kín trở về đúng điểm bắt đầu.',
      'Tối ưu số khối lệnh không quá 15 khối.'
    ]),
    hints_json: JSON.stringify([
      'Để vẽ hình tròn, hãy xấp xỉ nó bằng đa giác 36 cạnh đều.',
      'Kéo khối "lặp lại 36 lần", bên trong ghép "di chuyển 10 bước" và "xoay phải 10 độ".',
      'Đừng quên khối "đặt bút" đặt TRƯỚC vòng lặp và đưa nhân vật đến vị trí (0, 60) để hình tròn nằm đẹp giữa sân khấu!'
    ]),
    starter_blocks_json: ws([
      chain(
        block('event_whenflagclicked'),
        block('pen_clear'),
        block('motion_gotoxy', {}, { X: num(0), Y: num(60) }),
        block('motion_pointindirection', {}, { DIRECTION: num(90) }),
        block('pen_down')
      )
    ]),
    solution_blocks_json: ws([
      chain(
        block('event_whenflagclicked'),
        block('pen_clear'),
        block('motion_gotoxy', {}, { X: num(0), Y: num(60) }),
        block('motion_pointindirection', {}, { DIRECTION: num(90) }),
        block('pen_setcolor', { COLOR: '#0FBD8C' }),
        block('pen_setsize', {}, { SIZE: num(3) }),
        block('pen_down'),
        block(
          'control_repeat',
          {},
          {
            TIMES: num(36),
            SUBSTACK: {
              block: chain(
                block('motion_movesteps', {}, { STEPS: num(10) }),
                block('motion_turnright', {}, { DEGREES: num(10) })
              )
            }
          }
        )
      )
    ]),
    stage_config_json: JSON.stringify({
      costume: 'cat',
      x: 0,
      y: 60,
      direction: 90,
      showGrid: true,
      gameMode: 'none'
    }),
    grader_config_json: JSON.stringify({
      type: 'drawing',
      requiredBlocks: ['event_whenflagclicked', 'pen_down', 'control_repeat', 'motion_movesteps'],
      maxBlocks: 18,
      tests: [
        { id: 'smooth_circle', label: 'Vẽ tối thiểu 24 đoạn liên tiếp tạo đường tròn mượt', check: 'segmentCountRange', min: 24, max: 360 },
        { id: 'turn_360', label: 'Tổng góc xoay trọn 1 vòng tròn (360°)', check: 'totalTurnApprox', target: 360, tolerance: 10 },
        { id: 'closed_circle', label: 'Đường tròn khép kín (quay về điểm xuất phát)', check: 'closedPath', tolerance: 8 },
        { id: 'aspect_ratio', label: 'Chiều rộng và chiều cao cân đối (tỉ lệ gần 1:1)', check: 'aspectRatio', min: 0.85, max: 1.15 }
      ]
    })
  },

  // ==================== 3. LỚP 7: HOA VĂN NGÔI SAO ====================
  {
    slug: 'hoa-van-ngoi-sao',
    title: 'Hoa văn ngôi sao rực rỡ',
    module_key: 'chuyen-de',
    module_name: 'CHUYÊN ĐỀ',
    topic: 'Hoa văn',
    grade: 7,
    level: 'kha',
    order_index: 3,
    xp_reward: 130,
    description:
      'Dự án mẫu: Dùng vòng lặp lồng nhau để vẽ hoa văn gồm nhiều ngôi sao 5 cánh (góc xoay 144°) xoay đều quanh tâm và đổi màu bút rực rỡ.',
    requirements_json: JSON.stringify([
      'Dùng ít nhất 2 vòng lặp "lặp lại" lồng nhau (vòng trong lặp 5 lần xoay 144°, vòng ngoài lặp tối thiểu 6 lần).',
      'Dùng khối "thay đổi màu bút một lượng" để hoa văn có nhiều màu sắc.',
      'Tổng số đoạn nét vẽ đạt từ 30 đoạn trở lên (tối thiểu 6 ngôi sao 5 cánh).',
      'Vẽ đối xứng đẹp mắt quanh tâm sân khấu (0, 0).'
    ]),
    hints_json: JSON.stringify([
      '1 ngôi sao 5 cánh được vẽ bằng: lặp lại 5 lần { di chuyển 85 bước; xoay phải 144 độ }.',
      'Để tạo hoa văn 12 ngôi sao: đặt vòng lặp vẽ sao vào trong "lặp lại 12 lần", sau mỗi ngôi sao thêm "xoay phải 30 độ" và "thay đổi màu bút một lượng 25".',
      'Nhớ đưa nhân vật về (0, 0) và "đặt bút" trước khi bắt đầu vòng lặp ngoài.'
    ]),
    starter_blocks_json: ws([
      chain(
        block('event_whenflagclicked'),
        block('pen_clear'),
        block('motion_gotoxy', {}, { X: num(0), Y: num(0) }),
        block('pen_setsize', {}, { SIZE: num(2) }),
        block('pen_down')
      )
    ]),
    solution_blocks_json: ws([
      chain(
        block('event_whenflagclicked'),
        block('pen_clear'),
        block('motion_gotoxy', {}, { X: num(0), Y: num(0) }),
        block('pen_setcolor', { COLOR: '#FF6680' }),
        block('pen_setsize', {}, { SIZE: num(2) }),
        block('pen_down'),
        block(
          'control_repeat',
          {},
          {
            TIMES: num(12),
            SUBSTACK: {
              block: chain(
                block(
                  'control_repeat',
                  {},
                  {
                    TIMES: num(5),
                    SUBSTACK: {
                      block: chain(
                        block('motion_movesteps', {}, { STEPS: num(85) }),
                        block('motion_turnright', {}, { DEGREES: num(144) })
                      )
                    }
                  }
                ),
                block('motion_turnright', {}, { DEGREES: num(30) }),
                block('pen_changecolorby', {}, { COLOR: num(25) })
              )
            }
          }
        )
      )
    ]),
    stage_config_json: JSON.stringify({
      costume: 'star',
      x: 0,
      y: 0,
      direction: 90,
      showGrid: false,
      gameMode: 'none'
    }),
    grader_config_json: JSON.stringify({
      type: 'drawing',
      requiredBlocks: ['event_whenflagclicked', 'pen_down', 'control_repeat', 'pen_changecolorby'],
      minRepeatBlocks: 2,
      maxBlocks: 25,
      tests: [
        { id: 'nested_loop', label: 'Sử dụng cấu trúc vòng lặp lồng nhau (≥ 2 khối Lặp lại)', check: 'minBlockType', blockType: 'control_repeat', count: 2 },
        { id: 'star_segments', label: 'Vẽ tối thiểu 6 ngôi sao 5 cánh (≥ 30 đoạn nét)', check: 'segmentCountRange', min: 30, max: 500 },
        { id: 'multi_color', label: 'Hoa văn có nhiều màu sắc (≥ 3 màu bút khác nhau)', check: 'distinctColors', min: 3 },
        { id: 'star_size', label: 'Kích thước hoa văn cân đối trên sân khấu (≥ 80×80)', check: 'boundingBoxMin', minWidth: 80, minHeight: 80 }
      ]
    })
  },

  // ==================== 4. LỚP 8: ĐỐ VUI TOÁN HỌC ====================
  {
    slug: 'do-vui-toan-hoc',
    title: 'Đố vui toán học thông minh',
    module_key: 'du-an-thuc-hanh',
    module_name: 'Dự án thực hành & Dự án mẫu',
    topic: 'Giải toán',
    grade: 8,
    level: 'kha',
    order_index: 4,
    xp_reward: 140,
    description:
      'Dự án mẫu: Tạo trò chơi Đố vui toán học gồm 2 câu hỏi (Câu 1: "12 + 15 bằng mấy?" → đáp án 27; Câu 2: "8 × 7 bằng mấy?" → đáp án 56). Dùng biến "Điểm" để chấm điểm tự động và thông báo kết quả!',
    requirements_json: JSON.stringify([
      'Khởi tạo biến "Điểm" bằng 0 ngay khi bấm Cờ xanh.',
      'Dùng khối "hỏi ... và đợi" 2 lần cho 2 phép tính (đáp án đúng lần lượt là 27 và 56).',
      'Dùng cấu trúc "nếu... thì... không thì..." để kiểm tra "(trả lời) = (đáp án)": đúng thì tăng biến "Điểm" thêm 1 và khen, sai thì báo chưa đúng.',
      'Cuối chương trình, dùng khối "nói" để thông báo tổng số Điểm đạt được.'
    ]),
    hints_json: JSON.stringify([
      'Đặt biến [Điểm] thành 0 ở đầu chương trình.',
      'Câu 1: Hỏi "12 + 15 bằng mấy?" → Nếu <(trả lời) = (27)> thì thay đổi [Điểm] một lượng 1 và nói "Đúng rồi!", không thì nói "Sai rồi!".',
      'Câu 2 tương tự với đáp án 56. Cuối cùng dùng khối "nói (kết hợp [Tổng điểm: ] (Điểm))".'
    ]),
    starter_blocks_json: ws([
      chain(
        block('event_whenflagclicked'),
        block('data_setvariableto', { VARIABLE: 'Điểm' }, { VALUE: num(0) }),
        block('sensing_askandwait', {}, { QUESTION: txt('12 + 15 bằng mấy?') })
      )
    ]),
    solution_blocks_json: ws([
      chain(
        block('event_whenflagclicked'),
        block('data_setvariableto', { VARIABLE: 'Điểm' }, { VALUE: num(0) }),
        block('sensing_askandwait', {}, { QUESTION: txt('12 + 15 bằng mấy?') }),
        block(
          'control_if_else',
          {},
          {
            CONDITION: {
              block: block(
                'operator_compare',
                { OP: 'EQ' },
                { A: { block: block('sensing_answer') }, B: num(27) }
              )
            },
            SUBSTACK: {
              block: chain(
                block('data_changevariableby', { VARIABLE: 'Điểm' }, { VALUE: num(1) }),
                block('looks_say', {}, { MESSAGE: txt('Chính xác!') })
              )
            },
            SUBSTACK2: {
              block: block('looks_say', {}, { MESSAGE: txt('Chưa đúng rồi!') })
            }
          }
        ),
        block('sensing_askandwait', {}, { QUESTION: txt('8 × 7 bằng mấy?') }),
        block(
          'control_if_else',
          {},
          {
            CONDITION: {
              block: block(
                'operator_compare',
                { OP: 'EQ' },
                { A: { block: block('sensing_answer') }, B: num(56) }
              )
            },
            SUBSTACK: {
              block: chain(
                block('data_changevariableby', { VARIABLE: 'Điểm' }, { VALUE: num(1) }),
                block('looks_say', {}, { MESSAGE: txt('Xuất sắc!') })
              )
            },
            SUBSTACK2: {
              block: block('looks_say', {}, { MESSAGE: txt('Tiếc quá, đáp án là 56!') })
            }
          }
        ),
        block(
          'looks_say',
          {},
          {
            MESSAGE: {
              block: block(
                'operator_join',
                {},
                {
                  STRING1: txt('Tổng điểm của bạn là: '),
                  STRING2: { block: block('data_variable', { VARIABLE: 'Điểm' }) }
                }
              )
            }
          }
        )
      )
    ]),
    stage_config_json: JSON.stringify({
      costume: 'cat',
      x: 0,
      y: -20,
      direction: 90,
      showGrid: false,
      gameMode: 'none'
    }),
    grader_config_json: JSON.stringify({
      type: 'io',
      requiredBlocks: ['event_whenflagclicked', 'sensing_askandwait', 'data_setvariableto', 'control_if_else'],
      testCases: [
        {
          id: 'both_correct',
          label: 'Test 1: Trả lời đúng cả 2 câu (27 và 56) → Điểm = 2',
          inputs: ['27', '56'],
          expectedVar: { name: 'Điểm', value: 2 },
          expectedSayContains: '2'
        },
        {
          id: 'one_correct',
          label: 'Test 2: Trả lời đúng 1 câu, sai 1 câu (27 và 50) → Điểm = 1',
          inputs: ['27', '50'],
          expectedVar: { name: 'Điểm', value: 1 },
          expectedSayContains: '1'
        },
        {
          id: 'both_wrong',
          label: 'Test 3: Trả lời sai cả 2 câu (10 và 20) → Điểm = 0',
          inputs: ['10', '20'],
          expectedVar: { name: 'Điểm', value: 0 },
          expectedSayContains: '0'
        }
      ]
    })
  },

  // ==================== 5. LỚP 8: GAME HỨNG ĐỒ VẬT ====================
  {
    slug: 'game-hung-do-vat',
    title: 'Game hứng đồ vật',
    module_key: 'du-an-thuc-hanh',
    module_name: 'Dự án thực hành & Dự án mẫu',
    topic: 'Game',
    grade: 8,
    level: 'kha',
    order_index: 5,
    xp_reward: 150,
    description:
      'Dự án mẫu: Lập trình chiếc Giỏ di chuyển sang Trái/Phải bằng phím mũi tên để hứng những quả Táo rơi từ trên trời xuống. Mỗi lần hứng trúng tăng biến "Điểm" thêm 1 và phát âm thanh vui tai!',
    requirements_json: JSON.stringify([
      'Khởi tạo biến "Điểm" bằng 0 và đặt vị trí Giỏ ở phía dưới sân khấu (y = -130).',
      'Dùng vòng lặp "lặp mãi mãi" để liên tục kiểm tra phím mũi tên Trái (giảm x) và phím mũi tên Phải (tăng x).',
      'Kiểm tra cảm biến "đang chạm [vật rơi]?": nếu chạm thì tăng biến "Điểm" thêm 1 và phát âm thanh.'
    ]),
    hints_json: JSON.stringify([
      'Trong vòng lặp "lặp mãi mãi", đặt 3 khối "nếu <> thì": một cho phím phải (+12 x), một cho phím trái (-12 x), một cho chạm vật rơi.',
      'Khối cảm biến va chạm nằm ở nhóm Cảm biến (xanh nhạt): "đang chạm [vật rơi]?".',
      'Bấm Cờ xanh rồi nhấn phím mũi tên Trái / Phải trên bàn phím để tự chơi thử ngay trên Sân khấu!'
    ]),
    starter_blocks_json: ws([
      chain(
        block('event_whenflagclicked'),
        block('looks_switchcostume', { COSTUME: 'basket' }),
        block('data_setvariableto', { VARIABLE: 'Điểm' }, { VALUE: num(0) }),
        block('motion_gotoxy', {}, { X: num(0), Y: num(-130) })
      )
    ]),
    solution_blocks_json: ws([
      chain(
        block('event_whenflagclicked'),
        block('looks_switchcostume', { COSTUME: 'basket' }),
        block('data_setvariableto', { VARIABLE: 'Điểm' }, { VALUE: num(0) }),
        block('motion_gotoxy', {}, { X: num(0), Y: num(-130) }),
        block(
          'control_forever',
          {},
          {
            SUBSTACK: {
              block: chain(
                block(
                  'control_if',
                  {},
                  {
                    CONDITION: { block: block('sensing_keypressed', { KEY: 'right' }) },
                    SUBSTACK: { block: block('motion_changexby', {}, { DX: num(12) }) }
                  }
                ),
                block(
                  'control_if',
                  {},
                  {
                    CONDITION: { block: block('sensing_keypressed', { KEY: 'left' }) },
                    SUBSTACK: { block: block('motion_changexby', {}, { DX: num(-12) }) }
                  }
                ),
                block(
                  'control_if',
                  {},
                  {
                    CONDITION: { block: block('sensing_touching', { TARGET: 'falling_item' }) },
                    SUBSTACK: {
                      block: chain(
                        block('data_changevariableby', { VARIABLE: 'Điểm' }, { VALUE: num(1) }),
                        block('sound_play', { SOUND: 'ting' })
                      )
                    }
                  }
                )
              )
            }
          }
        )
      )
    ]),
    stage_config_json: JSON.stringify({
      costume: 'basket',
      x: 0,
      y: -130,
      direction: 90,
      showGrid: false,
      gameMode: 'catch'
    }),
    grader_config_json: JSON.stringify({
      type: 'game',
      gameMode: 'catch',
      requiredBlocks: ['event_whenflagclicked', 'control_forever', 'sensing_keypressed', 'sensing_touching', 'data_changevariableby'],
      tests: [
        { id: 'init_score', label: 'Khởi tạo biến Điểm = 0 khi bắt đầu game', check: 'initialVar', name: 'Điểm', value: 0 },
        { id: 'move_right', label: 'Nhấn phím mũi tên Phải → Giỏ dịch chuyển sang phải (x tăng)', check: 'keyMovesX', key: 'right', direction: 'positive' },
        { id: 'move_left', label: 'Nhấn phím mũi tên Trái → Giỏ dịch chuyển sang trái (x giảm)', check: 'keyMovesX', key: 'left', direction: 'negative' },
        { id: 'catch_score', label: 'Khi chạm vật rơi → biến Điểm tự động tăng lên', check: 'collisionUpdatesVar', target: 'falling_item', varName: 'Điểm', delta: 'positive' }
      ]
    })
  },

  // ==================== 6. LỚP 8: NÉ CHƯỚNG NGẠI VẬT ====================
  {
    slug: 'ne-chuong-ngai-vat',
    title: 'Game Né chướng ngại vật',
    module_key: 'du-an-thuc-hanh',
    module_name: 'Dự án thực hành & Dự án mẫu',
    topic: 'Game',
    grade: 8,
    level: 'nang-cao',
    order_index: 6,
    xp_reward: 160,
    description:
      'Dự án mẫu: Điều khiển phi thuyền Tên lửa di chuyển lên/xuống né thiên thạch bay ngang màn hình. Bắt đầu với 3 Mạng; chạm thiên thạch sẽ mất 1 Mạng, khi hết Mạng thì thông báo "Game Over!" và dừng trò chơi.',
    requirements_json: JSON.stringify([
      'Khởi tạo biến "Mạng" bằng 3 và đặt Tên lửa ở bên trái sân khấu (x = -140, y = 0).',
      'Trong vòng lặp "lặp mãi mãi", cho phép bấm phím mũi tên Lên (tăng y) và Xuống (giảm y).',
      'Nếu chạm [chướng ngại vật]: trừ biến "Mạng" đi 1 và phát âm thanh cảnh báo.',
      'Nếu <(Mạng) < (1)> thì nói "Game Over!" và gọi "dừng [tất cả]".'
    ]),
    hints_json: JSON.stringify([
      'Đặt biến [Mạng] thành 3 trước vòng lặp "lặp mãi mãi".',
      'Dùng "thay đổi y một lượng 10" cho phím Lên và "thay đổi y một lượng -10" cho phím Xuống.',
      'Sau khối trừ mạng, thêm kiểm tra "nếu <(Mạng) < (1)> thì nói [Game Over!]; dừng [tất cả]".'
    ]),
    starter_blocks_json: ws([
      chain(
        block('event_whenflagclicked'),
        block('looks_switchcostume', { COSTUME: 'rocket' }),
        block('data_setvariableto', { VARIABLE: 'Mạng' }, { VALUE: num(3) }),
        block('motion_gotoxy', {}, { X: num(-140), Y: num(0) })
      )
    ]),
    solution_blocks_json: ws([
      chain(
        block('event_whenflagclicked'),
        block('looks_switchcostume', { COSTUME: 'rocket' }),
        block('data_setvariableto', { VARIABLE: 'Mạng' }, { VALUE: num(3) }),
        block('motion_gotoxy', {}, { X: num(-140), Y: num(0) }),
        block(
          'control_forever',
          {},
          {
            SUBSTACK: {
              block: chain(
                block(
                  'control_if',
                  {},
                  {
                    CONDITION: { block: block('sensing_keypressed', { KEY: 'up' }) },
                    SUBSTACK: { block: block('motion_changeyby', {}, { DY: num(10) }) }
                  }
                ),
                block(
                  'control_if',
                  {},
                  {
                    CONDITION: { block: block('sensing_keypressed', { KEY: 'down' }) },
                    SUBSTACK: { block: block('motion_changeyby', {}, { DY: num(-10) }) }
                  }
                ),
                block(
                  'control_if',
                  {},
                  {
                    CONDITION: { block: block('sensing_touching', { TARGET: 'obstacle' }) },
                    SUBSTACK: {
                      block: chain(
                        block('data_changevariableby', { VARIABLE: 'Mạng' }, { VALUE: num(-1) }),
                        block('sound_play', { SOUND: 'bonk' })
                      )
                    }
                  }
                ),
                block(
                  'control_if',
                  {},
                  {
                    CONDITION: {
                      block: block(
                        'operator_compare',
                        { OP: 'LT' },
                        { A: { block: block('data_variable', { VARIABLE: 'Mạng' }) }, B: num(1) }
                      )
                    },
                    SUBSTACK: {
                      block: chain(
                        block('looks_say', {}, { MESSAGE: txt('Game Over!') }),
                        block('control_stop', { STOP_OPTION: 'all' })
                      )
                    }
                  }
                )
              )
            }
          }
        )
      )
    ]),
    stage_config_json: JSON.stringify({
      costume: 'rocket',
      x: -140,
      y: 0,
      direction: 90,
      showGrid: false,
      gameMode: 'dodge'
    }),
    grader_config_json: JSON.stringify({
      type: 'game',
      gameMode: 'dodge',
      requiredBlocks: ['event_whenflagclicked', 'control_forever', 'sensing_keypressed', 'sensing_touching', 'control_stop'],
      tests: [
        { id: 'init_lives', label: 'Khởi tạo biến Mạng = 3 khi bắt đầu', check: 'initialVar', name: 'Mạng', value: 3 },
        { id: 'move_up', label: 'Nhấn phím Lên → Phi thuyền bay lên (y tăng)', check: 'keyMovesY', key: 'up', direction: 'positive' },
        { id: 'move_down', label: 'Nhấn phím Xuống → Phi thuyền hạ xuống (y giảm)', check: 'keyMovesY', key: 'down', direction: 'negative' },
        { id: 'hit_obstacle', label: 'Khi va chạm chướng ngại vật → biến Mạng giảm xuống', check: 'collisionUpdatesVar', target: 'obstacle', varName: 'Mạng', delta: 'negative' },
        { id: 'game_over_stop', label: 'Khi hết Mạng (Mạng = 0) → dừng trò chơi (Game Over)', check: 'stopsOnZeroLives', target: 'obstacle', varName: 'Mạng' }
      ]
    })
  },

  // ==================== 7. LỚP 9: HOA VĂN HOA (VÒNG TRÒN LỒNG NHAU) ====================
  {
    slug: 'hoa-van-hoa-vong-tron-long-nhau',
    title: 'Hoa văn hoa (Vòng tròn lồng nhau + Khối của tôi)',
    module_key: 'mo-rong-nang-cao',
    module_name: 'Mở rộng & Nâng cao',
    topic: 'Hoa văn',
    grade: 9,
    level: 'nang-cao',
    order_index: 7,
    xp_reward: 180,
    description:
      'Dự án mẫu lớp 9: Định nghĩa một Khối của tôi tên "VeHinhTron" có tham số (buoc) để vẽ 1 vòng tròn. Sau đó gọi khối đó lặp 12 lần, xoay 30° và đổi màu bút sau mỗi cánh để tạo bông hoa vòng tròn lồng nhau tuyệt đẹp!',
    requirements_json: JSON.stringify([
      'Bắt buộc sử dụng "Khối của tôi": tạo 1 khối định nghĩa (ví dụ: VeHinhTron) và gọi khối đó trong chương trình chính.',
      'Vẽ tối thiểu 6 vòng tròn lồng nhau xoay đều quanh tâm (khuyên dùng 12 vòng tròn × xoay 30°).',
      'Sử dụng "thay đổi màu bút một lượng" để các cánh hoa có nhiều màu rực rỡ.',
      'Tổng số đoạn nét vẽ tối thiểu 180 đoạn (ví dụ: 12 vòng × 36 đoạn = 432 đoạn).'
    ]),
    hints_json: JSON.stringify([
      'Tạo định nghĩa khối [VeHinhTron] với tham số (buoc): lặp lại 36 lần { di chuyển (tham số buoc) bước; xoay phải 10 độ }.',
      'Ở kịch bản Cờ xanh: xóa tất cả, về (0, 0), đặt bút, rồi lặp lại 12 lần { gọi khối [VeHinhTron] với (8); xoay phải 30 độ; thay đổi màu bút một lượng 25 }.',
      'Bạn có thể thử đổi tham số (buoc) thành 6 hoặc 10 để thay đổi bán kính bông hoa!'
    ]),
    starter_blocks_json: ws([
      chain(
        block('event_whenflagclicked'),
        block('pen_clear'),
        block('motion_gotoxy', {}, { X: num(0), Y: num(0) }),
        block('pen_down')
      ),
      block('procedures_define', { NAME: 'VeHinhTron', PARAM: 'buoc' })
    ]),
    solution_blocks_json: ws([
      chain(
        block('event_whenflagclicked'),
        block('pen_clear'),
        block('motion_gotoxy', {}, { X: num(0), Y: num(0) }),
        block('pen_setcolor', { COLOR: '#9966FF' }),
        block('pen_setsize', {}, { SIZE: num(2) }),
        block('pen_down'),
        block(
          'control_repeat',
          {},
          {
            TIMES: num(12),
            SUBSTACK: {
              block: chain(
                block('procedures_call', { NAME: 'VeHinhTron' }, { ARG: num(8) }),
                block('motion_turnright', {}, { DEGREES: num(30) }),
                block('pen_changecolorby', {}, { COLOR: num(25) })
              )
            }
          }
        )
      ),
      chain(
        block('procedures_define', { NAME: 'VeHinhTron', PARAM: 'buoc' }),
        block(
          'control_repeat',
          {},
          {
            TIMES: num(36),
            SUBSTACK: {
              block: chain(
                block('motion_movesteps', {}, { STEPS: { block: block('procedures_param', { PARAM: 'buoc' }) } }),
                block('motion_turnright', {}, { DEGREES: num(10) })
              )
            }
          }
        )
      )
    ]),
    stage_config_json: JSON.stringify({
      costume: 'star',
      x: 0,
      y: 0,
      direction: 90,
      showGrid: false,
      gameMode: 'none'
    }),
    grader_config_json: JSON.stringify({
      type: 'drawing',
      requiredBlocks: ['event_whenflagclicked', 'pen_down', 'procedures_define', 'procedures_call', 'pen_changecolorby'],
      tests: [
        { id: 'uses_myblock', label: 'Định nghĩa và gọi Khối của tôi (My Blocks)', check: 'hasMyBlock' },
        { id: 'flower_segments', label: 'Vẽ tối thiểu 6 vòng tròn lồng nhau (≥ 180 đoạn)', check: 'segmentCountRange', min: 180, max: 2000 },
        { id: 'multi_color', label: 'Bông hoa có nhiều màu sắc (≥ 4 màu khác nhau)', check: 'distinctColors', min: 4 },
        { id: 'symmetry', label: 'Hoa văn tròn đều, cân đối xung quanh tâm', check: 'aspectRatio', min: 0.85, max: 1.15 }
      ]
    })
  },

  // ==================== 8. LỚP 9 ÔN THI TIN HỌC TRẺ: TỔNG SỐ CHẴN ====================
  {
    slug: 'tong-so-chan-tin-hoc-tre',
    title: 'Ôn thi Tin học trẻ: Tính tổng các số chẵn từ 1 đến N',
    module_key: 'chuyen-de',
    module_name: 'CHUYÊN ĐỀ',
    topic: 'Ôn thi Tin học trẻ',
    grade: 9,
    level: 'nang-cao',
    order_index: 8,
    xp_reward: 200,
    description:
      'Đề luyện Tin học trẻ: Nhập vào một số nguyên dương N bằng khối Hỏi & Đợi. Tính tổng tất cả các số chẵn từ 1 đến N (lưu vào biến "Tổng") và cho nhân vật nói kết quả đó ra màn hình.',
    requirements_json: JSON.stringify([
      'Hỏi và lưu số N từ "trả lời".',
      'Khởi tạo biến "Tổng" = 0 và biến đếm "i" = 1.',
      'Dùng vòng lặp kết hợp phép chia lấy dư (mod) để kiểm tra nếu (i mod 2 = 0) thì cộng i vào biến "Tổng".',
      'Dùng khối "nói (Tổng)" sau vòng lặp để xuất kết quả. Hệ thống sẽ tự chấm với 4 bộ test N khác nhau!'
    ]),
    hints_json: JSON.stringify([
      'Đặt [N] thành (trả lời), đặt [Tổng] thành 0, đặt [i] thành 1.',
      'Lặp lại (N) lần: Nếu <((i) chia lấy dư cho (2)) = (0)> thì thay đổi [Tổng] một lượng (i); sau đó thay đổi [i] một lượng 1.',
      'Ra ngoài vòng lặp, gắn khối "nói (Tổng)". Hãy kiểm tra thử với N = 10 → kết quả phải là 30!'
    ]),
    starter_blocks_json: ws([
      chain(
        block('event_whenflagclicked'),
        block('sensing_askandwait', {}, { QUESTION: txt('Nhập số nguyên dương N:') }),
        block('data_setvariableto', { VARIABLE: 'N' }, { VALUE: { block: block('sensing_answer') } }),
        block('data_setvariableto', { VARIABLE: 'Tổng' }, { VALUE: num(0) }),
        block('data_setvariableto', { VARIABLE: 'i' }, { VALUE: num(1) })
      )
    ]),
    solution_blocks_json: ws([
      chain(
        block('event_whenflagclicked'),
        block('sensing_askandwait', {}, { QUESTION: txt('Nhập số nguyên dương N:') }),
        block('data_setvariableto', { VARIABLE: 'N' }, { VALUE: { block: block('sensing_answer') } }),
        block('data_setvariableto', { VARIABLE: 'Tổng' }, { VALUE: num(0) }),
        block('data_setvariableto', { VARIABLE: 'i' }, { VALUE: num(1) }),
        block(
          'control_repeat',
          {},
          {
            TIMES: { block: block('data_variable', { VARIABLE: 'N' }) },
            SUBSTACK: {
              block: chain(
                block(
                  'control_if',
                  {},
                  {
                    CONDITION: {
                      block: block(
                        'operator_compare',
                        { OP: 'EQ' },
                        {
                          A: {
                            block: block(
                              'operator_mod',
                              {},
                              { A: { block: block('data_variable', { VARIABLE: 'i' }) }, B: num(2) }
                            )
                          },
                          B: num(0)
                        }
                      )
                    },
                    SUBSTACK: {
                      block: block(
                        'data_changevariableby',
                        { VARIABLE: 'Tổng' },
                        { VALUE: { block: block('data_variable', { VARIABLE: 'i' }) } }
                      )
                    }
                  }
                ),
                block('data_changevariableby', { VARIABLE: 'i' }, { VALUE: num(1) })
              )
            }
          }
        ),
        block('looks_say', {}, { MESSAGE: { block: block('data_variable', { VARIABLE: 'Tổng' }) } })
      )
    ]),
    stage_config_json: JSON.stringify({
      costume: 'cat',
      x: 0,
      y: -10,
      direction: 90,
      showGrid: false,
      gameMode: 'none'
    }),
    grader_config_json: JSON.stringify({
      type: 'io',
      requiredBlocks: ['event_whenflagclicked', 'sensing_askandwait', 'control_repeat', 'operator_mod', 'looks_say'],
      testCases: [
        { id: 'n_6', label: 'Test 1: N = 6 → Tổng = 12 (2+4+6)', inputs: ['6'], expectedVar: { name: 'Tổng', value: 12 }, expectedSayContains: '12' },
        { id: 'n_10', label: 'Test 2: N = 10 → Tổng = 30', inputs: ['10'], expectedVar: { name: 'Tổng', value: 30 }, expectedSayContains: '30' },
        { id: 'n_15', label: 'Test 3 (N lẻ): N = 15 → Tổng = 56', inputs: ['15'], expectedVar: { name: 'Tổng', value: 56 }, expectedSayContains: '56' },
        { id: 'n_100', label: 'Test 4 (Lớn): N = 100 → Tổng = 2550', inputs: ['100'], expectedVar: { name: 'Tổng', value: 2550 }, expectedSayContains: '2550' }
      ]
    })
  }
];
