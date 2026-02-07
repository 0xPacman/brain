import { useCallback, useEffect, useRef, useState } from 'react';
import { Eraser, Trash2, Undo2, Redo2, Save, Palette, Minus, Circle, FlipHorizontal2 } from 'lucide-react';
import { brushPalette } from '../data/constants';

const brushSizes = [
  { label: 'Fine', size: 3 },
  { label: 'Medium', size: 8 },
  { label: 'Thick', size: 16 },
];

const MAX_HISTORY = 30;
const CANVAS_W = 800;
const CANVAS_H = 450;
const MAX_DRAWINGS = 6;

export default function ZenCanvas({ className = '', store, updateStore }) {
  const canvasRef = useRef(null);
  const ctxRef = useRef(null);
  const isDrawing = useRef(false);
  const lastPos = useRef(null);
  const history = useRef([]);
  const historyIndex = useRef(-1);

  const [activeColor, setActiveColor] = useState(brushPalette[0].color);
  const [brushSize, setBrushSize] = useState(brushSizes[1].size);
  const [eraserOn, setEraserOn] = useState(false);
  const [symmetry, setSymmetry] = useState(false);
  const [showGallery, setShowGallery] = useState(false);

  const drawings = store.drawings || [];

  // ── helpers ──────────────────────────────────────────────────────────────
  const pushSnapshot = useCallback(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    const snap = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
    // discard any redo frames beyond current index
    history.current = history.current.slice(0, historyIndex.current + 1);
    history.current.push(snap);
    if (history.current.length > MAX_HISTORY) {
      history.current.shift();
    }
    historyIndex.current = history.current.length - 1;
  }, []);

  const restoreSnapshot = useCallback((index) => {
    const ctx = ctxRef.current;
    if (!ctx || !history.current[index]) return;
    ctx.putImageData(history.current[index], 0, 0);
  }, []);

  // ── canvas init ──────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#FFFEFB';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctxRef.current = ctx;
    // initial snapshot
    history.current = [];
    historyIndex.current = -1;
    pushSnapshot();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── drawing helpers ──────────────────────────────────────────────────────
  const getPos = useCallback((e) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_W / rect.width;
    const scaleY = CANVAS_H / rect.height;

    if (e.touches && e.touches.length > 0) {
      return {
        x: (e.touches[0].clientX - rect.left) * scaleX,
        y: (e.touches[0].clientY - rect.top) * scaleY,
      };
    }
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }, []);

  const drawLine = useCallback(
    (from, to) => {
      const ctx = ctxRef.current;
      if (!ctx) return;

      ctx.globalCompositeOperation = eraserOn ? 'destination-out' : 'source-over';
      ctx.strokeStyle = eraserOn ? 'rgba(0,0,0,1)' : activeColor;
      ctx.lineWidth = brushSize;

      // primary stroke
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();

      // symmetry stroke
      if (symmetry) {
        const mirrorFromX = CANVAS_W - from.x;
        const mirrorToX = CANVAS_W - to.x;
        ctx.beginPath();
        ctx.moveTo(mirrorFromX, from.y);
        ctx.lineTo(mirrorToX, to.y);
        ctx.stroke();
      }
    },
    [activeColor, brushSize, eraserOn, symmetry],
  );

  // ── event handlers ───────────────────────────────────────────────────────
  const startDrawing = useCallback(
    (e) => {
      e.preventDefault?.();
      isDrawing.current = true;
      const pos = getPos(e);
      lastPos.current = pos;

      // dot for single click/tap
      const ctx = ctxRef.current;
      if (!ctx) return;
      ctx.globalCompositeOperation = eraserOn ? 'destination-out' : 'source-over';
      ctx.strokeStyle = eraserOn ? 'rgba(0,0,0,1)' : activeColor;
      ctx.lineWidth = brushSize;
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      ctx.lineTo(pos.x + 0.1, pos.y + 0.1);
      ctx.stroke();

      if (symmetry) {
        ctx.beginPath();
        ctx.moveTo(CANVAS_W - pos.x, pos.y);
        ctx.lineTo(CANVAS_W - pos.x + 0.1, pos.y + 0.1);
        ctx.stroke();
      }
    },
    [getPos, activeColor, brushSize, eraserOn, symmetry],
  );

  const draw = useCallback(
    (e) => {
      e.preventDefault?.();
      if (!isDrawing.current) return;
      const pos = getPos(e);
      if (lastPos.current) drawLine(lastPos.current, pos);
      lastPos.current = pos;
    },
    [getPos, drawLine],
  );

  const stopDrawing = useCallback(
    (e) => {
      e.preventDefault?.();
      if (!isDrawing.current) return;
      isDrawing.current = false;
      lastPos.current = null;
      pushSnapshot();
    },
    [pushSnapshot],
  );

  // ── undo / redo ──────────────────────────────────────────────────────────
  const undo = useCallback(() => {
    if (historyIndex.current <= 0) return;
    historyIndex.current -= 1;
    restoreSnapshot(historyIndex.current);
  }, [restoreSnapshot]);

  const redo = useCallback(() => {
    if (historyIndex.current >= history.current.length - 1) return;
    historyIndex.current += 1;
    restoreSnapshot(historyIndex.current);
  }, [restoreSnapshot]);

  // ── clear ────────────────────────────────────────────────────────────────
  const clearCanvas = useCallback(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#FFFEFB';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    pushSnapshot();
  }, [pushSnapshot]);

  // ── save ─────────────────────────────────────────────────────────────────
  const saveDrawing = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    updateStore((prev) => {
      const next = [...(prev.drawings || [])];
      next.unshift({ id: Date.now().toString(), dataUrl, date: new Date().toISOString() });
      if (next.length > MAX_DRAWINGS) next.pop();
      return { ...prev, drawings: next };
    });
  }, [updateStore]);

  // ── delete ───────────────────────────────────────────────────────────────
  const deleteDrawing = useCallback(
    (id) => {
      updateStore((prev) => ({
        ...prev,
        drawings: (prev.drawings || []).filter((d) => d.id !== id),
      }));
    },
    [updateStore],
  );

  // ── toggle eraser ────────────────────────────────────────────────────────
  const toggleEraser = useCallback(() => setEraserOn((v) => !v), []);
  const toggleSymmetry = useCallback(() => setSymmetry((v) => !v), []);

  // ── render ───────────────────────────────────────────────────────────────
  return (
    <div className={`glass-card p-5 space-y-4 ${className}`}>
      {/* header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Palette size={20} style={{ color: 'var(--primary)' }} />
          <h2 className="text-lg font-semibold" style={{ color: 'var(--text)' }}>
            Zen Canvas
          </h2>
        </div>
        <button
          onClick={() => setShowGallery((v) => !v)}
          className="text-sm font-medium px-3 py-1 rounded-full transition-colors"
          style={{
            color: showGallery ? 'var(--bg)' : 'var(--text-secondary)',
            background: showGallery ? 'var(--primary)' : 'var(--surface-alt)',
          }}
        >
          {showGallery ? 'Canvas' : 'Gallery'}
        </button>
      </div>

      {showGallery ? (
        /* ── Gallery ───────────────────────────────────────────────── */
        <div>
          {drawings.length === 0 ? (
            <p
              className="text-center py-12 text-sm"
              style={{ color: 'var(--text-secondary)' }}
            >
              No saved drawings yet. Create something on the canvas and save it!
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              {drawings.map((d) => (
                <div key={d.id} className="group relative rounded-2xl overflow-hidden border" style={{ borderColor: 'var(--border-light)' }}>
                  <img
                    src={d.dataUrl}
                    alt="Saved drawing"
                    className="w-full aspect-[16/9] object-cover"
                    draggable={false}
                  />
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button
                      onClick={() => deleteDrawing(d.id)}
                      className="p-2 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
                    >
                      <Trash2 size={18} className="text-white" />
                    </button>
                  </div>
                  <span
                    className="absolute bottom-1 right-2 text-[10px]"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {new Date(d.date).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* ── Canvas + Toolbar ──────────────────────────────────────── */
        <>
          {/* toolbar row 1 — colors + eraser */}
          <div
            className="flex flex-wrap items-center gap-2 p-2 rounded-2xl"
            style={{ background: 'var(--surface-alt)' }}
          >
            {brushPalette.map((bp) => (
              <button
                key={bp.color}
                title={bp.label}
                onClick={() => {
                  setActiveColor(bp.color);
                  setEraserOn(false);
                }}
                className="w-7 h-7 rounded-full border-2 transition-transform hover:scale-110"
                style={{
                  background: bp.color,
                  borderColor:
                    !eraserOn && activeColor === bp.color
                      ? 'var(--primary)'
                      : 'transparent',
                  boxShadow:
                    !eraserOn && activeColor === bp.color
                      ? '0 0 0 2px var(--primary)'
                      : 'none',
                }}
              />
            ))}

            <div
              className="w-px h-6 mx-1"
              style={{ background: 'var(--border-light)' }}
            />

            <button
              title="Eraser"
              onClick={toggleEraser}
              className="w-8 h-8 rounded-full flex items-center justify-center transition-colors"
              style={{
                background: eraserOn ? 'var(--primary)' : 'transparent',
                color: eraserOn ? 'var(--bg)' : 'var(--text-secondary)',
                boxShadow: eraserOn ? '0 0 0 2px var(--primary)' : 'none',
              }}
            >
              <Eraser size={16} />
            </button>
          </div>

          {/* toolbar row 2 — brush size, symmetry, undo/redo, clear, save */}
          <div
            className="flex flex-wrap items-center gap-2 p-2 rounded-2xl"
            style={{ background: 'var(--surface-alt)' }}
          >
            {/* brush sizes */}
            {brushSizes.map((bs) => (
              <button
                key={bs.label}
                title={bs.label}
                onClick={() => setBrushSize(bs.size)}
                className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-colors"
                style={{
                  background:
                    brushSize === bs.size ? 'var(--primary)' : 'transparent',
                  color:
                    brushSize === bs.size ? 'var(--bg)' : 'var(--text-secondary)',
                }}
              >
                {bs.size <= 3 ? (
                  <Minus size={12} />
                ) : (
                  <Circle
                    size={bs.size <= 8 ? 10 : 14}
                    fill={
                      brushSize === bs.size
                        ? 'var(--bg)'
                        : 'var(--text-secondary)'
                    }
                  />
                )}
                {bs.label}
              </button>
            ))}

            <div
              className="w-px h-6 mx-1"
              style={{ background: 'var(--border-light)' }}
            />

            {/* symmetry toggle */}
            <button
              title="Symmetry mode"
              onClick={toggleSymmetry}
              className="w-8 h-8 rounded-full flex items-center justify-center transition-colors"
              style={{
                background: symmetry ? 'var(--primary)' : 'transparent',
                color: symmetry ? 'var(--bg)' : 'var(--text-secondary)',
                boxShadow: symmetry ? '0 0 0 2px var(--primary)' : 'none',
              }}
            >
              <FlipHorizontal2 size={16} />
            </button>

            <div
              className="w-px h-6 mx-1"
              style={{ background: 'var(--border-light)' }}
            />

            {/* undo / redo */}
            <button
              title="Undo"
              onClick={undo}
              className="w-8 h-8 rounded-full flex items-center justify-center transition-colors hover:opacity-80"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Undo2 size={16} />
            </button>
            <button
              title="Redo"
              onClick={redo}
              className="w-8 h-8 rounded-full flex items-center justify-center transition-colors hover:opacity-80"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Redo2 size={16} />
            </button>

            <div
              className="w-px h-6 mx-1"
              style={{ background: 'var(--border-light)' }}
            />

            {/* clear */}
            <button
              title="Clear canvas"
              onClick={clearCanvas}
              className="w-8 h-8 rounded-full flex items-center justify-center transition-colors hover:opacity-80"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Trash2 size={16} />
            </button>

            {/* save */}
            <button
              title="Save drawing"
              onClick={saveDrawing}
              className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-colors ml-auto"
              style={{
                background: 'var(--primary)',
                color: 'var(--bg)',
              }}
            >
              <Save size={14} />
              Save
            </button>
          </div>

          {/* canvas */}
          <canvas
            ref={canvasRef}
            className="w-full aspect-[16/9] rounded-3xl border cursor-crosshair touch-none"
            style={{ borderColor: 'var(--border)', background: '#FFFEFB' }}
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
          />

          {/* status bar */}
          <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            <span>
              {eraserOn ? 'Eraser' : brushPalette.find((b) => b.color === activeColor)?.label || 'Brush'}
              {' · '}
              {brushSizes.find((b) => b.size === brushSize)?.label || 'Medium'}
              {symmetry ? ' · Symmetry' : ''}
            </span>
            <span>{drawings.length}/{MAX_DRAWINGS} saved</span>
          </div>
        </>
      )}
    </div>
  );
}
