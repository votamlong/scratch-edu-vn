import * as Blockly from 'blockly';

export const SCRATCH_COLORS = {
  motion: '#4C97FF',
  looks: '#9966FF',
  sound: '#CF63CF',
  events: '#FFBF00',
  control: '#FFAB19',
  sensing: '#5CB1D6',
  operators: '#59C059',
  variables: '#FF8C1A',
  myblocks: '#FF6680',
  pen: '#0FBD8C'
};

export const BLOCK_TYPE_LABELS = {
  event_whenflagclicked: 'khi bấm vào cờ xanh',
  event_whenkeypressed: 'khi bấm phím',
  event_whenbroadcastreceived: 'khi nhận tin',
  event_broadcast: 'phát tin',
  motion_movesteps: 'di chuyển () bước',
  motion_turnright: 'xoay phải () độ',
  motion_turnleft: 'xoay trái () độ',
  motion_gotoxy: 'đi tới điểm x: y:',
  motion_pointindirection: 'đặt hướng bằng',
  motion_changexby: 'thay đổi x một lượng',
  motion_changeyby: 'thay đổi y một lượng',
  motion_setx: 'đặt x bằng',
  motion_sety: 'đặt y bằng',
  looks_sayforsecs: 'nói ... trong ... giây',
  looks_say: 'nói ...',
  looks_thinkforsecs: 'nghĩ ... trong ... giây',
  looks_switchcostume: 'đổi trang phục',
  sound_play: 'phát âm thanh',
  control_wait: 'đợi () giây',
  control_repeat: 'lặp lại () lần',
  control_forever: 'lặp mãi mãi',
  control_if: 'nếu <> thì',
  control_if_else: 'nếu <> thì ... không thì',
  control_repeat_until: 'lặp lại cho đến khi <>',
  control_stop: 'dừng kịch bản',
  sensing_askandwait: 'hỏi ... và đợi',
  sensing_answer: 'trả lời',
  sensing_keypressed: 'phím ... đang được bấm?',
  sensing_touching: 'đang chạm ...?',
  operator_arithmetic: 'phép tính (+, -, ×, ÷)',
  operator_compare: 'so sánh (>, <, =)',
  operator_mod: 'chia lấy dư (mod)',
  operator_join: 'kết hợp chuỗi',
  data_setvariableto: 'đặt biến thành',
  data_changevariableby: 'thay đổi biến một lượng',
  data_variable: 'giá trị biến',
  procedures_define: 'định nghĩa Khối của tôi',
  procedures_call: 'gọi Khối của tôi',
  pen_clear: 'xóa tất cả (Bút vẽ)',
  pen_down: 'đặt bút (Pen down)',
  pen_up: 'nhấc bút (Pen up)',
  pen_setcolor: 'chọn màu bút',
  pen_changecolorby: 'thay đổi màu bút một lượng',
  pen_setsize: 'đặt kích thước bút'
};

let blocksRegistered = false;

