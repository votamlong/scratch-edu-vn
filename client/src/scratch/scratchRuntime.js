import { playMidiNote, playScratchSound } from './scratchSound.js';

function hslToHex(h, s = 82, l = 54) {
  const hh = ((h % 360) + 360) % 360;
  const sl = s / 100;
  const ll = l / 100;
  const a = sl * Math.min(ll, 1 - ll);
  const f = (n) => {
    const k = (n + hh / 30) % 12;
    const color = ll - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function hexToHue(hex) {
  const clean = String(hex || '#4C97FF').replace('#', '');
  if (clean.length !== 6) return 210;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return 210;
  let h = 0;
  const d = max - min;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return Math.round(h * 60);
}

export function createInitialStageState(stageConfig = {}) {
  const mode = stageConfig.gameMode || 'none';
  return {
    x: Number(stageConfig.x ?? 0),
    y: Number(stageConfig.y ?? 0),
    direction: Number(stageConfig.direction ?? 90),
    size: 100,
    visible: true,
    costume: stageConfig.costume || 'cat',
    bubbleText: '',
    bubbleType: 'say', // 'say' | 'think'
    penDown: false,
    penColor: '#4C97FF',
    penHue: 215,
    penSize: 3,
    penSegments: [],
    variables: {},
    lists: {},
    sayHistory: [],
    askHistory: [],
    soundHistory: [],
    totalTurn: 0,
    stepLog: [],
    gameMode: mode,
    fallingItem: mode === 'catch' ? { x: 40, y: 155, speed: 4.5 } : null,
    obstacle: mode === 'dodge' ? { x: 220, y: 0, speed: 6 } : null,
    activePrompt: null,
    stopped: false,
    running: false
  };
}

export class ScratchRuntime {
  constructor({
    workspaceJson,
    stageConfig = {},
    headless = false,
    stepMode = false,
    virtualInputs = [],
    virtualKeys = null,
    virtualTouching = null,
    maxSteps = 4500,
    onStateChange = null,
    onHighlightBlock = null,
    onAsk = null
  }) {
    this.workspaceJson = workspaceJson || { blocks: { blocks: [] } };
    this.stageConfig = stageConfig;
    this.headless = headless;
    this.stepMode = stepMode;
    this.virtualInputs = [...virtualInputs];
    this.virtualKeys = virtualKeys || new Set();
    this.virtualTouching = virtualTouching || new Set();
    this.maxSteps = maxSteps;
    this.onStateChange = onStateChange;
    this.onHighlightBlock = onHighlightBlock;
    this.onAsk = onAsk;

    this.state = createInitialStageState(stageConfig);
    this.pressedKeys = new Set();
    this.answer = '';
    this.startTime = Date.now();
    this.stepsExecuted = 0;
    this.aborted = false;
    this.procedures = new Map();
    this.broadcastHandlers = new Map();
    this.keyHandlers = new Map();
    this.paramStack = [];
    this.stepResolver = null;
    this.gameTickTimer = null;
    this.touchCooldown = 0;

    this._indexTopBlocks();
  }

  _indexTopBlocks() {
    const topBlocks = this.workspaceJson?.blocks?.blocks || [];
    for (const blk of topBlocks) {
      if (blk.type === 'procedures_define') {
        const name = String(blk.fields?.NAME || '').trim();
        const param = String(blk.fields?.PARAM || '').trim();
        if (name) {
          this.procedures.set(name, { param, body: blk.next?.block || null });
        }
      } else if (blk.type === 'event_whenbroadcastreceived') {
        const msg = String(blk.fields?.MESSAGE || '').trim();
        if (!this.broadcastHandlers.has(msg)) this.broadcastHandlers.set(msg, []);
        this.broadcastHandlers.get(msg).push(blk.next?.block || null);
      } else if (blk.type === 'event_whenkeypressed') {
        const key = String(blk.fields?.KEY || 'space');
        if (!this.keyHandlers.has(key)) this.keyHandlers.set(key, []);
        this.keyHandlers.get(key).push(blk.next?.block || null);
      }
    }
  }

  emitState() {
    if (this.onStateChange) {
      this.onStateChange({
        ...this.state,
        penSegments: [...this.state.penSegments],
        variables: { ...this.state.variables },
        lists: Object.fromEntries(Object.entries(this.state.lists).map(([k, v]) => [k, [...v]])),
        stepLog: this.state.stepLog.slice(-18),
        fallingItem: this.state.fallingItem ? { ...this.state.fallingItem } : null,
        obstacle: this.state.obstacle ? { ...this.state.obstacle } : null
      });
    }
  }

  setKeyState(key, isDown) {
    if (isDown) {
      this.pressedKeys.add(key);
      if (this.state.running && !this.headless && this.keyHandlers.has(key)) {
        for (const startBlock of this.keyHandlers.get(key)) {
          if (startBlock) this._runChain(startBlock).catch(() => {});
        }
      }
    } else {
      this.pressedKeys.delete(key);
    }
  }

  triggerNextStep() {
    if (this.stepResolver) {
      const resolve = this.stepResolver;
      this.stepResolver = null;
      resolve();
    }
  }

  stop() {
    this.aborted = true;
    this.state.stopped = true;
    this.state.running = false;
    this.state.activePrompt = null;
    if (this.gameTickTimer) {
      clearInterval(this.gameTickTimer);
      this.gameTickTimer = null;
    }
    if (this.stepResolver) {
      const resolve = this.stepResolver;
      this.stepResolver = null;
      resolve();
    }
    if (this.onHighlightBlock) this.onHighlightBlock(null);
    this.emitState();
  }

  _startGamePhysics() {
    if (this.headless || this.state.gameMode === 'none') return;
    if (this.gameTickTimer) clearInterval(this.gameTickTimer);
    this.gameTickTimer = setInterval(() => {
      if (this.aborted || !this.state.running) return;
      if (this.touchCooldown > 0) this.touchCooldown--;

      if (this.state.gameMode === 'catch' && this.state.fallingItem) {
        this.state.fallingItem.y -= this.state.fallingItem.speed;
        if (this.state.fallingItem.y < -170) {
          this.state.fallingItem.y = 165;
          this.state.fallingItem.x = Math.round((Math.random() * 360) - 180);
        }
        this.emitState();
      } else if (this.state.gameMode === 'dodge' && this.state.obstacle) {
        this.state.obstacle.x -= this.state.obstacle.speed;
        if (this.state.obstacle.x < -230) {
          this.state.obstacle.x = 230;
          this.state.obstacle.y = Math.round((Math.random() * 260) - 130);
        }
        this.emitState();
      }
    }, 35);
  }

  async runFlagScripts() {
    this.aborted = false;
    this.state.running = true;
    this.state.stopped = false;
    this.startTime = Date.now();
    this.emitState();

    this._startGamePhysics();

    const topBlocks = this.workspaceJson?.blocks?.blocks || [];
    const flagScripts = topBlocks.filter((b) => b.type === 'event_whenflagclicked');

    try {
      await Promise.all(
        flagScripts.map(async (hat) => {
          if (this.stepMode && !this.headless) {
            await this._pauseForStep(hat, 'Bắt đầu: khi bấm vào cờ xanh');
          }
          if (hat.next?.block) {
            await this._runChain(hat.next.block);
          }
        })
      );
    } finally {
      if (this.gameTickTimer) {
        clearInterval(this.gameTickTimer);
        this.gameTickTimer = null;
      }
      this.state.running = false;
      if (this.onHighlightBlock) this.onHighlightBlock(null);
      this.emitState();
    }

    return this.state;
  }

  async _pauseForStep(blk, label) {
    if (this.aborted) return;
    if (this.onHighlightBlock) this.onHighlightBlock(blk.id || null);
    this.state.stepLog.push({
      step: this.stepsExecuted + 1,
      blockType: blk.type,
      label,
      x: Math.round(this.state.x),
      y: Math.round(this.state.y),
      vars: { ...this.state.variables }
    });
    this.emitState();

    if (this.stepMode && !this.headless) {
      await new Promise((resolve) => {
        this.stepResolver = resolve;
      });
    }
  }

  _getInputBlock(blk, inputName) {
    const inp = blk.inputs?.[inputName];
    if (!inp) return null;
    return inp.block || inp.shadow || null;
  }

  _evalValue(valBlk) {
    if (!valBlk) return 0;
    const f = valBlk.fields || {};

    switch (valBlk.type) {
      case 'scratch_number':
        return Number(f.NUM ?? 0);
      case 'scratch_text':
        return String(f.TEXT ?? '');
      case 'motion_xposition':
        return Math.round(this.state.x * 100) / 100;
      case 'motion_yposition':
        return Math.round(this.state.y * 100) / 100;
      case 'motion_direction':
        return Math.round(this.state.direction * 100) / 100;
      case 'sensing_answer': {
        const trimmed = String(this.answer).trim();
        if (trimmed !== '' && !Number.isNaN(Number(trimmed))) return Number(trimmed);
        return this.answer;
      }
      case 'sensing_timer':
        return Math.round(((Date.now() - this.startTime) / 1000) * 10) / 10;
      case 'sensing_keypressed': {
        const key = f.KEY || 'space';
        return this.pressedKeys.has(key) || this.virtualKeys.has(key);
      }
      case 'sensing_touching': {
        const target = f.TARGET || 'edge';
        if (this.virtualTouching.has(target)) return true;
        if (target === 'edge') {
          return Math.abs(this.state.x) >= 225 || Math.abs(this.state.y) >= 165;
        }
        if (target === 'falling_item' && this.state.fallingItem) {
          const dist = Math.hypot(this.state.x - this.state.fallingItem.x, this.state.y - this.state.fallingItem.y);
          if (dist < 42 && this.touchCooldown === 0) {
            if (!this.headless) {
              this.state.fallingItem.y = 165;
              this.state.fallingItem.x = Math.round(Math.random() * 360 - 180);
              this.touchCooldown = 6;
            }
            return true;
          }
          return false;
        }
        if (target === 'obstacle' && this.state.obstacle) {
          const dist = Math.hypot(this.state.x - this.state.obstacle.x, this.state.y - this.state.obstacle.y);
          if (dist < 42 && this.touchCooldown === 0) {
            if (!this.headless) {
              this.state.obstacle.x = 230;
              this.state.obstacle.y = Math.round(Math.random() * 260 - 130);
              this.touchCooldown = 8;
            }
            return true;
          }
          return false;
        }
        return false;
      }
      case 'operator_arithmetic': {
        const a = Number(this._evalValue(this._getInputBlock(valBlk, 'A'))) || 0;
        const b = Number(this._evalValue(this._getInputBlock(valBlk, 'B'))) || 0;
        if (f.OP === 'SUB') return a - b;
        if (f.OP === 'MUL') return a * b;
        if (f.OP === 'DIV') return b === 0 ? 0 : a / b;
        return a + b;
      }
      case 'operator_random': {
        const from = Number(this._evalValue(this._getInputBlock(valBlk, 'FROM'))) || 0;
        const to = Number(this._evalValue(this._getInputBlock(valBlk, 'TO'))) || 10;
        const min = Math.min(from, to);
        const max = Math.max(from, to);
        return Math.floor(Math.random() * (max - min + 1)) + min;
      }
      case 'operator_compare': {
        const rawA = this._evalValue(this._getInputBlock(valBlk, 'A'));
        const rawB = this._evalValue(this._getInputBlock(valBlk, 'B'));
        const numA = Number(rawA);
        const numB = Number(rawB);
        const bothNum = !Number.isNaN(numA) && !Number.isNaN(numB) && String(rawA).trim() !== '' && String(rawB).trim() !== '';
        if (f.OP === 'GT') return bothNum ? numA > numB : String(rawA) > String(rawB);
        if (f.OP === 'LT') return bothNum ? numA < numB : String(rawA) < String(rawB);
        return bothNum ? numA === numB : String(rawA).trim().toLowerCase() === String(rawB).trim().toLowerCase();
      }
      case 'operator_logic': {
        const a = Boolean(this._evalValue(this._getInputBlock(valBlk, 'A')));
        const b = Boolean(this._evalValue(this._getInputBlock(valBlk, 'B')));
        return f.OP === 'OR' ? a || b : a && b;
      }
      case 'operator_not':
        return !Boolean(this._evalValue(this._getInputBlock(valBlk, 'OPERAND')));
      case 'operator_join': {
        const s1 = String(this._evalValue(this._getInputBlock(valBlk, 'STRING1')) ?? '');
        const s2 = String(this._evalValue(this._getInputBlock(valBlk, 'STRING2')) ?? '');
        return s1 + s2;
      }
      case 'operator_letter_of': {
        const idx = Number(this._evalValue(this._getInputBlock(valBlk, 'LETTER'))) || 1;
        const str = String(this._evalValue(this._getInputBlock(valBlk, 'STRING')) ?? '');
        return str[idx - 1] || '';
      }
      case 'operator_length': {
        const str = String(this._evalValue(this._getInputBlock(valBlk, 'STRING')) ?? '');
        return str.length;
      }
      case 'operator_mod': {
        const a = Number(this._evalValue(this._getInputBlock(valBlk, 'A'))) || 0;
        const b = Number(this._evalValue(this._getInputBlock(valBlk, 'B'))) || 1;
        if (b === 0) return 0;
        return ((a % b) + b) % b;
      }
      case 'operator_round':
        return Math.round(Number(this._evalValue(this._getInputBlock(valBlk, 'NUM'))) || 0);
      case 'operator_mathop': {
        const n = Number(this._evalValue(this._getInputBlock(valBlk, 'NUM'))) || 0;
        switch (f.OPERATOR) {
          case 'abs': return Math.abs(n);
          case 'floor': return Math.floor(n);
          case 'ceiling': return Math.ceil(n);
          case 'sqrt': return n < 0 ? 0 : Math.sqrt(n);
          case 'sin': return Math.sin((n * Math.PI) / 180);
          case 'cos': return Math.cos((n * Math.PI) / 180);
          default: return n;
        }
      }
      case 'data_variable': {
        const name = String(f.VARIABLE || 'Điểm');
        return this.state.variables[name] ?? 0;
      }
      case 'data_itemoflist': {
        const listName = String(f.LIST || 'DS');
        const idx = Number(this._evalValue(this._getInputBlock(valBlk, 'INDEX'))) || 1;
        const arr = this.state.lists[listName] || [];
        return arr[idx - 1] ?? '';
      }
      case 'data_lengthoflist': {
        const listName = String(f.LIST || 'DS');
        return (this.state.lists[listName] || []).length;
      }
      case 'procedures_param': {
        const pName = String(f.PARAM || '');
        for (let i = this.paramStack.length - 1; i >= 0; i--) {
          if (pName in this.paramStack[i]) return this.paramStack[i][pName];
        }
        return 0;
      }
      default:
        return 0;
    }
  }

  _moveSpriteTo(newX, newY) {
    const prevX = this.state.x;
    const prevY = this.state.y;
    const clampedX = Math.max(-235, Math.min(235, newX));
    const clampedY = Math.max(-175, Math.min(175, newY));

    if (this.state.penDown && (Math.abs(clampedX - prevX) > 0.01 || Math.abs(clampedY - prevY) > 0.01)) {
      this.state.penSegments.push({
        x1: prevX,
        y1: prevY,
        x2: clampedX,
        y2: clampedY,
        color: this.state.penColor,
        size: this.state.penSize
      });
    }
    this.state.x = clampedX;
    this.state.y = clampedY;
  }

  async _yieldFrame(ms = 12) {
    if (this.headless || this.aborted) return;
    await new Promise((r) => setTimeout(r, ms));
  }

  async _runChain(startBlock) {
    let curr = startBlock;
    while (curr && !this.aborted && !this.state.stopped) {
      if (this.stepsExecuted >= this.maxSteps) {
        break;
      }
      const sig = await this._execBlock(curr);
      if (sig === 'STOP_SCRIPT' || sig === 'STOP_ALL') {
        if (sig === 'STOP_ALL') this.state.stopped = true;
        return sig;
      }
      curr = curr.next?.block || null;
    }
    return 'OK';
  }

  async _execBlock(blk) {
    if (!blk || this.aborted || this.state.stopped) return 'STOP_ALL';
    this.stepsExecuted++;
    const f = blk.fields || {};

    if (this.stepMode && !this.headless) {
      await this._pauseForStep(blk, blk.type);
      if (this.aborted) return 'STOP_ALL';
    } else if (!this.headless && this.onHighlightBlock) {
      this.onHighlightBlock(blk.id || null);
    }

    switch (blk.type) {
      // ---- Motion ----
      case 'motion_movesteps': {
        const steps = Number(this._evalValue(this._getInputBlock(blk, 'STEPS'))) || 0;
        const rad = ((90 - this.state.direction) * Math.PI) / 180;
        const nx = this.state.x + Math.cos(rad) * steps;
        const ny = this.state.y + Math.sin(rad) * steps;
        this._moveSpriteTo(nx, ny);
        this.emitState();
        if (!this.headless && !this.stepMode && this.stepsExecuted % 3 === 0) await this._yieldFrame(10);
        break;
      }
      case 'motion_turnright': {
        const deg = Number(this._evalValue(this._getInputBlock(blk, 'DEGREES'))) || 0;
        this.state.direction = (this.state.direction + deg) % 360;
        this.state.totalTurn += Math.abs(deg);
        this.emitState();
        break;
      }
      case 'motion_turnleft': {
        const deg = Number(this._evalValue(this._getInputBlock(blk, 'DEGREES'))) || 0;
        this.state.direction = (this.state.direction - deg + 360) % 360;
        this.state.totalTurn += Math.abs(deg);
        this.emitState();
        break;
      }
      case 'motion_gotoxy': {
        const x = Number(this._evalValue(this._getInputBlock(blk, 'X'))) || 0;
        const y = Number(this._evalValue(this._getInputBlock(blk, 'Y'))) || 0;
        this._moveSpriteTo(x, y);
        this.emitState();
        break;
      }
      case 'motion_pointindirection': {
        const dir = Number(this._evalValue(this._getInputBlock(blk, 'DIRECTION'))) || 90;
        this.state.direction = dir;
        this.emitState();
        break;
      }
      case 'motion_changexby': {
        const dx = Number(this._evalValue(this._getInputBlock(blk, 'DX'))) || 0;
        this._moveSpriteTo(this.state.x + dx, this.state.y);
        this.emitState();
        break;
      }
      case 'motion_changeyby': {
        const dy = Number(this._evalValue(this._getInputBlock(blk, 'DY'))) || 0;
        this._moveSpriteTo(this.state.x, this.state.y + dy);
        this.emitState();
        break;
      }
      case 'motion_setx': {
        const x = Number(this._evalValue(this._getInputBlock(blk, 'X'))) || 0;
        this._moveSpriteTo(x, this.state.y);
        this.emitState();
        break;
      }
      case 'motion_sety': {
        const y = Number(this._evalValue(this._getInputBlock(blk, 'Y'))) || 0;
        this._moveSpriteTo(this.state.x, y);
        this.emitState();
        break;
      }

      // ---- Looks ----
      case 'looks_say': {
        const msg = String(this._evalValue(this._getInputBlock(blk, 'MESSAGE')) ?? '');
        this.state.bubbleText = msg;
        this.state.bubbleType = 'say';
        this.state.sayHistory.push(msg);
        this.emitState();
        break;
      }
      case 'looks_sayforsecs': {
        const msg = String(this._evalValue(this._getInputBlock(blk, 'MESSAGE')) ?? '');
        const secs = Math.max(0, Math.min(5, Number(this._evalValue(this._getInputBlock(blk, 'SECS'))) || 1));
        this.state.bubbleText = msg;
        this.state.bubbleType = 'say';
        this.state.sayHistory.push(msg);
        this.emitState();
        if (!this.headless && !this.stepMode) {
          await this._yieldFrame(secs * 1000);
          if (!this.aborted) {
            this.state.bubbleText = '';
            this.emitState();
          }
        }
        break;
      }
      case 'looks_thinkforsecs': {
        const msg = String(this._evalValue(this._getInputBlock(blk, 'MESSAGE')) ?? '');
        const secs = Math.max(0, Math.min(5, Number(this._evalValue(this._getInputBlock(blk, 'SECS'))) || 1));
        this.state.bubbleText = msg;
        this.state.bubbleType = 'think';
        this.state.sayHistory.push(msg);
        this.emitState();
        if (!this.headless && !this.stepMode) {
          await this._yieldFrame(secs * 1000);
          if (!this.aborted) {
            this.state.bubbleText = '';
            this.emitState();
          }
        }
        break;
      }
      case 'looks_show':
        this.state.visible = true;
        this.emitState();
        break;
      case 'looks_hide':
        this.state.visible = false;
        this.emitState();
        break;
      case 'looks_setsizeto':
        this.state.size = Math.max(20, Math.min(250, Number(this._evalValue(this._getInputBlock(blk, 'SIZE'))) || 100));
        this.emitState();
        break;
      case 'looks_switchcostume':
        this.state.costume = f.COSTUME || 'cat';
        this.emitState();
        break;

      // ---- Sound ----
      case 'sound_play': {
        const s = f.SOUND || 'meow';
        this.state.soundHistory.push(s);
        if (!this.headless) playScratchSound(s);
        break;
      }
      case 'sound_playnote': {
        const note = Number(this._evalValue(this._getInputBlock(blk, 'NOTE'))) || 60;
        const beats = Number(this._evalValue(this._getInputBlock(blk, 'BEATS'))) || 0.4;
        this.state.soundHistory.push(`note:${note}`);
        if (!this.headless) {
          playMidiNote(note, beats);
          await this._yieldFrame(beats * 350);
        }
        break;
      }

      // ---- Events ----
      case 'event_broadcast': {
        const msg = String(f.MESSAGE || '').trim();
        const handlers = this.broadcastHandlers.get(msg) || [];
        for (const h of handlers) {
          if (h) await this._runChain(h);
        }
        break;
      }

      // ---- Control ----
      case 'control_wait': {
        const dur = Math.max(0, Math.min(5, Number(this._evalValue(this._getInputBlock(blk, 'DURATION'))) || 0.5));
        if (!this.headless && !this.stepMode) await this._yieldFrame(dur * 1000);
        break;
      }
      case 'control_repeat': {
        const times = Math.max(0, Math.min(2000, Math.floor(Number(this._evalValue(this._getInputBlock(blk, 'TIMES'))) || 0)));
        const sub = blk.inputs?.SUBSTACK?.block || null;
        for (let i = 0; i < times; i++) {
          if (this.aborted || this.state.stopped || this.stepsExecuted >= this.maxSteps) break;
          if (sub) {
            const sig = await this._runChain(sub);
            if (sig === 'STOP_ALL' || sig === 'STOP_SCRIPT') return sig;
          }
        }
        break;
      }
      case 'control_forever': {
        const sub = blk.inputs?.SUBSTACK?.block || null;
        const maxIter = this.headless ? 25 : 999999;
        for (let i = 0; i < maxIter; i++) {
          if (this.aborted || this.state.stopped || this.stepsExecuted >= this.maxSteps) break;
          if (sub) {
            const sig = await this._runChain(sub);
            if (sig === 'STOP_ALL' || sig === 'STOP_SCRIPT') return sig;
          }
          if (!this.headless && !this.stepMode) await this._yieldFrame(28);
        }
        break;
      }
      case 'control_if': {
        const cond = Boolean(this._evalValue(this._getInputBlock(blk, 'CONDITION')));
        const sub = blk.inputs?.SUBSTACK?.block || null;
        if (cond && sub) {
          const sig = await this._runChain(sub);
          if (sig === 'STOP_ALL' || sig === 'STOP_SCRIPT') return sig;
        }
        break;
      }
      case 'control_if_else': {
        const cond = Boolean(this._evalValue(this._getInputBlock(blk, 'CONDITION')));
        const sub1 = blk.inputs?.SUBSTACK?.block || null;
        const sub2 = blk.inputs?.SUBSTACK2?.block || null;
        const chosen = cond ? sub1 : sub2;
        if (chosen) {
          const sig = await this._runChain(chosen);
          if (sig === 'STOP_ALL' || sig === 'STOP_SCRIPT') return sig;
        }
        break;
      }
      case 'control_repeat_until': {
        const sub = blk.inputs?.SUBSTACK?.block || null;
        let guard = 0;
        while (!this.aborted && !this.state.stopped && this.stepsExecuted < this.maxSteps && guard < 1000) {
          const cond = Boolean(this._evalValue(this._getInputBlock(blk, 'CONDITION')));
          if (cond) break;
          if (sub) {
            const sig = await this._runChain(sub);
            if (sig === 'STOP_ALL' || sig === 'STOP_SCRIPT') return sig;
          }
          if (!this.headless && !this.stepMode) await this._yieldFrame(24);
          guard++;
        }
        break;
      }
      case 'control_stop': {
        const opt = f.STOP_OPTION || 'all';
        if (opt === 'all') {
          this.state.stopped = true;
          return 'STOP_ALL';
        }
        return 'STOP_SCRIPT';
      }

      // ---- Sensing ----
      case 'sensing_askandwait': {
        const question = String(this._evalValue(this._getInputBlock(blk, 'QUESTION')) ?? '');
        this.state.askHistory.push(question);
        this.state.bubbleText = question;
        this.state.bubbleType = 'say';

        if (this.headless) {
          this.answer = this.virtualInputs.length > 0 ? String(this.virtualInputs.shift()) : '';
        } else if (this.onAsk) {
          this.state.activePrompt = question;
          this.emitState();
          const ans = await this.onAsk(question);
          this.answer = String(ans ?? '');
          this.state.activePrompt = null;
          this.state.bubbleText = '';
          this.emitState();
        }
        break;
      }
      case 'sensing_resettimer':
        this.startTime = Date.now();
        break;

      // ---- Variables & Lists ----
      case 'data_setvariableto': {
        const name = String(f.VARIABLE || 'Điểm');
        const val = this._evalValue(this._getInputBlock(blk, 'VALUE'));
        this.state.variables[name] = val;
        this.emitState();
        break;
      }
      case 'data_changevariableby': {
        const name = String(f.VARIABLE || 'Điểm');
        const delta = Number(this._evalValue(this._getInputBlock(blk, 'VALUE'))) || 0;
        const currVal = Number(this.state.variables[name] ?? 0) || 0;
        this.state.variables[name] = Math.round((currVal + delta) * 1000) / 1000;
        this.emitState();
        break;
      }
      case 'data_deletealloflist': {
        const listName = String(f.LIST || 'DS');
        this.state.lists[listName] = [];
        this.emitState();
        break;
      }
      case 'data_addtolist': {
        const listName = String(f.LIST || 'DS');
        const item = this._evalValue(this._getInputBlock(blk, 'ITEM'));
        if (!this.state.lists[listName]) this.state.lists[listName] = [];
        this.state.lists[listName].push(item);
        this.emitState();
        break;
      }

      // ---- My Blocks ----
      case 'procedures_call': {
        const name = String(f.NAME || '').trim();
        const def = this.procedures.get(name);
        if (def && def.body && this.paramStack.length < 40) {
          const argVal = this._evalValue(this._getInputBlock(blk, 'ARG'));
          const frame = {};
          if (def.param) frame[def.param] = argVal;
          this.paramStack.push(frame);
          try {
            const sig = await this._runChain(def.body);
            if (sig === 'STOP_ALL') return 'STOP_ALL';
          } finally {
            this.paramStack.pop();
          }
        }
        break;
      }

      // ---- Pen ----
      case 'pen_clear':
        this.state.penSegments = [];
        this.emitState();
        break;
      case 'pen_down':
        this.state.penDown = true;
        break;
      case 'pen_up':
        this.state.penDown = false;
        break;
      case 'pen_setcolor':
        this.state.penColor = f.COLOR || '#4C97FF';
        this.state.penHue = hexToHue(this.state.penColor);
        break;
      case 'pen_changecolorby': {
        const delta = Number(this._evalValue(this._getInputBlock(blk, 'COLOR'))) || 15;
        this.state.penHue = (this.state.penHue + delta * 2.2) % 360;
        this.state.penColor = hslToHex(this.state.penHue);
        break;
      }
      case 'pen_setsize':
        this.state.penSize = Math.max(1, Math.min(20, Number(this._evalValue(this._getInputBlock(blk, 'SIZE'))) || 2));
        break;

      default:
        break;
    }

    return 'OK';
  }
}
