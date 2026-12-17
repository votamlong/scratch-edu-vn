import React, { useEffect, useRef, useState } from 'react';
import { Send, Grid } from 'lucide-react';

const STAGE_W = 480;
const STAGE_H = 360;

function toCanvasX(x) {
  return STAGE_W / 2 + x;
}
function toCanvasY(y) {
  return STAGE_H / 2 - y;
}

function drawSprite(ctx, costume, size = 100) {
  const scale = size / 100;
  ctx.save();
  ctx.scale(scale, scale);

  if (costume === 'basket') {
    // Cute woven catching basket
    ctx.fillStyle = '#D97706';
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-28, -12);
    ctx.lineTo(28, -12);
    ctx.lineTo(21, 16);
    ctx.lineTo(-21, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Rim
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(-31, -16, 62, 7);
    ctx.strokeRect(-31, -16, 62, 7);
    // Weave lines
    ctx.beginPath();
    ctx.moveTo(-14, -10); ctx.lineTo(-10, 15);
    ctx.moveTo(0, -10); ctx.lineTo(0, 15);
    ctx.moveTo(14, -10); ctx.lineTo(10, 15);
    ctx.stroke();
  } else if (costume === 'rocket') {
    // Space rocket pointing right by default (direction 90)
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.quadraticCurveTo(10, -14, -16, -12);
    ctx.lineTo(-22, 0);
    ctx.lineTo(-16, 12);
    ctx.quadraticCurveTo(10, 14, 26, 0);
    ctx.fill();
    ctx.stroke();
    // Red nose & fins
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(13, -8);
    ctx.lineTo(13, 8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-14, -11); ctx.lineTo(-24, -19); ctx.lineTo(-20, -6); ctx.closePath();
    ctx.moveTo(-14, 11); ctx.lineTo(-24, 19); ctx.lineTo(-20, 6); ctx.closePath();
    ctx.fill();
    // Window
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Thruster flame
    ctx.fillStyle = '#FFAB19';
    ctx.beginPath();
    ctx.moveTo(-21, -5); ctx.lineTo(-32, 0); ctx.lineTo(-21, 5); ctx.closePath();
    ctx.fill();
  } else if (costume === 'star') {
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#CA8A04';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a1 = (i * 72 - 90) * (Math.PI / 180);
      const a2 = (i * 72 + 36 - 90) * (Math.PI / 180);
      const x1 = Math.cos(a1) * 18;
      const y1 = Math.sin(a1) * 18;
      const x2 = Math.cos(a2) * 8;
      const y2 = Math.sin(a2) * 8;
      if (i === 0) ctx.moveTo(x1, y1);
      else ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (costume === 'apple') {
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(0, 3, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.ellipse(5, -14, 7, 4, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (costume === 'beetle') {
    ctx.fillStyle = '#10B981';
    ctx.strokeStyle = '#065F46';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(16, 0, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Classic Scratch-style friendly orange Cat!
    // Tail
    ctx.strokeStyle = '#F97316';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, 10);
    ctx.quadraticCurveTo(-26, 2, -22, -10);
    ctx.stroke();

    // Body
    ctx.fillStyle = '#FF9F1C';
    ctx.strokeStyle = '#C2410C';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-2, 10, 13, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Head
    ctx.fillStyle = '#FF9F1C';
    ctx.beginPath();
    ctx.ellipse(3, -6, 15, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ears
    ctx.beginPath();
    ctx.moveTo(-8, -14); ctx.lineTo(-10, -25); ctx.lineTo(0, -18);
    ctx.moveTo(6, -18); ctx.lineTo(14, -25); ctx.lineTo(15, -13);
    ctx.fill();
    ctx.stroke();

    // Muzzle white
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(6, -2, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(1, -9, 3.5, 4.5, 0, 0, Math.PI * 2);
    ctx.ellipse(10, -9, 3.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(2, -9, 1.8, 0, Math.PI * 2);
    ctx.arc(11, -9, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Nose & smile
    ctx.fillStyle = '#EA580C';
    ctx.beginPath();
    ctx.arc(7, -4, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export default function StageCanvas({
  stageState,
  showGridDefault = true,
  onAnswerSubmit
}) {
  const canvasRef = useRef(null);
  const [showGrid, setShowGrid] = useState(showGridDefault);
  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    setShowGrid(showGridDefault);
  }, [showGridDefault]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // Background
    if (stageState.gameMode === 'dodge') {
      const grad = ctx.createLinearGradient(0, 0, 0, STAGE_H);
      grad.addColorStop(0, '#0F172A');
      grad.addColorStop(1, '#1E293B');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      // Starfield
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      for (let i = 0; i < 24; i++) {
        const sx = ((i * 97) % 460) + 10;
        const sy = ((i * 53) % 340) + 10;
        ctx.fillRect(sx, sy, 2, 2);
      }
    } else if (stageState.gameMode === 'catch') {
      const grad = ctx.createLinearGradient(0, 0, 0, STAGE_H);
      grad.addColorStop(0, '#E0F2FE');
      grad.addColorStop(0.8, '#F0F9FF');
      grad.addColorStop(0.8, '#BBF7D0');
      grad.addColorStop(1, '#86EFAC');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    }

    // Optional Scratch coordinate grid
    if (showGrid) {
      ctx.save();
      ctx.strokeStyle = stageState.gameMode === 'dodge' ? 'rgba(148,163,184,0.18)' : 'rgba(148,163,184,0.22)';
      ctx.lineWidth = 1;
      for (let x = -200; x <= 200; x += 40) {
        const cx = toCanvasX(x);
        ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, STAGE_H); ctx.stroke();
      }
      for (let y = -160; y <= 160; y += 40) {
        const cy = toCanvasY(y);
        ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(STAGE_W, cy); ctx.stroke();
      }
      // Axes
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(STAGE_W / 2, 0); ctx.lineTo(STAGE_W / 2, STAGE_H);
      ctx.moveTo(0, STAGE_H / 2); ctx.lineTo(STAGE_W, STAGE_H / 2);
      ctx.stroke();

      ctx.fillStyle = '#64748B';
      ctx.font = '600 10px "Be Vietnam Pro", sans-serif';
      ctx.fillText('O(0,0)', STAGE_W / 2 + 4, STAGE_H / 2 + 12);
      ctx.fillText('x: 240', STAGE_W - 38, STAGE_H / 2 - 5);
      ctx.fillText('x: -240', 4, STAGE_H / 2 - 5);
      ctx.fillText('y: 180', STAGE_W / 2 + 5, 12);
      ctx.fillText('y: -180', STAGE_W / 2 + 5, STAGE_H - 6);
      ctx.restore();
    }

    // Pen drawings
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const seg of stageState.penSegments || []) {
      ctx.strokeStyle = seg.color || '#4C97FF';
      ctx.lineWidth = seg.size || 3;
      ctx.beginPath();
      ctx.moveTo(toCanvasX(seg.x1), toCanvasY(seg.y1));
      ctx.lineTo(toCanvasX(seg.x2), toCanvasY(seg.y2));
      ctx.stroke();
    }
    ctx.restore();

    // Falling item (Game hứng đồ vật)
    if (stageState.gameMode === 'catch' && stageState.fallingItem) {
      ctx.save();
      ctx.translate(toCanvasX(stageState.fallingItem.x), toCanvasY(stageState.fallingItem.y));
      drawSprite(ctx, 'apple', 95);
      ctx.restore();
    }

    // Moving obstacle (Game né chướng ngại vật)
    if (stageState.gameMode === 'dodge' && stageState.obstacle) {
      ctx.save();
      ctx.translate(toCanvasX(stageState.obstacle.x), toCanvasY(stageState.obstacle.y));
      ctx.fillStyle = '#F97316';
      ctx.strokeStyle = '#FDBA74';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#9A3412';
      ctx.beginPath();
      ctx.arc(-5, -4, 4, 0, Math.PI * 2);
      ctx.arc(6, 5, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Main Sprite
    if (stageState.visible !== false) {
      ctx.save();
      const sx = toCanvasX(stageState.x);
      const sy = toCanvasY(stageState.y);
      ctx.translate(sx, sy);
      // Rotate only for drawing/turning costumes; keep basket upright
      if (stageState.costume !== 'basket') {
        ctx.rotate(((stageState.direction - 90) * Math.PI) / 180);
      }
      drawSprite(ctx, stageState.costume || 'cat', stageState.size || 100);
      ctx.restore();
    }

    // Speech / Thought bubble
    if (stageState.bubbleText) {
      ctx.save();
      const text = String(stageState.bubbleText).slice(0, 64);
      ctx.font = '600 12px "Be Vietnam Pro", sans-serif';
      const tw = ctx.measureText(text).width;
      const bw = Math.min(240, Math.max(70, tw + 22));
      const bh = 30;
      let bx = toCanvasX(stageState.x) + 18;
      let by = toCanvasY(stageState.y) - 52;
      if (bx + bw > STAGE_W - 8) bx = STAGE_W - bw - 8;
      if (bx < 8) bx = 8;
      if (by < 8) by = 8;

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1E293B';
      ctx.fillText(text, bx + 11, by + 19, bw - 18);
      ctx.restore();
    }
  }, [stageState, showGrid]);

  const handleSubmitAsk = (e) => {
    e.preventDefault();
    if (onAnswerSubmit) {
      onAnswerSubmit(inputValue);
      setInputValue('');
    }
  };

  const varEntries = Object.entries(stageState.variables || {});
  const listEntries = Object.entries(stageState.lists || {});

  return (
    <div className="relative bg-white rounded-2xl border-2 border-slate-200 shadow-sm overflow-hidden">
      {/* Stage Top Bar */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-slate-100 border-b border-slate-200 text-xs text-slate-600">
        <div className="flex items-center gap-3 font-medium">
          <span>
            x: <strong className="text-slate-900">{Math.round(stageState.x)}</strong>
          </span>
          <span>
            y: <strong className="text-slate-900">{Math.round(stageState.y)}</strong>
          </span>
          <span>
            Hướng: <strong className="text-slate-900">{Math.round(stageState.direction)}°</strong>
          </span>
        </div>
        <button
          type="button"
          onClick={() => setShowGrid((v) => !v)}
          className={`flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold transition ${
            showGrid ? 'bg-blue-100 text-blue-700' : 'hover:bg-slate-200 text-slate-500'
          }`}
          title="Bật/Tắt lưới tọa độ Scratch"
        >
          <Grid className="w-3.5 h-3.5" />
          Lưới tọa độ
        </button>
      </div>

      {/* 4:3 Canvas Wrapper */}
      <div className="relative w-full aspect-[4/3] bg-white select-none">
        <canvas
          ref={canvasRef}
          width={STAGE_W}
          height={STAGE_H}
          className="w-full h-full block"
        />

        {/* Scratch Variable Monitors Overlay */}
        {varEntries.length > 0 && (
          <div className="absolute top-2 left-2 flex flex-col gap-1.5 pointer-events-none">
            {varEntries.map(([name, val]) => (
              <div
                key={name}
                className="flex items-center gap-2 bg-slate-100/95 border border-slate-300 rounded-lg px-2 py-0.5 text-xs shadow-sm"
              >
                <span className="font-bold text-slate-700">{name}</span>
                <span className="bg-[#FF8C1A] text-white font-bold px-2 py-0.5 rounded-md min-w-[28px] text-center">
                  {String(val)}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Scratch List Monitors Overlay */}
        {listEntries.length > 0 && (
          <div className="absolute top-2 right-2 flex flex-col gap-1.5 max-w-[140px] pointer-events-none">
            {listEntries.map(([name, arr]) => (
              <div
                key={name}
                className="bg-white/95 border border-orange-300 rounded-lg p-1.5 text-[11px] shadow-sm"
              >
                <div className="font-bold text-orange-700 border-b border-orange-100 pb-0.5 mb-1">
                  {name} ({arr.length})
                </div>
                <div className="max-h-24 overflow-y-auto space-y-0.5">
                  {arr.slice(0, 6).map((item, idx) => (
                    <div key={idx} className="flex items-center gap-1">
                      <span className="text-slate-400">{idx + 1}.</span>
                      <span className="bg-orange-500 text-white px-1.5 rounded font-semibold truncate">
                        {String(item)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Game Controls Hint */}
        {stageState.gameMode !== 'none' && stageState.running && (
          <div className="absolute bottom-2 right-2 bg-slate-900/75 text-white text-[11px] px-2.5 py-1 rounded-full font-medium">
            {stageState.gameMode === 'catch'
              ? '⌨️ Dùng phím mũi tên ⬅️ ➡️ để hứng táo!'
              : '⌨️ Dùng phím mũi tên ⬆️ ⬇️ để né thiên thạch!'}
          </div>
        )}

        {/* Interactive Ask & Answer Bar (exact Scratch 3.0 UX) */}
        {stageState.activePrompt !== null && (
          <form
            onSubmit={handleSubmitAsk}
            className="absolute bottom-2 left-2 right-2 bg-white/95 backdrop-blur border-2 border-[#5CB1D6] rounded-xl p-2 shadow-lg flex items-center gap-2"
          >
            <input
              type="text"
              autoFocus
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Nhập câu trả lời rồi bấm Enter..."
              className="flex-1 text-sm px-2.5 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#5CB1D6]"
            />
            <button
              type="submit"
              className="bg-[#5CB1D6] hover:bg-sky-600 text-white px-3 py-1.5 rounded-lg font-semibold text-sm flex items-center gap-1 transition"
            >
              <Send className="w-4 h-4" />
              Gửi
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