export function registerScratchBlocks() {
  if (blocksRegistered) return;
  blocksRegistered = true;

  const numShadow = (val) => ({
    shadow: { type: 'scratch_number', fields: { NUM: val } }
  });
  const txtShadow = (val) => ({
    shadow: { type: 'scratch_text', fields: { TEXT: val } }
  });

  // Value literals
  Blockly.Blocks['scratch_number'] = {
    init() {
      this.appendDummyInput().appendField(new Blockly.FieldNumber(0), 'NUM');
      this.setOutput(true, null);
      this.setColour('#ffffff');
    }
  };

  Blockly.Blocks['scratch_text'] = {
    init() {
      this.appendDummyInput().appendField(new Blockly.FieldTextInput(''), 'TEXT');
      this.setOutput(true, null);
      this.setColour('#ffffff');
    }
  };

  // ==================== 1. EVENTS (#FFBF00) ====================
  Blockly.Blocks['event_whenflagclicked'] = {
    init() {
      this.appendDummyInput().appendField('⚑ khi bấm vào cờ xanh');
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.events);
      this.setStyle('events_blocks');
    }
  };

  Blockly.Blocks['event_whenkeypressed'] = {
    init() {
      this.appendDummyInput()
        .appendField('khi bấm phím')
        .appendField(
          new Blockly.FieldDropdown([
            ['phím trắng', 'space'],
            ['mũi tên phải', 'right'],
            ['mũi tên trái', 'left'],
            ['mũi tên lên', 'up'],
            ['mũi tên xuống', 'down']
          ]),
          'KEY'
        );
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.events);
      this.setStyle('events_blocks');
    }
  };

  Blockly.Blocks['event_whenbroadcastreceived'] = {
    init() {
      this.appendDummyInput()
        .appendField('khi nhận tin')
        .appendField(new Blockly.FieldTextInput('tin nhắn 1'), 'MESSAGE');
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.events);
      this.setStyle('events_blocks');
    }
  };

  Blockly.Blocks['event_broadcast'] = {
    init() {
      this.appendDummyInput()
        .appendField('phát tin')
        .appendField(new Blockly.FieldTextInput('tin nhắn 1'), 'MESSAGE');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.events);
    }
  };

  // ==================== 2. MOTION (#4C97FF) ====================
  Blockly.Blocks['motion_movesteps'] = {
    init() {
      this.appendValueInput('STEPS').appendField('di chuyển');
      this.appendDummyInput().appendField('bước');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.motion);
    }
  };

  Blockly.Blocks['motion_turnright'] = {
    init() {
      this.appendValueInput('DEGREES').appendField('xoay phải ↻');
      this.appendDummyInput().appendField('độ');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.motion);
    }
  };

  Blockly.Blocks['motion_turnleft'] = {
    init() {
      this.appendValueInput('DEGREES').appendField('xoay trái ↺');
      this.appendDummyInput().appendField('độ');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.motion);
    }
  };

  Blockly.Blocks['motion_gotoxy'] = {
    init() {
      this.appendValueInput('X').appendField('đi tới điểm x:');
      this.appendValueInput('Y').appendField('y:');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.motion);
    }
  };

  Blockly.Blocks['motion_pointindirection'] = {
    init() {
      this.appendValueInput('DIRECTION').appendField('đặt hướng bằng');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.motion);
    }
  };

  Blockly.Blocks['motion_changexby'] = {
    init() {
      this.appendValueInput('DX').appendField('thay đổi x một lượng');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.motion);
    }
  };

  Blockly.Blocks['motion_changeyby'] = {
    init() {
      this.appendValueInput('DY').appendField('thay đổi y một lượng');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.motion);
    }
  };

  Blockly.Blocks['motion_setx'] = {
    init() {
      this.appendValueInput('X').appendField('đặt x bằng');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.motion);
    }
  };

  Blockly.Blocks['motion_sety'] = {
    init() {
      this.appendValueInput('Y').appendField('đặt y bằng');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.motion);
    }
  };

  Blockly.Blocks['motion_xposition'] = {
    init() {
      this.appendDummyInput().appendField('tọa độ x');
      this.setOutput(true, 'Number');
      this.setColour(SCRATCH_COLORS.motion);
    }
  };

  Blockly.Blocks['motion_yposition'] = {
    init() {
      this.appendDummyInput().appendField('tọa độ y');
      this.setOutput(true, 'Number');
      this.setColour(SCRATCH_COLORS.motion);
    }
  };

  Blockly.Blocks['motion_direction'] = {
    init() {
      this.appendDummyInput().appendField('hướng');
      this.setOutput(true, 'Number');
      this.setColour(SCRATCH_COLORS.motion);
    }
  };

  // ==================== 3. LOOKS (#9966FF) ====================
  Blockly.Blocks['looks_sayforsecs'] = {
    init() {
      this.appendValueInput('MESSAGE').appendField('nói');
      this.appendValueInput('SECS').appendField('trong');
      this.appendDummyInput().appendField('giây');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.looks);
    }
  };

  Blockly.Blocks['looks_say'] = {
    init() {
      this.appendValueInput('MESSAGE').appendField('nói');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.looks);
    }
  };

  Blockly.Blocks['looks_thinkforsecs'] = {
    init() {
      this.appendValueInput('MESSAGE').appendField('nghĩ');
      this.appendValueInput('SECS').appendField('trong');
      this.appendDummyInput().appendField('giây');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.looks);
    }
  };

  Blockly.Blocks['looks_show'] = {
    init() {
      this.appendDummyInput().appendField('hiện');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.looks);
    }
  };

  Blockly.Blocks['looks_hide'] = {
    init() {
      this.appendDummyInput().appendField('ẩn');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.looks);
    }
  };

  Blockly.Blocks['looks_setsizeto'] = {
    init() {
      this.appendValueInput('SIZE').appendField('đặt kích thước thành');
      this.appendDummyInput().appendField('%');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.looks);
    }
  };

  Blockly.Blocks['looks_switchcostume'] = {
    init() {
      this.appendDummyInput()
        .appendField('đổi trang phục sang')
        .appendField(
          new Blockly.FieldDropdown([
            ['Mèo Scratch', 'cat'],
            ['Chiếc Giỏ', 'basket'],
            ['Phi thuyền Tên lửa', 'rocket'],
            ['Ngôi sao', 'star'],
            ['Quả táo', 'apple'],
            ['Bọ cánh cứng', 'beetle']
          ]),
          'COSTUME'
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.looks);
    }
  };

  // ==================== 4. SOUND (#CF63CF) ====================
  Blockly.Blocks['sound_play'] = {
    init() {
      this.appendDummyInput()
        .appendField('phát âm thanh')
        .appendField(
          new Blockly.FieldDropdown([
            ['Meow', 'meow'],
            ['Ting (Ghi điểm)', 'ting'],
            ['Chiến thắng', 'win'],
            ['Va chạm', 'bonk'],
            ['Pop', 'pop']
          ]),
          'SOUND'
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.sound);
    }
  };

  Blockly.Blocks['sound_playnote'] = {
    init() {
      this.appendValueInput('NOTE').appendField('chơi nốt nhạc');
      this.appendValueInput('BEATS').appendField('trong');
      this.appendDummyInput().appendField('nhịp');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.sound);
    }
  };

  // ==================== 5. CONTROL (#FFAB19) ====================
  Blockly.Blocks['control_wait'] = {
    init() {
      this.appendValueInput('DURATION').appendField('đợi');
      this.appendDummyInput().appendField('giây');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.control);
    }
  };

  Blockly.Blocks['control_repeat'] = {
    init() {
      this.appendValueInput('TIMES').appendField('lặp lại');
      this.appendDummyInput().appendField('lần');
      this.appendStatementInput('SUBSTACK');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.control);
    }
  };

  Blockly.Blocks['control_forever'] = {
    init() {
      this.appendDummyInput().appendField('lặp mãi mãi');
      this.appendStatementInput('SUBSTACK');
      this.setPreviousStatement(true, null);
      this.setColour(SCRATCH_COLORS.control);
    }
  };

  Blockly.Blocks['control_if'] = {
    init() {
      this.appendValueInput('CONDITION').setCheck('Boolean').appendField('nếu');
      this.appendDummyInput().appendField('thì');
      this.appendStatementInput('SUBSTACK');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.control);
    }
  };

  Blockly.Blocks['control_if_else'] = {
    init() {
      this.appendValueInput('CONDITION').setCheck('Boolean').appendField('nếu');
      this.appendDummyInput().appendField('thì');
      this.appendStatementInput('SUBSTACK');
      this.appendDummyInput().appendField('không thì');
      this.appendStatementInput('SUBSTACK2');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.control);
    }
  };

  Blockly.Blocks['control_repeat_until'] = {
    init() {
      this.appendValueInput('CONDITION').setCheck('Boolean').appendField('lặp lại cho đến khi');
      this.appendStatementInput('SUBSTACK');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.control);
    }
  };

  Blockly.Blocks['control_stop'] = {
    init() {
      this.appendDummyInput()
        .appendField('dừng')
        .appendField(
          new Blockly.FieldDropdown([
            ['tất cả', 'all'],
            ['kịch bản này', 'this_script']
          ]),
          'STOP_OPTION'
        );
      this.setPreviousStatement(true, null);
      this.setColour(SCRATCH_COLORS.control);
    }
  };

  // ==================== 6. SENSING (#5CB1D6) ====================
  Blockly.Blocks['sensing_askandwait'] = {
    init() {
      this.appendValueInput('QUESTION').appendField('hỏi');
      this.appendDummyInput().appendField('và đợi');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.sensing);
    }
  };

  Blockly.Blocks['sensing_answer'] = {
    init() {
      this.appendDummyInput().appendField('trả lời');
      this.setOutput(true, null);
      this.setColour(SCRATCH_COLORS.sensing);
    }
  };

  Blockly.Blocks['sensing_keypressed'] = {
    init() {
      this.appendDummyInput()
        .appendField('phím')
        .appendField(
          new Blockly.FieldDropdown([
            ['mũi tên phải', 'right'],
            ['mũi tên trái', 'left'],
            ['mũi tên lên', 'up'],
            ['mũi tên xuống', 'down'],
            ['phím trắng', 'space']
          ]),
          'KEY'
        )
        .appendField('đang được bấm?');
      this.setOutput(true, 'Boolean');
      this.setColour(SCRATCH_COLORS.sensing);
    }
  };

  Blockly.Blocks['sensing_touching'] = {
    init() {
      this.appendDummyInput()
        .appendField('đang chạm')
        .appendField(
          new Blockly.FieldDropdown([
            ['vật rơi', 'falling_item'],
            ['chướng ngại vật', 'obstacle'],
            ['cạnh sân khấu', 'edge']
          ]),
          'TARGET'
        )
        .appendField('?');
      this.setOutput(true, 'Boolean');
      this.setColour(SCRATCH_COLORS.sensing);
    }
  };

  Blockly.Blocks['sensing_resettimer'] = {
    init() {
      this.appendDummyInput().appendField('đặt lại đồng hồ bấm giờ');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.sensing);
    }
  };

  Blockly.Blocks['sensing_timer'] = {
    init() {
      this.appendDummyInput().appendField('đồng hồ bấm giờ');
      this.setOutput(true, 'Number');
      this.setColour(SCRATCH_COLORS.sensing);
    }
  };

  // ==================== 7. OPERATORS (#59C059) ====================
  Blockly.Blocks['operator_arithmetic'] = {
    init() {
      this.appendValueInput('A');
      this.appendDummyInput().appendField(
        new Blockly.FieldDropdown([
          ['+', 'ADD'],
          ['-', 'SUB'],
          ['×', 'MUL'],
          ['÷', 'DIV']
        ]),
        'OP'
      );
      this.appendValueInput('B');
      this.setInputsInline(true);
      this.setOutput(true, 'Number');
      this.setColour(SCRATCH_COLORS.operators);
    }
  };

  Blockly.Blocks['operator_random'] = {
    init() {
      this.appendValueInput('FROM').appendField('lấy ngẫu nhiên từ');
      this.appendValueInput('TO').appendField('đến');
      this.setInputsInline(true);
      this.setOutput(true, 'Number');
      this.setColour(SCRATCH_COLORS.operators);
    }
  };

  Blockly.Blocks['operator_compare'] = {
    init() {
      this.appendValueInput('A');
      this.appendDummyInput().appendField(
        new Blockly.FieldDropdown([
          ['=', 'EQ'],
          ['>', 'GT'],
          ['<', 'LT']
        ]),
        'OP'
      );
      this.appendValueInput('B');
      this.setInputsInline(true);
      this.setOutput(true, 'Boolean');
      this.setColour(SCRATCH_COLORS.operators);
    }
  };

  Blockly.Blocks['operator_logic'] = {
    init() {
      this.appendValueInput('A').setCheck('Boolean');
      this.appendDummyInput().appendField(
        new Blockly.FieldDropdown([
          ['và', 'AND'],
          ['hoặc', 'OR']
        ]),
        'OP'
      );
      this.appendValueInput('B').setCheck('Boolean');
      this.setInputsInline(true);
      this.setOutput(true, 'Boolean');
      this.setColour(SCRATCH_COLORS.operators);
    }
  };

  Blockly.Blocks['operator_not'] = {
    init() {
      this.appendValueInput('OPERAND').setCheck('Boolean').appendField('không phải');
      this.setInputsInline(true);
      this.setOutput(true, 'Boolean');
      this.setColour(SCRATCH_COLORS.operators);
    }
  };

  Blockly.Blocks['operator_join'] = {
    init() {
      this.appendValueInput('STRING1').appendField('kết hợp');
      this.appendValueInput('STRING2').appendField('và');
      this.setInputsInline(true);
      this.setOutput(true, 'String');
      this.setColour(SCRATCH_COLORS.operators);
    }
  };

  Blockly.Blocks['operator_letter_of'] = {
    init() {
      this.appendValueInput('LETTER').appendField('ký tự thứ');
      this.appendValueInput('STRING').appendField('của');
      this.setInputsInline(true);
      this.setOutput(true, 'String');
      this.setColour(SCRATCH_COLORS.operators);
    }
  };

  Blockly.Blocks['operator_length'] = {
    init() {
      this.appendValueInput('STRING').appendField('độ dài của');
      this.setInputsInline(true);
      this.setOutput(true, 'Number');
      this.setColour(SCRATCH_COLORS.operators);
    }
  };

  Blockly.Blocks['operator_mod'] = {
    init() {
      this.appendValueInput('A');
      this.appendValueInput('B').appendField('chia lấy dư cho');
      this.setInputsInline(true);
      this.setOutput(true, 'Number');
      this.setColour(SCRATCH_COLORS.operators);
    }
  };

  Blockly.Blocks['operator_round'] = {
    init() {
      this.appendValueInput('NUM').appendField('làm tròn');
      this.setInputsInline(true);
      this.setOutput(true, 'Number');
      this.setColour(SCRATCH_COLORS.operators);
    }
  };

  Blockly.Blocks['operator_mathop'] = {
    init() {
      this.appendDummyInput().appendField(
        new Blockly.FieldDropdown([
          ['giá trị tuyệt đối', 'abs'],
          ['căn bậc 2', 'sqrt'],
          ['làm tròn xuống', 'floor'],
          ['làm tròn lên', 'ceiling'],
          ['sin', 'sin'],
          ['cos', 'cos']
        ]),
        'OPERATOR'
      );
      this.appendValueInput('NUM').appendField('của');
      this.setInputsInline(true);
      this.setOutput(true, 'Number');
      this.setColour(SCRATCH_COLORS.operators);
    }
  };

  // ==================== 8. VARIABLES & LISTS (#FF8C1A) ====================
  Blockly.Blocks['data_setvariableto'] = {
    init() {
      this.appendDummyInput()
        .appendField('đặt biến')
        .appendField(new Blockly.FieldTextInput('Điểm'), 'VARIABLE')
        .appendField('thành');
      this.appendValueInput('VALUE');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.variables);
    }
  };

  Blockly.Blocks['data_changevariableby'] = {
    init() {
      this.appendDummyInput()
        .appendField('thay đổi biến')
        .appendField(new Blockly.FieldTextInput('Điểm'), 'VARIABLE')
        .appendField('một lượng');
      this.appendValueInput('VALUE');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.variables);
    }
  };

  Blockly.Blocks['data_variable'] = {
    init() {
      this.appendDummyInput()
        .appendField('biến')
        .appendField(new Blockly.FieldTextInput('Điểm'), 'VARIABLE');
      this.setOutput(true, null);
      this.setColour(SCRATCH_COLORS.variables);
    }
  };

  Blockly.Blocks['data_deletealloflist'] = {
    init() {
      this.appendDummyInput()
        .appendField('xóa hết danh sách')
        .appendField(new Blockly.FieldTextInput('DS'), 'LIST');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#FF661A');
    }
  };

  Blockly.Blocks['data_addtolist'] = {
    init() {
      this.appendValueInput('ITEM').appendField('thêm');
      this.appendDummyInput()
        .appendField('vào danh sách')
        .appendField(new Blockly.FieldTextInput('DS'), 'LIST');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#FF661A');
    }
  };

  Blockly.Blocks['data_itemoflist'] = {
    init() {
      this.appendValueInput('INDEX').appendField('phần tử thứ');
      this.appendDummyInput()
        .appendField('của danh sách')
        .appendField(new Blockly.FieldTextInput('DS'), 'LIST');
      this.setInputsInline(true);
      this.setOutput(true, null);
      this.setColour('#FF661A');
    }
  };

  Blockly.Blocks['data_lengthoflist'] = {
    init() {
      this.appendDummyInput()
        .appendField('độ dài danh sách')
        .appendField(new Blockly.FieldTextInput('DS'), 'LIST');
      this.setOutput(true, 'Number');
      this.setColour('#FF661A');
    }
  };

  // ==================== 9. MY BLOCKS (#FF6680) ====================
  Blockly.Blocks['procedures_define'] = {
    init() {
      this.appendDummyInput()
        .appendField('định nghĩa khối')
        .appendField(new Blockly.FieldTextInput('VeHinhTron'), 'NAME')
        .appendField('tham số')
        .appendField(new Blockly.FieldTextInput('buoc'), 'PARAM');
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.myblocks);
      this.setStyle('myblocks_hat');
    }
  };

  Blockly.Blocks['procedures_call'] = {
    init() {
      this.appendDummyInput()
        .appendField('gọi khối')
        .appendField(new Blockly.FieldTextInput('VeHinhTron'), 'NAME')
        .appendField('với giá trị');
      this.appendValueInput('ARG');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.myblocks);
    }
  };

  Blockly.Blocks['procedures_param'] = {
    init() {
      this.appendDummyInput()
        .appendField('tham số')
        .appendField(new Blockly.FieldTextInput('buoc'), 'PARAM');
      this.setOutput(true, null);
      this.setColour(SCRATCH_COLORS.myblocks);
    }
  };

  // ==================== 10. PEN (#0FBD8C) ====================
  Blockly.Blocks['pen_clear'] = {
    init() {
      this.appendDummyInput().appendField('xóa tất cả nét vẽ');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.pen);
    }
  };

  Blockly.Blocks['pen_down'] = {
    init() {
      this.appendDummyInput().appendField('đặt bút (bắt đầu vẽ)');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.pen);
    }
  };

  Blockly.Blocks['pen_up'] = {
    init() {
      this.appendDummyInput().appendField('nhấc bút');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.pen);
    }
  };

  Blockly.Blocks['pen_setcolor'] = {
    init() {
      this.appendDummyInput()
        .appendField('chọn màu bút')
        .appendField(
          new Blockly.FieldDropdown([
            ['Xanh dương', '#4C97FF'],
            ['Xanh ngọc', '#0FBD8C'],
            ['Tím Scratch', '#9966FF'],
            ['Hồng đỏ', '#FF6680'],
            ['Cam rực rỡ', '#FF8C1A'],
            ['Vàng tươi', '#FFBF00'],
            ['Xanh lá', '#59C059'],
            ['Đỏ tươi', '#EF4444'],
            ['Đen', '#1E293B']
          ]),
          'COLOR'
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.pen);
    }
  };

  Blockly.Blocks['pen_changecolorby'] = {
    init() {
      this.appendValueInput('COLOR').appendField('thay đổi màu bút một lượng');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.pen);
    }
  };

  Blockly.Blocks['pen_setsize'] = {
    init() {
      this.appendValueInput('SIZE').appendField('đặt kích thước bút bằng');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(SCRATCH_COLORS.pen);
    }
  };

  // Expose shadow helper for toolbox construction
  void numShadow;
  void txtShadow;
}

