// Kho bài học Lý thuyết từ A-Z bám sát chương trình Tin học 6, 7, 8, 9
// và cấu trúc thư mục Google Drive: LÀM QUEN, KHỐI LỆNH CƠ BẢN, ĐIỀU KHIỂN VÀ LOGIC,
// BIẾN VÀ DỮ LIỆU, MỞ RỘNG & NÂNG CAO, CHUYÊN ĐỀ, DỰ ÁN THỰC HÀNH, TÀI LIỆU 12 CHƯƠNG

export const LESSONS_SEED = [
  // ==================== 1. LÀM QUEN (Lớp 6) ====================
  {
    slug: 'lam-quen-scratch-3-va-he-toa-do',
    module_key: 'lam-quen',
    module_name: 'LÀM QUEN',
    title: 'Bài 1: Làm quen Scratch 3.0, Sân khấu & Hệ tọa độ (x, y)',
    summary: 'Khám phá giao diện Scratch 3.0, 10 nhóm khối lệnh chuẩn màu, vai trò nhân vật (Sprite) và hệ tọa độ sân khấu 480×360.',
    grade: 6,
    level: 'co-ban',
    order_index: 1,
    duration_minutes: 15,
    exercise_slug: 'chao-hoi-va-ve-hinh-vuong',
    content_json: JSON.stringify({
      objectives: [
        'Nhận biết được 4 khu vực chính của giao diện Scratch 3.0: Kho khối lệnh, Khu vực lập trình, Sân khấu, Quản lý nhân vật.',
        'Ghi nhớ bảng màu 10 nhóm khối lệnh chuẩn Scratch 3.0.',
        'Hiểu chính xác hệ trục tọa độ (x, y) trên sân khấu Scratch: x từ -240 đến 240, y từ -180 đến 180.'
      ],
      sections: [
        {
          heading: '1. Scratch 3.0 là gì?',
          body: 'Scratch là ngôn ngữ lập trình kéo thả trực quan do viện MIT phát triển. Thay vì gõ dòng lệnh phức tạp, em ghép các khối lệnh đầy màu sắc như xếp hình Lego để tạo hoạt hình, vẽ hình học, giải toán và lập trình trò chơi.',
          blocks: [
            { category: 'events', text: 'khi bấm vào ⚑ (Cờ xanh)' },
            { category: 'motion', text: 'đi tới điểm x: (0) y: (0)' },
            { category: 'looks', text: 'nói [Xin chào Scratch!] trong (2) giây' }
          ],
          tip: 'Mọi kịch bản Scratch thường bắt đầu bằng một khối Sự kiện (màu vàng) có hình mũ cong ở trên cùng, phổ biến nhất là "khi bấm vào cờ xanh".'
        },
        {
          heading: '2. Hệ tọa độ Sân khấu 4:3 (480 × 360)',
          body: 'Sân khấu Scratch giống như một mặt phẳng tọa độ Toán học với tâm O(0, 0) nằm chính giữa màn hình. Trục ngang là x (từ -240 bên trái đến +240 bên phải), trục dọc là y (từ -180 bên dưới đến +180 bên trên). Hướng mặc định 90° là nhìn sang phải.',
          blocks: [
            { category: 'motion', text: 'đặt hướng bằng (90)' },
            { category: 'motion', text: 'di chuyển (100) bước' }
          ],
          tip: 'Mẹo nhớ nhanh: Tăng x → sang phải, Giảm x → sang trái. Tăng y → đi lên trên, Giảm y → đi xuống dưới.'
        }
      ],
      traceDemo: {
        title: 'Bảng chạy tay (Step-by-step): Nhân vật di chuyển trên trục tọa độ',
        steps: [
          { block: 'khi bấm vào ⚑', category: 'events', vars: { x: 0, y: 0, 'Hướng': '90°' }, note: 'Bắt đầu chương trình tại tâm sân khấu O(0, 0).' },
          { block: 'đi tới điểm x: (-50) y: (0)', category: 'motion', vars: { x: -50, y: 0, 'Hướng': '90°' }, note: 'Nhân vật nhảy sang bên trái 50 bước.' },
          { block: 'thay đổi x một lượng (100)', category: 'motion', vars: { x: 50, y: 0, 'Hướng': '90°' }, note: 'x tăng thêm 100: -50 + 100 = 50.' },
          { block: 'thay đổi y một lượng (60)', category: 'motion', vars: { x: 50, y: 60, 'Hướng': '90°' }, note: 'y tăng thêm 60: nhân vật đi lên vị trí (50, 60).' }
        ]
      }
    }),
    quiz_json: JSON.stringify([
      {
        question: 'Tâm của sân khấu Scratch có tọa độ (x, y) là bao nhiêu?',
        options: ['(0, 0)', '(240, 180)', '(-240, -180)', '(100, 100)'],
        correct: 0,
        explanation: 'Điểm chính giữa sân khấu Scratch luôn là gốc tọa độ (0, 0).'
      },
      {
        question: 'Nhóm khối lệnh Chuyển động (Motion) có màu gì trong Scratch 3.0?',
        options: ['Màu tím', 'Màu xanh dương (#4C97FF)', 'Màu xanh lá', 'Màu cam'],
        correct: 1,
        explanation: 'Chuyển động có màu xanh dương #4C97FF, Hiển thị màu tím #9966FF, Sự kiện màu vàng #FFBF00.'
      },
      {
        question: 'Muốn nhân vật di chuyển LÊN TRÊN 30 bước, em dùng khối lệnh nào?',
        options: ['thay đổi x một lượng 30', 'thay đổi x một lượng -30', 'thay đổi y một lượng 30', 'xoay phải 30 độ'],
        correct: 2,
        explanation: 'Trục y đại diện cho chiều dọc: thay đổi y dương (+30) đưa nhân vật đi lên trên.'
      }
    ])
  },

  // ==================== 2. KHỐI LỆNH CƠ BẢN (Lớp 6) ====================
  {
    slug: 'khoi-lenh-chuyen-dong-hien-thi-am-thanh',
    module_key: 'khoi-lenh-co-ban',
    module_name: 'KHỐI LỆNH CƠ BẢN',
    title: 'Bài 2: Chuyển động, Hiển thị, Âm thanh & Thuật toán tuần tự',
    summary: 'Kết hợp nhóm lệnh Chuyển động, Hiển thị, Âm thanh và Bút vẽ để tạo chương trình chạy theo cấu trúc tuần tự.',
    grade: 6,
    level: 'co-ban',
    order_index: 2,
    duration_minutes: 15,
    exercise_slug: 'chao-hoi-va-ve-hinh-vuong',
    content_json: JSON.stringify({
      objectives: [
        'Hiểu cấu trúc tuần tự: các khối lệnh ghép nối tiếp nhau được thực thi từ trên xuống dưới.',
        'Sử dụng thành thạo khối Nói (Looks), Phát âm thanh (Sound), Di chuyển & Xoay (Motion).',
        'Làm quen với công cụ mở rộng Bút vẽ (Pen): Xóa tất cả, Đặt bút, Nhấc bút.'
      ],
      sections: [
        {
          heading: '1. Cấu trúc tuần tự là gì?',
          body: 'Trong lập trình, cấu trúc tuần tự có nghĩa là máy tính thực hiện từng khối lệnh theo đúng thứ tự từ trên xuống dưới, xong bước 1 mới đến bước 2. Đây là nền tảng đầu tiên của mọi thuật toán.',
          blocks: [
            { category: 'events', text: 'khi bấm vào ⚑' },
            { category: 'sound', text: 'phát âm thanh [Meow]' },
            { category: 'looks', text: 'nói [Tớ bắt đầu vẽ đây!] trong (1) giây' },
            { category: 'pen', text: 'đặt bút' },
            { category: 'motion', text: 'di chuyển (100) bước' }
          ],
          tip: 'Nếu quên khối "đặt bút" (Pen down), nhân vật vẫn di chuyển nhưng sẽ không để lại nét vẽ trên sân khấu!'
        },
        {
          heading: '2. Quy tắc góc xoay khi vẽ đa giác đều',
          body: 'Để vẽ một hình vuông (4 cạnh bằng nhau), sau mỗi cạnh nhân vật cần xoay một góc bằng 360° / 4 = 90°. Tổng quát, khi vẽ đa giác đều n cạnh, góc xoay ngoài luôn bằng 360° / n.',
          blocks: [
            { category: 'motion', text: 'di chuyển (100) bước' },
            { category: 'motion', text: 'xoay phải (90) độ' }
          ],
          tip: 'Công thức vàng vẽ hình Scratch: Số lần lặp × Góc xoay = 360°.'
        }
      ],
      traceDemo: {
        title: 'Bảng chạy tay: Vẽ 2 cạnh đầu của hình vuông cạnh 100',
        steps: [
          { block: 'đi tới điểm x: (0) y: (0), đặt hướng (90)', category: 'motion', vars: { x: 0, y: 0, 'Hướng': '90°', 'Bút': 'Nhấc' }, note: 'Về tâm sân khấu, hướng sang phải.' },
          { block: 'đặt bút', category: 'pen', vars: { x: 0, y: 0, 'Hướng': '90°', 'Bút': 'Đang vẽ' }, note: 'Hạ ngòi bút xuống giấy.' },
          { block: 'di chuyển (100) bước', category: 'motion', vars: { x: 100, y: 0, 'Hướng': '90°', 'Bút': 'Đang vẽ' }, note: 'Vẽ cạnh thứ 1 từ (0,0) đến (100,0).' },
          { block: 'xoay phải (90) độ', category: 'motion', vars: { x: 100, y: 0, 'Hướng': '180°', 'Bút': 'Đang vẽ' }, note: 'Quay đầu xuống dưới (180°).' },
          { block: 'di chuyển (100) bước', category: 'motion', vars: { x: 100, y: -100, 'Hướng': '180°', 'Bút': 'Đang vẽ' }, note: 'Vẽ cạnh thứ 2 từ (100,0) đến (100,-100).' }
        ]
      }
    }),
    quiz_json: JSON.stringify([
      {
        question: 'Để vẽ một hình tam giác đều bằng Scratch, sau mỗi cạnh nhân vật cần xoay góc bao nhiêu độ?',
        options: ['60 độ', '90 độ', '120 độ', '180 độ'],
        correct: 2,
        explanation: 'Góc xoay ngoài của tam giác đều là 360° / 3 = 120° (không phải 60° góc trong!).'
      },
      {
        question: 'Khối lệnh nào giúp xóa sạch toàn bộ nét vẽ cũ trên sân khấu?',
        options: ['nhấc bút', 'ẩn', 'xóa tất cả (Pen)', 'dừng tất cả'],
        correct: 2,
        explanation: 'Khối "xóa tất cả" trong nhóm Bút vẽ (màu xanh ngọc #0FBD8C) sẽ làm sạch sân khấu.'
      }
    ])
  },

  // ==================== 3. ĐIỀU KHIỂN VÀ LOGIC (Lớp 7) ====================
  {
    slug: 'vong-lap-va-ve-hinh-voi-but-ve',
    module_key: 'dieu-khien-logic',
    module_name: 'ĐIỀU KHIỂN VÀ LOGIC',
    title: 'Bài 3: Cấu trúc lặp (Repeat, Forever) & Vẽ hình tròn bằng Bút vẽ',
    summary: 'Tối ưu chương trình ngắn gọn bằng vòng lặp "lặp lại N lần", ứng dụng công thức 360°/n để vẽ đa giác đều và hình tròn.',
    grade: 7,
    level: 'co-ban',
    order_index: 3,
    duration_minutes: 20,
    exercise_slug: 've-hinh-tron',
    content_json: JSON.stringify({
      objectives: [
        'Phân biệt 3 loại vòng lặp trong Scratch: Lặp lại N lần, Lặp mãi mãi, Lặp cho đến khi.',
        'Ứng dụng vòng lặp để rút gọn mã lệnh khi vẽ hình vuông, lục giác, hình tròn.',
        'Hiểu cách xấp xỉ hình tròn bằng đa giác 36 cạnh (lặp 36 lần, mỗi lần xoay 10°).'
      ],
      sections: [
        {
          heading: '1. Tại sao cần dùng Vòng lặp?',
          body: 'Thay vì kéo 4 lần cặp lệnh "di chuyển + xoay phải" (hoặc 36 lần để vẽ hình tròn!), em chỉ cần đặt 1 cặp lệnh vào trong khối "lặp lại N lần". Chương trình vừa ngắn gọn, dễ sửa lại tránh sai sót.',
          blocks: [
            { category: 'pen', text: 'xóa tất cả' },
            { category: 'pen', text: 'đặt bút' },
            { category: 'control', text: 'lặp lại (36) lần {' },
            { category: 'motion', text: '   di chuyển (10) bước' },
            { category: 'motion', text: '   xoay phải (10) độ' },
            { category: 'control', text: '}' }
          ],
          tip: '36 × 10° = 360°! Hình 36 cạnh nhỏ nối liên tiếp sẽ tạo thành một hình tròn mượt mà trên sân khấu.'
        },
        {
          heading: '2. So sánh 3 khối vòng lặp chuẩn',
          body: '• Lặp lại (N) lần: dùng khi biết trước số lần lặp (vẽ hình, lặp 10 câu hỏi).\n• Lặp mãi mãi (Forever): dùng cho vòng lặp game (kiểm tra phím bấm, vật rơi liên tục).\n• Lặp lại cho đến khi <điều kiện>: dừng lại ngay khi điều kiện đúng (ví dụ: lặp đến khi chạm cạnh hoặc hết mạng).',
          blocks: [
            { category: 'control', text: 'lặp lại cho đến khi <đang chạm [cạnh]?>' }
          ],
          tip: 'Khi vẽ hình bằng vòng lặp, hãy đặt tốc độ hoặc bỏ khối "đợi" để hình vẽ hoàn thành nhanh chóng.'
        }
      ],
      traceDemo: {
        title: 'Bảng chạy tay: Vòng lặp vẽ hình tròn (36 bước, mỗi bước 10°)',
        steps: [
          { block: 'lặp lại (36) lần — Lượt 1', category: 'control', vars: { 'Lượt': 1, 'Tổng góc xoay': '10°', 'Số nét': 1 }, note: 'Đi 10 bước, xoay phải 10°.' },
          { block: 'lặp lại (36) lần — Lượt 9', category: 'control', vars: { 'Lượt': 9, 'Tổng góc xoay': '90°', 'Số nét': 9 }, note: 'Đã vẽ được 1/4 vòng tròn (90°).' },
          { block: 'lặp lại (36) lần — Lượt 18', category: 'control', vars: { 'Lượt': 18, 'Tổng góc xoay': '180°', 'Số nét': 18 }, note: 'Đã vẽ được nửa vòng tròn (180°).' },
          { block: 'lặp lại (36) lần — Lượt 36', category: 'control', vars: { 'Lượt': 36, 'Tổng góc xoay': '360°', 'Số nét': 36 }, note: 'Khép kín đủ 360° — Hoàn thành hình tròn!' }
        ]
      }
    }),
    quiz_json: JSON.stringify([
      {
        question: 'Nếu dùng "lặp lại 72 lần" để vẽ một hình tròn khép kín, mỗi lần nhân vật phải xoay bao nhiêu độ?',
        options: ['10 độ', '5 độ', '15 độ', '36 độ'],
        correct: 1,
        explanation: 'Vì 360° / 72 = 5°. Luôn đảm bảo Số lần lặp × Góc xoay = 360°.'
      },
      {
        question: 'Khối vòng lặp nào phù hợp nhất để kiểm tra phím mũi tên liên tục trong trò chơi?',
        options: ['lặp lại 4 lần', 'lặp mãi mãi (Forever)', 'nếu... thì...', 'đợi 1 giây'],
        correct: 1,
        explanation: 'Trong game, nhân vật cần luôn lắng nghe phím bấm của người chơi nên dùng "lặp mãi mãi".'
      }
    ])
  },

  {
    slug: 'cau-truc-re-nhanh-va-bieu-thuc-logic',
    module_key: 'dieu-khien-logic',
    module_name: 'ĐIỀU KHIỂN VÀ LOGIC',
    title: 'Bài 4: Cấu trúc rẽ nhánh (Nếu... thì... / Không thì...) & Logic',
    summary: 'Ra quyết định thông minh trong chương trình bằng khối Nếu... thì..., toán tử so sánh (>, <, =) và toán tử logic (và, hoặc, không phải).',
    grade: 7,
    level: 'kha',
    order_index: 4,
    duration_minutes: 20,
    exercise_slug: 'do-vui-toan-hoc',
    content_json: JSON.stringify({
      objectives: [
        'Phân biệt cấu trúc rẽ nhánh dạng thiếu (Nếu... thì...) và dạng đủ (Nếu... thì... không thì...).',
        'Xây dựng điều kiện hình lục giác từ nhóm Cảm biến và Các phép toán.',
        'Ứng dụng rẽ nhánh để chấm đáp án đúng/sai hoặc kiểm tra va chạm trong game.'
      ],
      sections: [
        {
          heading: '1. Rẽ nhánh dạng thiếu và dạng đủ',
          body: 'Cấu trúc rẽ nhánh cho phép chương trình chọn hướng đi tùy theo điều kiện Đúng hay Sai. Nếu điều kiện trong khung lục giác <> là ĐÚNG, nhánh "thì" chạy; nếu SAI, nhánh "không thì" (nếu có) sẽ chạy.',
          blocks: [
            { category: 'sensing', text: 'hỏi [5 + 7 bằng mấy?] và đợi' },
            { category: 'control', text: 'nếu <(trả lời) = (12)> thì' },
            { category: 'looks', text: '   nói [Chính xác! +10 điểm] trong (2) giây' },
            { category: 'control', text: 'không thì' },
            { category: 'looks', text: '   nói [Chưa đúng rồi!] trong (2) giây' }
          ],
          tip: 'Các khối có hai đầu nhọn (hình lục giác) là khối Điều kiện (Boolean), chỉ trả về Đúng (true) hoặc Sai (false).'
        },
        {
          heading: '2. Phép toán Logic: VÀ, HOẶC, KHÔNG PHẢI',
          body: '• <A> và <B>: Chỉ đúng khi CẢ A và B cùng đúng.\n• <A> hoặc <B>: Đúng khi ít nhất một trong hai điều kiện đúng.\n• không phải <A>: Đảo ngược Đúng thành Sai và ngược lại.',
          blocks: [
            { category: 'operators', text: '<(Điểm) > (8)> và <(Mạng) > (0)>' }
          ],
          tip: 'Kết hợp điều kiện logic giúp tạo luật chơi chặt chẽ như: thắng khi Điểm >= 10 VÀ Thời gian > 0.'
        }
      ],
      traceDemo: {
        title: 'Bảng chạy tay: Kiểm tra đáp án câu đố toán học',
        steps: [
          { block: 'hỏi [8 × 7 bằng mấy?] và đợi', category: 'sensing', vars: { 'trả lời': '56', 'Điểm': 0 }, note: 'Người chơi nhập 56.' },
          { block: 'kiểm tra <(trả lời) = (56)>', category: 'operators', vars: { 'trả lời': '56', 'Kết quả': 'ĐÚNG', 'Điểm': 0 }, note: '56 = 56 là Đúng → vào nhánh THÌ.' },
          { block: 'thay đổi [Điểm] một lượng (1)', category: 'variables', vars: { 'trả lời': '56', 'Điểm': 1 }, note: 'Tăng Điểm từ 0 lên 1.' },
          { block: 'nói [Đúng rồi!]', category: 'looks', vars: { 'trả lời': '56', 'Điểm': 1 }, note: 'Hiển thị lời khen, bỏ qua nhánh KHÔNG THÌ.' }
        ]
      }
    }),
    quiz_json: JSON.stringify([
      {
        question: 'Khi muốn xử lý cả 2 trường hợp (Đúng thì khen, Sai thì báo lỗi), em nên chọn khối nào?',
        options: ['nếu <> thì', 'nếu <> thì ... không thì', 'lặp lại 10 lần', 'đợi đến khi'],
        correct: 1,
        explanation: 'Cấu trúc rẽ nhánh dạng đủ "nếu <> thì ... không thì" xử lý trọn vẹn cả 2 nhánh Đúng và Sai.'
      },
      {
        question: 'Biểu thức <(10 > 5) và (3 = 4)> cho kết quả là gì?',
        options: ['Đúng (True)', 'Sai (False)', '10', 'Lỗi'],
        correct: 1,
        explanation: 'Phép VÀ chỉ Đúng khi cả hai vế cùng Đúng. Vì 3 = 4 là Sai nên cả biểu thức là Sai.'
      }
    ])
  },

  // ==================== 4. BIẾN VÀ DỮ LIỆU (Lớp 8) ====================
  {
    slug: 'bien-so-phep-toan-chuoi-va-danh-sach',
    module_key: 'bien-du-lieu',
    module_name: 'BIẾN VÀ DỮ LIỆU',
    title: 'Bài 5: Biến số, Phép toán, Xử lý chuỗi & Danh sách (List)',
    summary: 'Lưu trữ điểm số, tính toán biểu thức số học, tách ghép ký tự chuỗi và quản lý nhiều dữ liệu cùng lúc với Danh sách.',
    grade: 8,
    level: 'co-ban',
    order_index: 5,
    duration_minutes: 25,
    exercise_slug: 'do-vui-toan-hoc',
    content_json: JSON.stringify({
      objectives: [
        'Hiểu khái niệm Biến số: "chiếc hộp" lưu giá trị có thể thay đổi khi chương trình chạy.',
        'Phân biệt khối "đặt [biến] thành ..." (gán mới) và "thay đổi [biến] một lượng ..." (cộng dồn).',
        'Sử dụng phép toán chuỗi (kết hợp, độ dài, ký tự thứ i) và Danh sách (thêm, xóa, lấy phần tử thứ i).'
      ],
      sections: [
        {
          heading: '1. Biến số và quy tắc Khởi tạo',
          body: 'Mỗi biến số có một tên rõ nghĩa (ví dụ: Điểm, Mạng, Tổng, i). Quy tắc quan trọng nhất: LUÔN đặt giá trị ban đầu cho biến ngay sau khối Cờ xanh (ví dụ: đặt Điểm thành 0) để lần chơi mới không bị cộng dồn điểm cũ!',
          blocks: [
            { category: 'events', text: 'khi bấm vào ⚑' },
            { category: 'variables', text: 'đặt [Điểm] thành (0)' },
            { category: 'variables', text: 'thay đổi [Điểm] một lượng (10)' },
            { category: 'looks', text: 'nói (kết hợp [Điểm của bạn là: ] (Điểm))' }
          ],
          tip: 'Lỗi kinh điển của học sinh lớp 8: nhầm "đặt Điểm thành 1" với "thay đổi Điểm một lượng 1" khiến điểm mãi đứng yên ở số 1!'
        },
        {
          heading: '2. Xử lý Chuỗi (String) & Danh sách (List)',
          body: 'Scratch cung cấp các phép toán xử lý văn bản mạnh mẽ như: kết hợp (join), ký tự thứ (i) của [chuỗi], độ dài của [chuỗi]. Khi cần lưu nhiều số hoặc danh sách tên học sinh, ta dùng Danh sách (List) với chỉ số bắt đầu từ 1.',
          blocks: [
            { category: 'variables', text: 'xóa hết danh sách [DS_So]' },
            { category: 'variables', text: 'thêm (15) vào [DS_So]' },
            { category: 'operators', text: 'ký tự thứ (1) của [Scratch]' }
          ],
          tip: 'Khác với Python/JS (bắt đầu từ 0), trong Scratch phần tử đầu tiên của Chuỗi và Danh sách luôn đánh số từ 1!'
        }
      ],
      traceDemo: {
        title: 'Bảng chạy tay: Tính tổng S = 1 + 2 + 3 + 4 bằng biến đếm i',
        steps: [
          { block: 'đặt [Tổng] thành (0); đặt [i] thành (1)', category: 'variables', vars: { Tổng: 0, i: 1 }, note: 'Khởi tạo Tổng = 0, biến đếm i = 1.' },
          { block: 'Lượt 1: thay đổi [Tổng] theo (i), tăng i thêm 1', category: 'control', vars: { Tổng: 1, i: 2 }, note: 'Tổng = 0 + 1 = 1; i thành 2.' },
          { block: 'Lượt 2: thay đổi [Tổng] theo (i), tăng i thêm 1', category: 'control', vars: { Tổng: 3, i: 3 }, note: 'Tổng = 1 + 2 = 3; i thành 3.' },
          { block: 'Lượt 3: thay đổi [Tổng] theo (i), tăng i thêm 1', category: 'control', vars: { Tổng: 6, i: 4 }, note: 'Tổng = 3 + 3 = 6; i thành 4.' },
          { block: 'Lượt 4: thay đổi [Tổng] theo (i), tăng i thêm 1', category: 'control', vars: { Tổng: 10, i: 5 }, note: 'Tổng = 6 + 4 = 10; kết thúc vòng lặp!' }
        ]
      }
    }),
    quiz_json: JSON.stringify([
      {
        question: 'Giá trị của biến Điểm đang là 5. Sau lệnh "thay đổi [Điểm] một lượng (-2)", biến Điểm bằng bao nhiêu?',
        options: ['-2', '3', '7', '5'],
        correct: 1,
        explanation: '"thay đổi một lượng" cộng thêm giá trị mới vào giá trị cũ: 5 + (-2) = 3.'
      },
      {
        question: 'Khối "ký tự thứ (2) của [TINHOC]" trả về kết quả nào?',
        options: ['T', 'I', 'N', 'H'],
        correct: 1,
        explanation: 'Trong Scratch, chỉ số ký tự đếm từ 1: ký tự 1 là T, ký tự 2 là I.'
      }
    ])
  },

  {
    slug: 'cam-bien-tuong-tac-va-lap-trinh-game',
    module_key: 'bien-du-lieu',
    module_name: 'BIẾN VÀ DỮ LIỆU',
    title: 'Bài 6: Cảm biến bàn phím, Va chạm & Tư duy làm Game tương tác',
    summary: 'Thiết kế vòng lặp game mượt mà với phím mũi tên, phát hiện va chạm (touching), tính điểm và quản lý số mạng sống.',
    grade: 8,
    level: 'kha',
    order_index: 6,
    duration_minutes: 25,
    exercise_slug: 'game-hung-do-vat',
    content_json: JSON.stringify({
      objectives: [
        'Sử dụng cảm biến phím bấm bên trong vòng lặp "lặp mãi mãi" để nhân vật di chuyển mượt.',
        'Sử dụng khối cảm biến "đang chạm [đối tượng]?" để ghi điểm hoặc trừ mạng.',
        'Nắm vững kiến trúc chuẩn của một game mini Scratch: Khởi tạo → Vòng lặp chơi → Điều kiện thắng/thua.'
      ],
      sections: [
        {
          heading: '1. Di chuyển nhân vật mượt bằng phím mũi tên',
          body: 'Để điều khiển giỏ hứng đồ vật sang trái/phải mượt mà không bị khựng, ta đặt hai khối "nếu <phím ... đang được bấm?> thì thay đổi x..." vào trong vòng lặp "lặp mãi mãi".',
          blocks: [
            { category: 'events', text: 'khi bấm vào ⚑' },
            { category: 'variables', text: 'đặt [Điểm] thành (0)' },
            { category: 'control', text: 'lặp mãi mãi {' },
            { category: 'control', text: '   nếu <phím [mũi tên phải] đang được bấm?> thì' },
            { category: 'motion', text: '      thay đổi x một lượng (10)' },
            { category: 'control', text: '   nếu <phím [mũi tên trái] đang được bấm?> thì' },
            { category: 'motion', text: '      thay đổi x một lượng (-10)' },
            { category: 'control', text: '}' }
          ],
          tip: 'Kết hợp thêm kiểm tra "nếu <đang chạm [vật rơi]?> thì thay đổi [Điểm] một lượng (1)" để tạo ngay Game hứng đồ vật!'
        },
        {
          heading: '2. Xử lý va chạm và điều kiện Game Over',
          body: 'Trong game Né chướng ngại vật, em tạo biến Mạng = 3. Mỗi lần chạm vật cản, giảm Mạng đi 1, phát âm thanh cảnh báo và chờ 0.5 giây để tránh bị trừ hết mạng trong 1 tích tắc. Khi Mạng <= 0 thì báo Game Over và "dừng tất cả".',
          blocks: [
            { category: 'control', text: 'nếu <đang chạm [chướng ngại vật]?> thì' },
            { category: 'variables', text: '   thay đổi [Mạng] một lượng (-1)' },
            { category: 'sound', text: '   phát âm thanh [Va chạm]' },
            { category: 'control', text: 'nếu <(Mạng) < (1)> thì' },
            { category: 'control', text: '   dừng [tất cả]' }
          ],
          tip: 'Luôn dùng khối "đợi 0.3 giây" hoặc đẩy nhân vật ra xa sau khi va chạm để không bị tính va chạm lặp liên tiếp!'
        }
      ],
      traceDemo: {
        title: 'Bảng chạy tay: Một khung hình (frame) trong Game hứng đồ vật',
        steps: [
          { block: 'Người chơi giữ phím mũi tên phải', category: 'sensing', vars: { x: 0, 'Vật rơi x': 20, 'Điểm': 0 }, note: 'Cảm biến phím phải = ĐÚNG.' },
          { block: 'thay đổi x một lượng (10)', category: 'motion', vars: { x: 10, 'Vật rơi x': 20, 'Điểm': 0 }, note: 'Giỏ dịch sang phải đến x = 10.' },
          { block: 'kiểm tra <đang chạm [vật rơi]?>', category: 'sensing', vars: { x: 10, 'Va chạm': 'ĐÚNG', 'Điểm': 0 }, note: 'Khoảng cách nhỏ → Đang chạm!' },
          { block: 'thay đổi [Điểm] một lượng (1); phát âm thanh [Ting]', category: 'variables', vars: { x: 10, 'Điểm': 1 }, note: 'Cộng 1 điểm và phát tiếng Ting vui tai.' }
        ]
      }
    }),
    quiz_json: JSON.stringify([
      {
        question: 'Tại sao khi va chạm chướng ngại vật ta thường cần thêm khối "đợi" ngắn hoặc dời vật cản đi chỗ khác?',
        options: ['Để máy tính không bị nóng', 'Vì vòng lặp chạy rất nhanh, nếu không đợi sẽ trừ hết toàn bộ Mạng ngay lập tức', 'Vì Scratch bắt buộc phải có khối đợi', 'Để nhân vật đổi màu'],
        correct: 1,
        explanation: 'Vòng lặp Forever chạy hàng chục lần mỗi giây nên nếu hai vật còn đè lên nhau, Mạng sẽ tụt về 0 chỉ trong nháy mắt.'
      }
    ])
  },

  // ==================== 5. MỞ RỘNG & NÂNG CAO (Lớp 8-9) ====================
  {
    slug: 'thong-diep-ban-sao-va-khoi-cua-toi',
    module_key: 'mo-rong-nang-cao',
    module_name: 'Mở rộng & Nâng cao',
    title: 'Bài 7: Phát tin (Broadcast), Bản sao (Clone) & Khối của tôi (Hàm có tham số)',
    summary: 'Chia nhỏ bài toán lớn thành các hàm tái sử dụng bằng Khối của tôi (My Blocks), kết nối nhiều kịch bản bằng Phát tin.',
    grade: 9,
    level: 'nang-cao',
    order_index: 7,
    duration_minutes: 25,
    exercise_slug: 'hoa-van-hoa-vong-tron-long-nhau',
    content_json: JSON.stringify({
      objectives: [
        'Tạo và gọi Khối của tôi (My Blocks) có tham số truyền vào để tái sử dụng mã lệnh.',
        'Hiểu cơ chế Phát tin (Broadcast) và Khi nhận tin để đồng bộ sự kiện giữa các nhân vật.',
        'Tư duy chia nhỏ chương trình (Modular Programming) — kỹ năng cốt lõi của Tin học 9 và thi Tin học trẻ.'
      ],
      sections: [
        {
          heading: '1. Khối của tôi (Hàm / Thủ tục có tham số)',
          body: 'Khi em cần vẽ 12 hình tròn xoay quanh tâm để tạo bông hoa, thay vì viết lồng nhiều vòng lặp rối rắm, em định nghĩa một khối riêng tên "VeHinhTron" nhận tham số (buoc). Sau đó chỉ cần gọi khối "VeHinhTron (8)" trong vòng lặp 12 lần!',
          blocks: [
            { category: 'myblocks', text: 'định nghĩa khối [VeHinhTron] với tham số (buoc)' },
            { category: 'control', text: 'lặp lại (36) lần {' },
            { category: 'motion', text: '   di chuyển (tham số buoc) bước' },
            { category: 'motion', text: '   xoay phải (10) độ' },
            { category: 'control', text: '}' }
          ],
          tip: 'Khối của tôi có màu hồng đỏ (#FF6680). Trong các đề thi Tin học trẻ, chia hình phức tạp thành các Khối con giúp code cực kỳ sạch đẹp và được cộng điểm cấu trúc!'
        },
        {
          heading: '2. Phát tin (Broadcast) đồng bộ kịch bản',
          body: 'Khối "phát tin [BatDau]" gửi một tín hiệu vô hình đến tất cả kịch bản đang chờ "khi nhận tin [BatDau]". Cách này dùng để chuyển màn chơi, thông báo Game Over hoặc kích hoạt nhiều hành động đồng thời.',
          blocks: [
            { category: 'events', text: 'phát tin [ThangCuoc]' },
            { category: 'events', text: 'khi nhận tin [ThangCuoc]' },
            { category: 'sound', text: 'phát âm thanh [Chiến thắng]' }
          ],
          tip: 'Đặt tên tin nhắn rõ ràng không dấu hoặc tiếng Việt dễ hiểu như "Man1", "GameOver", "VeHoa".'
        }
      ],
      traceDemo: {
        title: 'Bảng chạy tay: Gọi Khối của tôi VeHinhTron(8) lặp 6 lần vẽ bông hoa',
        steps: [
          { block: 'đặt bút; bắt đầu lặp 6 lần', category: 'pen', vars: { 'Cánh hoa': 0, 'Hướng': '90°', 'Màu bút': '#0FBD8C' }, note: 'Chuẩn bị vẽ bông hoa 6 cánh tròn.' },
          { block: 'gọi khối [VeHinhTron] (8)', category: 'myblocks', vars: { 'Cánh hoa': 1, 'Hướng': '90°', 'Màu bút': '#0FBD8C' }, note: 'Nhảy vào định nghĩa VeHinhTron với buoc = 8, vẽ xong 1 vòng tròn.' },
          { block: 'xoay phải (60) độ; thay đổi màu bút (25)', category: 'motion', vars: { 'Cánh hoa': 1, 'Hướng': '150°', 'Màu bút': 'Màu mới' }, note: 'Xoay 360/6 = 60° và đổi màu sang cánh tiếp theo.' },
          { block: 'Lặp đủ 6 lần → 6 × 60° = 360°', category: 'control', vars: { 'Cánh hoa': 6, 'Hướng': '90°', 'Kết quả': 'Hoa 6 cánh' }, note: 'Hoàn thiện hoa văn vòng tròn lồng nhau cân đối!' }
        ]
      }
    }),
    quiz_json: JSON.stringify([
      {
        question: 'Lợi ích lớn nhất của việc dùng "Khối của tôi" (My Blocks) là gì?',
        options: ['Làm nhân vật chạy chậm hơn', 'Chia nhỏ bài toán, tái sử dụng đoạn lệnh nhiều lần với tham số khác nhau', 'Chỉ dùng để phát nhạc', 'Thay thế hoàn toàn nút Cờ xanh'],
        correct: 1,
        explanation: 'Khối của tôi tương đương với Hàm/Thủ tục trong lập trình bậc cao, giúp tái sử dụng và dễ bảo trì.'
      },
      {
        question: 'Muốn vẽ bông hoa gồm 12 vòng tròn đều nhau xung quanh tâm, sau mỗi vòng tròn cần xoay bao nhiêu độ?',
        options: ['12 độ', '30 độ', '45 độ', '60 độ'],
        correct: 1,
        explanation: '360° / 12 = 30°. Sau mỗi hình tròn xoay 30° thì 12 hình tròn sẽ phân bố đều quanh tâm.'
      }
    ])
  },

  // ==================== 6. CHUYÊN ĐỀ (Vẽ hoa văn & Giải toán Tin học trẻ) ====================
  {
    slug: 'chuyen-de-hoa-van-ngoi-sao-va-hinh-hoc',
    module_key: 'chuyen-de',
    module_name: 'CHUYÊN ĐỀ',
    title: 'Bài 8: Chuyên đề Vẽ hình & Hoa văn Hình học (Ngôi sao, Vòng lặp lồng nhau)',
    summary: 'Bí quyết tính góc vẽ ngôi sao 5 cánh (144°), vòng lặp lồng nhau và hiệu ứng cầu vồng đổi màu bút theo chuẩn đề Tin học trẻ.',
    grade: 7,
    level: 'kha',
    order_index: 8,
    duration_minutes: 20,
    exercise_slug: 'hoa-van-ngoi-sao',
    content_json: JSON.stringify({
      objectives: [
        'Hiểu công thức góc xoay ngôi sao 5 cánh đều: 144° (vì 5 × 144° = 720° = 2 vòng tròn).',
        'Biết cách dùng vòng lặp lồng nhau (vòng lặp trong vòng lặp) để xoay đối xứng tạo hoa văn.',
        'Sử dụng khối "thay đổi màu bút một lượng" để tạo hiệu ứng cầu vồng nghệ thuật.'
      ],
      sections: [
        {
          heading: '1. Công thức vẽ Ngôi sao 5 cánh',
          body: 'Khác với đa giác lồi quay 1 vòng (360°), ngôi sao 5 cánh quay 2 vòng trọn vẹn (720°) qua 5 đỉnh. Do đó góc xoay tại mỗi đỉnh ngôi sao là 720° / 5 = 144°!',
          blocks: [
            { category: 'control', text: 'lặp lại (5) lần {' },
            { category: 'motion', text: '   di chuyển (100) bước' },
            { category: 'motion', text: '   xoay phải (144) độ' },
            { category: 'control', text: '}' }
          ],
          tip: 'Hãy nhớ con số ma thuật 144° cho ngôi sao 5 cánh — xuất hiện rất thường xuyên trong các bài kiểm tra và đề thi Tin học trẻ!'
        },
        {
          heading: '2. Vòng lặp lồng nhau tạo Hoa văn ngôi sao',
          body: 'Khi đặt vòng lặp vẽ 1 ngôi sao vào bên trong vòng lặp ngoài (ví dụ lặp 12 lần), sau mỗi ngôi sao ta xoay 360° / 12 = 30° và đổi màu bút, kết quả sẽ là một bức hoa văn ngôi sao lung linh!',
          blocks: [
            { category: 'control', text: 'lặp lại (12) lần {' },
            { category: 'control', text: '   lặp lại (5) lần { di chuyển (90); xoay phải (144) }' },
            { category: 'motion', text: '   xoay phải (30) độ' },
            { category: 'pen', text: '   thay đổi màu bút một lượng (25)' },
            { category: 'control', text: '}' }
          ],
          tip: 'Vòng lặp ngoài chạy 12 lần, vòng lặp trong chạy 5 lần → Tổng cộng vẽ 12 × 5 = 60 đoạn thẳng!'
        }
      ],
      traceDemo: {
        title: 'Bảng chạy tay: Vòng lặp lồng nhau vẽ 6 ngôi sao xoay 60°',
        steps: [
          { block: 'Vòng ngoài lượt 1: vẽ ngôi sao 5 cánh (5×144°)', category: 'control', vars: { 'Sao đã vẽ': 1, 'Số đoạn': 5, 'Góc ban đầu': '90°' }, note: 'Hoàn thành ngôi sao số 1.' },
          { block: 'xoay phải (60) độ; đổi màu bút', category: 'motion', vars: { 'Sao đã vẽ': 1, 'Số đoạn': 5, 'Góc ban đầu': '150°' }, note: 'Xoay trục sang góc 150°.' },
          { block: 'Vòng ngoài lượt 2: vẽ ngôi sao thứ 2', category: 'control', vars: { 'Sao đã vẽ': 2, 'Số đoạn': 10, 'Góc ban đầu': '150°' }, note: 'Ngôi sao 2 lệch 60° so với ngôi sao 1.' },
          { block: 'Hoàn thành lượt 6', category: 'pen', vars: { 'Sao đã vẽ': 6, 'Số đoạn': 30, 'Góc ban đầu': '90°' }, note: '30 đoạn thẳng tạo thành hoa văn sao đối xứng hoàn hảo!' }
        ]
      }
    }),
    quiz_json: JSON.stringify([
      {
        question: 'Góc xoay chuẩn tại mỗi đỉnh để vẽ ngôi sao 5 cánh đều trong Scratch là bao nhiêu độ?',
        options: ['72 độ', '108 độ', '144 độ', '120 độ'],
        correct: 2,
        explanation: '720° / 5 = 144°.'
      },
      {
        question: 'Vòng lặp ngoài lặp 8 lần, bên trong có vòng lặp 5 lần vẽ 1 cạnh. Tổng cộng nhân vật vẽ bao nhiêu cạnh?',
        options: ['13 cạnh', '40 cạnh', '8 cạnh', '5 cạnh'],
        correct: 1,
        explanation: 'Số lần thực hiện bằng tích số lần lặp: 8 × 5 = 40 cạnh.'
      }
    ])
  },

  {
    slug: 'chuyen-de-giai-toan-on-thi-tin-hoc-tre',
    module_key: 'chuyen-de',
    module_name: 'CHUYÊN ĐỀ',
    title: 'Bài 9: Chuyên đề Giải toán Số học & Ôn thi Tin học trẻ (Chia hết, Tổng dãy số)',
    summary: 'Phương pháp giải các dạng toán thi Tin học trẻ trên Scratch: nhập N, kiểm tra tính chia hết (mod), tính tổng có điều kiện và tối ưu thuật toán.',
    grade: 9,
    level: 'nang-cao',
    order_index: 9,
    duration_minutes: 30,
    exercise_slug: 'tong-so-chan-tin-hoc-tre',
    content_json: JSON.stringify({
      objectives: [
        'Sử dụng thành thạo phép chia lấy dư (mod) để kiểm tra số chẵn, số lẻ, ước số.',
        'Xây dựng thuật toán duyệt từ 1 đến N bằng biến đếm i và biến tích lũy Tổng.',
        'Kiểm tra độ đúng đắn của chương trình bằng nhiều bộ test đầu vào khác nhau (N nhỏ, N chẵn, N lẻ).'
      ],
      sections: [
        {
          heading: '1. Phép chia lấy dư (mod) trong bài toán số học',
          body: 'Số nguyên k là số chẵn khi và chỉ khi (k chia lấy dư cho 2) = 0. Tổng quát, k chia hết cho m khi (k mod m) = 0. Đây là công cụ số 1 trong mọi đề thi Tin học trẻ bảng A & B.',
          blocks: [
            { category: 'control', text: 'nếu <((i) chia lấy dư cho (2)) = (0)> thì' },
            { category: 'variables', text: '   thay đổi [Tổng] một lượng (i)' }
          ],
          tip: 'Với bài toán cần chạy nhanh cho N lớn (ví dụ N = 100000), ngoài cách duyệt từng bước ta có thể tăng i mỗi lần 2 đơn vị hoặc dùng công thức toán học!'
        },
        {
          heading: '2. Khuôn mẫu Input → Process → Output khi chấm tự động',
          body: 'Trong các hệ thống chấm bài tự động (Auto-Grader) và thi Tin học trẻ:\n1. Input: dùng "hỏi [...] và đợi", lưu "trả lời" vào biến N.\n2. Process: đặt Tổng = 0, i = 1, lặp N lần để kiểm tra và cộng dồn.\n3. Output: dùng khối "nói (Tổng)" để in chính xác kết quả cuối cùng.',
          blocks: [
            { category: 'sensing', text: 'hỏi [Nhập số nguyên dương N:] và đợi' },
            { category: 'variables', text: 'đặt [N] thành (trả lời)' },
            { category: 'variables', text: 'đặt [Tổng] thành (0)' },
            { category: 'variables', text: 'đặt [i] thành (1)' },
            { category: 'control', text: 'lặp lại (N) lần { ... }' },
            { category: 'looks', text: 'nói (Tổng)' }
          ],
          tip: 'Hãy đảm bảo khối "nói (Tổng)" nằm NGOÀI vòng lặp để nhân vật chỉ báo kết quả cuối cùng sau khi tính xong!'
        }
      ],
      traceDemo: {
        title: 'Bảng chạy tay: Tính tổng các số chẵn từ 1 đến N = 6',
        steps: [
          { block: 'N = 6, Tổng = 0, i = 1', category: 'variables', vars: { N: 6, i: 1, 'i mod 2': 1, Tổng: 0 }, note: 'i = 1 là số lẻ → không cộng.' },
          { block: 'i = 2 → (2 mod 2 = 0) ĐÚNG', category: 'control', vars: { N: 6, i: 2, 'i mod 2': 0, Tổng: 2 }, note: 'Cộng 2 vào Tổng → Tổng = 2.' },
          { block: 'i = 4 → (4 mod 2 = 0) ĐÚNG', category: 'control', vars: { N: 6, i: 4, 'i mod 2': 0, Tổng: 6 }, note: 'Bỏ qua i=3, cộng 4 → Tổng = 6.' },
          { block: 'i = 6 → (6 mod 2 = 0) ĐÚNG', category: 'control', vars: { N: 6, i: 6, 'i mod 2': 0, Tổng: 12 }, note: 'Bỏ qua i=5, cộng 6 → Tổng = 12.' },
          { block: 'nói (Tổng)', category: 'looks', vars: { 'Đầu ra': '12' }, note: 'In ra 12 (2 + 4 + 6 = 12). Đạt 100% test!' }
        ]
      }
    }),
    quiz_json: JSON.stringify([
      {
        question: 'Biểu thức nào kiểm tra biến k chia hết cho 3 trong Scratch?',
        options: ['(k / 3) = 0', '(k chia lấy dư cho 3) = 0', '(k * 3) = 0', '(k - 3) = 0'],
        correct: 1,
        explanation: 'Một số chia hết cho 3 khi số dư của phép chia cho 3 bằng 0: (k mod 3) = 0.'
      },
      {
        question: 'Với N = 10, tổng các số chẵn từ 1 đến 10 là bao nhiêu?',
        options: ['20', '25', '30', '55'],
        correct: 2,
        explanation: '2 + 4 + 6 + 8 + 10 = 30.'
      }
    ])
  },

  // ==================== 7. DỰ ÁN THỰC HÀNH (Tổng hợp) ====================
  {
    slug: 'du-an-thuc-hanh-game-ne-chuong-ngai-vat',
    module_key: 'du-an-thuc-hanh',
    module_name: 'Dự án thực hành & Dự án mẫu',
    title: 'Bài 10: Hướng dẫn dự án Game Né chướng ngại vật & Tối ưu trò chơi',
    summary: 'Phân tích kiến trúc hoàn chỉnh dự án Game Né chướng ngại vật: khởi tạo vị trí, điều khiển 4 hướng, hệ thống 3 mạng sống và kết thúc game.',
    grade: 8,
    level: 'nang-cao',
    order_index: 10,
    duration_minutes: 20,
    exercise_slug: 'ne-chuong-ngai-vat',
    content_json: JSON.stringify({
      objectives: [
        'Lập trình nhân vật Tên lửa/Mèo di chuyển linh hoạt theo phím mũi tên Trái/Phải/Lên/Xuống.',
        'Quản lý trạng thái trò chơi với biến Mạng (khởi đầu bằng 3) và điều kiện kết thúc khi Mạng = 0.',
        'Kết hợp hiệu ứng âm thanh và lời thoại thông báo khi va chạm hoặc kết thúc.'
      ],
      sections: [
        {
          heading: '1. Phân tích luồng hoạt động của dự án',
          body: 'Một game né chướng ngại vật chuẩn gồm 3 phần rõ ràng:\n1. Khởi tạo: đưa nhân vật về góc an toàn x = -140, y = 0; đặt biến Mạng = 3.\n2. Vòng lặp chính: lắng nghe phím Lên/Xuống/Trái/Phải để né vật cản đang lao tới.\n3. Xử lý va chạm: nếu chạm chướng ngại vật → trừ 1 Mạng, bật tiếng Va chạm; nếu Mạng < 1 → nói "Game Over!" và dừng tất cả.',
          blocks: [
            { category: 'events', text: 'khi bấm vào ⚑' },
            { category: 'variables', text: 'đặt [Mạng] thành (3)' },
            { category: 'motion', text: 'đi tới điểm x: (-140) y: (0)' },
            { category: 'control', text: 'lặp mãi mãi { kiểm tra phím & kiểm tra va chạm }' }
          ],
          tip: 'Hãy thử bấm vào nút "Thực hành dự án này" bên dưới để lập trình và tự chơi thử ngay trên Sân khấu 4:3!'
        }
      ],
      traceDemo: {
        title: 'Bảng chạy tay: Xử lý khi Tên lửa va chạm thiên thạch',
        steps: [
          { block: 'Khởi tạo: Mạng = 3, x = -140, y = 0', category: 'variables', vars: { Mạng: 3, x: -140, y: 0 }, note: 'Sẵn sàng vào trận.' },
          { block: 'Bấm phím mũi tên Lên → thay đổi y (+10)', category: 'motion', vars: { Mạng: 3, x: -140, y: 10 }, note: 'Tên lửa bay lên né thiên thạch.' },
          { block: 'Chạm chướng ngại vật → thay đổi Mạng (-1)', category: 'sensing', vars: { Mạng: 2, 'Âm thanh': 'Va chạm' }, note: 'Mất 1 mạng, còn 2 mạng.' },
          { block: 'Khi Mạng = 0 → nói [Game Over!]; dừng [tất cả]', category: 'control', vars: { Mạng: 0, 'Trạng thái': 'Kết thúc' }, note: 'Trò chơi kết thúc gọn gàng.' }
        ]
      }
    }),
    quiz_json: JSON.stringify([
      {
        question: 'Khối lệnh nào dùng để dừng toàn bộ các kịch bản khi biến Mạng giảm về 0?',
        options: ['ẩn nhân vật', 'nhấc bút', 'dừng [tất cả]', 'đặt Mạng thành 3'],
        correct: 2,
        explanation: 'Khối "dừng [tất cả]" trong nhóm Điều khiển sẽ kết thúc trò chơi ngay lập tức.'
      }
    ])
  }
];