export const SCRATCH_THEME = Blockly.Theme.defineTheme('scratch3_vn', {
  base: Blockly.Themes.Zelos,
  blockStyles: {
    events_blocks: {
      colourPrimary: SCRATCH_COLORS.events,
      colourSecondary: '#CC9900',
      colourTertiary: '#CC9900',
      hat: 'cap'
    },
    myblocks_hat: {
      colourPrimary: SCRATCH_COLORS.myblocks,
      colourSecondary: '#FF4D6A',
      colourTertiary: '#FF3355',
      hat: 'cap'
    }
  },
  componentStyles: {
    workspaceBackgroundColour: '#F9FAFB',
    toolboxBackgroundColour: '#FFFFFF',
    toolboxForegroundColour: '#334155',
    flyoutBackgroundColour: '#F1F5F9',
    flyoutForegroundColour: '#1E293B',
    flyoutOpacity: 0.96,
    scrollbarColour: '#CBD5E1',
    insertionMarkerColour: '#4C97FF',
    insertionMarkerOpacity: 0.35
  },
  fontStyle: {
    family: '"Be Vietnam Pro", sans-serif',
    weight: '600',
    size: 12
  }
});

const ns = (n) => ({ shadow: { type: 'scratch_number', fields: { NUM: n } } });
const ts = (s) => ({ shadow: { type: 'scratch_text', fields: { TEXT: s } } });

export const SCRATCH_TOOLBOX = {
  kind: 'categoryToolbox',
  contents: [
    {
      kind: 'category',
      name: 'Chuyển động',
      colour: SCRATCH_COLORS.motion,
      contents: [
        { kind: 'block', type: 'motion_movesteps', inputs: { STEPS: ns(10) } },
        { kind: 'block', type: 'motion_turnright', inputs: { DEGREES: ns(15) } },
        { kind: 'block', type: 'motion_turnleft', inputs: { DEGREES: ns(15) } },
        { kind: 'block', type: 'motion_gotoxy', inputs: { X: ns(0), Y: ns(0) } },
        { kind: 'block', type: 'motion_pointindirection', inputs: { DIRECTION: ns(90) } },
        { kind: 'block', type: 'motion_changexby', inputs: { DX: ns(10) } },
        { kind: 'block', type: 'motion_changeyby', inputs: { DY: ns(10) } },
        { kind: 'block', type: 'motion_setx', inputs: { X: ns(0) } },
        { kind: 'block', type: 'motion_sety', inputs: { Y: ns(0) } },
        { kind: 'block', type: 'motion_xposition' },
        { kind: 'block', type: 'motion_yposition' },
        { kind: 'block', type: 'motion_direction' }
      ]
    },
    {
      kind: 'category',
      name: 'Hiển thị',
      colour: SCRATCH_COLORS.looks,
      contents: [
        { kind: 'block', type: 'looks_sayforsecs', inputs: { MESSAGE: ts('Xin chào!'), SECS: ns(2) } },
        { kind: 'block', type: 'looks_say', inputs: { MESSAGE: ts('Xin chào!') } },
        { kind: 'block', type: 'looks_thinkforsecs', inputs: { MESSAGE: ts('Hmm...'), SECS: ns(2) } },
        { kind: 'block', type: 'looks_switchcostume' },
        { kind: 'block', type: 'looks_setsizeto', inputs: { SIZE: ns(100) } },
        { kind: 'block', type: 'looks_show' },
        { kind: 'block', type: 'looks_hide' }
      ]
    },
    {
      kind: 'category',
      name: 'Âm thanh',
      colour: SCRATCH_COLORS.sound,
      contents: [
        { kind: 'block', type: 'sound_play' },
        { kind: 'block', type: 'sound_playnote', inputs: { NOTE: ns(60), BEATS: ns(0.5) } }
      ]
    },
    {
      kind: 'category',
      name: 'Sự kiện',
      colour: SCRATCH_COLORS.events,
      contents: [
        { kind: 'block', type: 'event_whenflagclicked' },
        { kind: 'block', type: 'event_whenkeypressed' },
        { kind: 'block', type: 'event_broadcast' },
        { kind: 'block', type: 'event_whenbroadcastreceived' }
      ]
    },
    {
      kind: 'category',
      name: 'Điều khiển',
      colour: SCRATCH_COLORS.control,
      contents: [
        { kind: 'block', type: 'control_wait', inputs: { DURATION: ns(0.5) } },
        { kind: 'block', type: 'control_repeat', inputs: { TIMES: ns(10) } },
        { kind: 'block', type: 'control_forever' },
        { kind: 'block', type: 'control_if' },
        { kind: 'block', type: 'control_if_else' },
        { kind: 'block', type: 'control_repeat_until' },
        { kind: 'block', type: 'control_stop' }
      ]
    },
    {
      kind: 'category',
      name: 'Cảm biến',
      colour: SCRATCH_COLORS.sensing,
      contents: [
        { kind: 'block', type: 'sensing_askandwait', inputs: { QUESTION: ts('Tên bạn là gì?') } },
        { kind: 'block', type: 'sensing_answer' },
        { kind: 'block', type: 'sensing_keypressed' },
        { kind: 'block', type: 'sensing_touching' },
        { kind: 'block', type: 'sensing_resettimer' },
        { kind: 'block', type: 'sensing_timer' }
      ]
    },
    {
      kind: 'category',
      name: 'Các phép toán',
      colour: SCRATCH_COLORS.operators,
      contents: [
        { kind: 'block', type: 'operator_arithmetic', fields: { OP: 'ADD' }, inputs: { A: ns(1), B: ns(1) } },
        { kind: 'block', type: 'operator_arithmetic', fields: { OP: 'MUL' }, inputs: { A: ns(2), B: ns(3) } },
        { kind: 'block', type: 'operator_random', inputs: { FROM: ns(1), TO: ns(10) } },
        { kind: 'block', type: 'operator_compare', fields: { OP: 'EQ' }, inputs: { A: ns(0), B: ns(0) } },
        { kind: 'block', type: 'operator_compare', fields: { OP: 'GT' }, inputs: { A: ns(0), B: ns(50) } },
        { kind: 'block', type: 'operator_compare', fields: { OP: 'LT' }, inputs: { A: ns(0), B: ns(50) } },
        { kind: 'block', type: 'operator_logic', fields: { OP: 'AND' } },
        { kind: 'block', type: 'operator_not' },
        { kind: 'block', type: 'operator_join', inputs: { STRING1: ts('Điểm: '), STRING2: ts('10') } },
        { kind: 'block', type: 'operator_letter_of', inputs: { LETTER: ns(1), STRING: ts('Scratch') } },
        { kind: 'block', type: 'operator_length', inputs: { STRING: ts('Scratch') } },
        { kind: 'block', type: 'operator_mod', inputs: { A: ns(10), B: ns(2) } },
        { kind: 'block', type: 'operator_round', inputs: { NUM: ns(3.6) } },
        { kind: 'block', type: 'operator_mathop', inputs: { NUM: ns(16) } }
      ]
    },
    {
      kind: 'category',
      name: 'Biến số',
      colour: SCRATCH_COLORS.variables,
      contents: [
        { kind: 'block', type: 'data_setvariableto', fields: { VARIABLE: 'Điểm' }, inputs: { VALUE: ns(0) } },
        { kind: 'block', type: 'data_changevariableby', fields: { VARIABLE: 'Điểm' }, inputs: { VALUE: ns(1) } },
        { kind: 'block', type: 'data_variable', fields: { VARIABLE: 'Điểm' } },
        { kind: 'block', type: 'data_deletealloflist', fields: { LIST: 'DS' } },
        { kind: 'block', type: 'data_addtolist', fields: { LIST: 'DS' }, inputs: { ITEM: ts('10') } },
        { kind: 'block', type: 'data_itemoflist', fields: { LIST: 'DS' }, inputs: { INDEX: ns(1) } },
        { kind: 'block', type: 'data_lengthoflist', fields: { LIST: 'DS' } }
      ]
    },
    {
      kind: 'category',
      name: 'Khối của tôi',
      colour: SCRATCH_COLORS.myblocks,
      contents: [
        { kind: 'block', type: 'procedures_define' },
        { kind: 'block', type: 'procedures_call', inputs: { ARG: ns(10) } },
        { kind: 'block', type: 'procedures_param' }
      ]
    },
    {
      kind: 'category',
      name: 'Bút vẽ',
      colour: SCRATCH_COLORS.pen,
      contents: [
        { kind: 'block', type: 'pen_clear' },
        { kind: 'block', type: 'pen_down' },
        { kind: 'block', type: 'pen_up' },
        { kind: 'block', type: 'pen_setcolor' },
        { kind: 'block', type: 'pen_changecolorby', inputs: { COLOR: ns(25) } },
        { kind: 'block', type: 'pen_setsize', inputs: { SIZE: ns(3) } }
      ]
    }
  ]
};
