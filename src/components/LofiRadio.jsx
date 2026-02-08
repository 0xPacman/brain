import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, Volume2, VolumeX, Timer, SkipBack, SkipForward, Radio } from 'lucide-react';
import { lofiStations, radioGenres } from '../data/constants';

const BAR_COUNT = 48;
const SMOOTHING = 0.72;
const TIMER_OPTIONS = [
  { label: 'Off', minutes: 0 },
  { label: '15m', minutes: 15 },
  { label: '30m', minutes: 30 },
  { label: '60m', minutes: 60 },
];

export default function LofiRadio({
  className = '',
  radioStationId,
  setRadioStationId,
  isRadioPlaying,
  setIsRadioPlaying,
  audioRef,
}) {
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const sourceRef = useRef(null);
  const rafRef = useRef(null);
  const prevBarsRef = useRef(new Float32Array(BAR_COUNT));
  const canvasRef = useRef(null);

  const [volume, setVolume] = useState(0.5);
  const [bars, setBars] = useState(() => new Array(BAR_COUNT).fill(0));
  const [sleepTimer, setSleepTimer] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [activeGenre, setActiveGenre] = useState('chill');
  const [showStations, setShowStations] = useState(false);
  const timerRef = useRef(null);

  const filteredStations = useMemo(
    () => lofiStations.filter((s) => s.genre === activeGenre),
    [activeGenre],
  );

  const station = useMemo(
    () => lofiStations.find((s) => s.id === radioStationId) || filteredStations[0] || lofiStations[0],
    [radioStationId, filteredStations],
  );

  const stationIndex = useMemo(
    () => filteredStations.findIndex((s) => s.id === station.id),
    [filteredStations, station.id],
  );

  // ── Web Audio API setup ──────────────────────────────────────────────────
  const ensureAudioContext = useCallback(() => {
    if (audioCtxRef.current) return;
    const audio = audioRef.current;
    if (!audio) return;

    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 64;
    analyser.smoothingTimeConstant = 0.8;

    const source = ctx.createMediaElementSource(audio);
    source.connect(analyser);
    analyser.connect(ctx.destination);

    audioCtxRef.current = ctx;
    analyserRef.current = analyser;
    sourceRef.current = source;
  }, []);

  // ── Visualizer loop (canvas-based circular + bars) ────────────────────────
  const tick = useCallback(() => {
    const analyser = analyserRef.current;
    const canvas = canvasRef.current;
    if (!canvas) {
      rafRef.current = requestAnimationFrame(tick);
      return;
    }

    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const data = analyser ? new Uint8Array(analyser.frequencyBinCount) : new Uint8Array(BAR_COUNT);
    if (analyser) analyser.getByteFrequencyData(data);

    const step = Math.max(1, Math.floor(data.length / BAR_COUNT));
    const next = new Float32Array(BAR_COUNT);

    for (let i = 0; i < BAR_COUNT; i++) {
      const raw = data[Math.min(i * step, data.length - 1)] / 255;
      next[i] = prevBarsRef.current[i] * SMOOTHING + raw * (1 - SMOOTHING);
    }
    prevBarsRef.current = next;

    const cx = W / 2;
    const cy = H / 2;
    const baseRadius = Math.min(W, H) * 0.22;
    const maxBarH = Math.min(W, H) * 0.22;

    // Get CSS custom properties for theming
    const computedStyle = getComputedStyle(canvas);
    const primaryColor = computedStyle.getPropertyValue('--primary').trim() || '#84A98C';
    const accentColor = computedStyle.getPropertyValue('--accent').trim() || '#E29578';

    // ── Draw radial glow ───────────────────────────────────────────────
    if (isRadioPlaying) {
      const avgLevel = next.reduce((a, b) => a + b, 0) / BAR_COUNT;
      const glowRadius = baseRadius + avgLevel * maxBarH * 0.6;
      const gradient = ctx.createRadialGradient(cx, cy, baseRadius * 0.3, cx, cy, glowRadius);
      gradient.addColorStop(0, hexToRGBA(primaryColor, 0.15));
      gradient.addColorStop(0.5, hexToRGBA(accentColor, 0.08));
      gradient.addColorStop(1, hexToRGBA(primaryColor, 0));
      ctx.beginPath();
      ctx.arc(cx, cy, glowRadius, 0, Math.PI * 2);
      ctx.fillStyle = gradient;
      ctx.fill();
    }

    // ── Draw circular bars ─────────────────────────────────────────────
    for (let i = 0; i < BAR_COUNT; i++) {
      const angle = (i / BAR_COUNT) * Math.PI * 2 - Math.PI / 2;
      const h = isRadioPlaying ? 3 + next[i] * maxBarH : 3;
      const barWidth = 2.5;

      const x1 = cx + Math.cos(angle) * baseRadius;
      const y1 = cy + Math.sin(angle) * baseRadius;
      const x2 = cx + Math.cos(angle) * (baseRadius + h);
      const y2 = cy + Math.sin(angle) * (baseRadius + h);

      const t = i / BAR_COUNT;
      const barColor = lerpColor(primaryColor, accentColor, t);
      const alpha = isRadioPlaying ? 0.45 + next[i] * 0.55 : 0.2;

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = hexToRGBA(barColor, alpha);
      ctx.lineWidth = barWidth;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // ── Draw inner circle ──────────────────────────────────────────────
    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius - 2, 0, Math.PI * 2);
    ctx.strokeStyle = hexToRGBA(primaryColor, isRadioPlaying ? 0.3 : 0.12);
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // ── Draw mirrored bottom wave ──────────────────────────────────────
    if (isRadioPlaying) {
      const waveY = H - 18;
      ctx.beginPath();
      ctx.moveTo(0, waveY);
      for (let i = 0; i < BAR_COUNT; i++) {
        const x = (i / (BAR_COUNT - 1)) * W;
        const y = waveY - next[i] * 12;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = hexToRGBA(accentColor, 0.25);
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // ── Draw floating particles ────────────────────────────────────────
    if (isRadioPlaying) {
      const time = Date.now() * 0.001;
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2 + time * 0.3;
        const dist = baseRadius + 10 + Math.sin(time * 0.5 + i) * maxBarH * 0.4;
        const px = cx + Math.cos(angle) * dist;
        const py = cy + Math.sin(angle) * dist;
        const size = 1.5 + Math.sin(time + i * 2) * 1;
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fillStyle = hexToRGBA(i % 2 === 0 ? primaryColor : accentColor, 0.35);
        ctx.fill();
      }
    }

    setBars(Array.from(next));
    rafRef.current = requestAnimationFrame(tick);
  }, [isRadioPlaying]);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [tick]);

  // ── Play / Pause ─────────────────────────────────────────────────────────
  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;

    ensureAudioContext();

    if (audioCtxRef.current?.state === 'suspended') {
      await audioCtxRef.current.resume();
    }

    if (isRadioPlaying) {
      audio.pause();
      setIsRadioPlaying(false);
    } else {
      try {
        await audio.play();
        setIsRadioPlaying(true);
      } catch {
        /* blocked by browser — user must interact again */
      }
    }
  }, [isRadioPlaying, setIsRadioPlaying, ensureAudioContext]);

  // ── Skip station ────────────────────────────────────────────────────────
  const skipStation = useCallback(
    (direction) => {
      const stations = filteredStations.length > 0 ? filteredStations : lofiStations;
      const currentIdx = stations.findIndex((s) => s.id === radioStationId);
      const nextIdx = (currentIdx + direction + stations.length) % stations.length;
      setRadioStationId(stations[nextIdx].id);
    },
    [filteredStations, radioStationId, setRadioStationId],
  );

  // ── Genre change auto-select first station ──────────────────────────────
  const handleGenreChange = useCallback(
    (genreId) => {
      setActiveGenre(genreId);
      const genreStations = lofiStations.filter((s) => s.genre === genreId);
      if (genreStations.length > 0 && !genreStations.find((s) => s.id === radioStationId)) {
        setRadioStationId(genreStations[0].id);
      }
      setShowStations(true);
    },
    [radioStationId, setRadioStationId],
  );

  // Sync audio element when station changes (skip if already playing same URL)
  const prevUrlRef = useRef(null);
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    // Don't reload if the audio is already using this URL
    if (prevUrlRef.current === station.url) return;
    prevUrlRef.current = station.url;
    audio.src = station.url;
    audio.load();
    if (isRadioPlaying) {
      audio.play().catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [station.url]);

  // Sync volume
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  // ── Sleep Timer ──────────────────────────────────────────────────────────
  const startSleepTimer = useCallback(
    (minutes) => {
      if (timerRef.current) clearInterval(timerRef.current);
      setSleepTimer(minutes);

      if (minutes === 0) {
        setRemaining(0);
        return;
      }

      let secs = minutes * 60;
      setRemaining(secs);

      timerRef.current = setInterval(() => {
        secs -= 1;
        setRemaining(secs);

        if (secs <= 0) {
          clearInterval(timerRef.current);
          timerRef.current = null;
          setSleepTimer(0);
          setRemaining(0);

          // Auto-pause
          if (audioRef.current) {
            audioRef.current.pause();
            setIsRadioPlaying(false);
          }
        }
      }, 1000);
    },
    [setIsRadioPlaying],
  );

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // ── Helpers ──────────────────────────────────────────────────────────────
  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className={`glass-card ${className}`} style={{ padding: '1rem', borderRadius: '1.25rem' }}>
      {/* ── Genre Tabs ─────────────────────────────────────────────────── */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '0.3rem',
        marginBottom: '0.75rem',
        padding: '0.15rem',
      }}>
        {radioGenres.map((g) => (
          <button
            key={g.id}
            onClick={() => handleGenreChange(g.id)}
            style={{
              flex: 'none',
              padding: '0.3rem 0.6rem',
              fontSize: '0.65rem',
              fontWeight: 600,
              borderRadius: '999px',
              border: '1px solid',
              borderColor: activeGenre === g.id ? 'var(--primary)' : 'var(--border-light)',
              cursor: 'pointer',
              background: activeGenre === g.id ? 'var(--primary)' : 'transparent',
              color: activeGenre === g.id ? '#fff' : 'var(--text-secondary)',
              transition: 'all 0.2s',
              whiteSpace: 'nowrap',
              letterSpacing: '0.02em',
            }}
          >
            {g.emoji} {g.label}
          </button>
        ))}
      </div>

      {/* ── Canvas Visualizer ──────────────────────────────────────────── */}
      <div style={{
        position: 'relative',
        borderRadius: '14px',
        background: 'var(--surface-alt)',
        marginBottom: '0.75rem',
        overflow: 'hidden',
      }}>
        <canvas
          ref={canvasRef}
          width={320}
          height={200}
          style={{
            width: '100%',
            height: '160px',
            display: 'block',
          }}
        />
        {/* Center label on the visualizer */}
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          textAlign: 'center',
          pointerEvents: 'none',
        }}>
          <Radio size={16} style={{ color: 'var(--primary)', opacity: 0.7, marginBottom: '2px' }} />
          <div style={{
            fontSize: '0.6rem',
            fontWeight: 600,
            color: 'var(--text-secondary)',
            opacity: isRadioPlaying ? 0.9 : 0.5,
            textTransform: 'uppercase',
            letterSpacing: '0.15em',
          }}>
            {isRadioPlaying ? 'LIVE' : 'PAUSED'}
          </div>
        </div>
      </div>

      {/* ── Station Info ───────────────────────────────────────────────── */}
      <div style={{ textAlign: 'center', marginBottom: '0.6rem' }}>
        <div style={{
          fontSize: '0.95rem',
          fontWeight: 700,
          color: 'var(--text)',
          marginBottom: '0.1rem',
          letterSpacing: '-0.01em',
        }}>
          {station.name}
        </div>
        <div style={{
          fontSize: '0.7rem',
          color: 'var(--text-secondary)',
          fontStyle: 'italic',
        }}>
          {station.description}
        </div>
      </div>

      {/* ── Transport Controls ─────────────────────────────────────────── */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.75rem',
        marginBottom: '0.75rem',
      }}>
        <motion.button
          whileTap={{ scale: 0.85 }}
          onClick={() => skipStation(-1)}
          aria-label="Previous station"
          style={{
            width: 36, height: 36, borderRadius: '50%', border: '1px solid var(--border-light)',
            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'var(--surface)', color: 'var(--text-secondary)', transition: 'all 0.2s',
          }}
        >
          <SkipBack size={16} />
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.88 }}
          onClick={togglePlay}
          aria-label={isRadioPlaying ? 'Pause' : 'Play'}
          style={{
            width: 52, height: 52, borderRadius: '50%', border: 'none', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'linear-gradient(135deg, var(--primary), var(--accent))',
            color: '#fff', boxShadow: '0 4px 18px rgba(0,0,0,0.18)',
            transition: 'transform 0.2s, box-shadow 0.2s',
          }}
        >
          {isRadioPlaying ? <Pause size={22} /> : <Play size={22} style={{ marginLeft: 2 }} />}
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.85 }}
          onClick={() => skipStation(1)}
          aria-label="Next station"
          style={{
            width: 36, height: 36, borderRadius: '50%', border: '1px solid var(--border-light)',
            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'var(--surface)', color: 'var(--text-secondary)', transition: 'all 0.2s',
          }}
        >
          <SkipForward size={16} />
        </motion.button>
      </div>

      {/* ── Volume ─────────────────────────────────────────────────────── */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: '0.5rem',
        marginBottom: '0.6rem', padding: '0 0.25rem',
      }}>
        <button
          onClick={() => setVolume((v) => (v === 0 ? 0.5 : 0))}
          style={{
            background: 'none', border: 'none', cursor: 'pointer', padding: 0,
            color: 'var(--text-secondary)', display: 'flex', flexShrink: 0,
          }}
          aria-label={volume === 0 ? 'Unmute' : 'Mute'}
        >
          {volume === 0 ? <VolumeX size={15} /> : <Volume2 size={15} />}
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={volume}
          onChange={(e) => setVolume(parseFloat(e.target.value))}
          aria-label="Volume"
          className="radio-volume-slider"
          style={{
            flex: 1, height: '4px', accentColor: 'var(--primary)', cursor: 'pointer',
          }}
        />
        <span style={{
          fontSize: '0.6rem', color: 'var(--text-secondary)', width: '2rem', textAlign: 'right',
          fontVariantNumeric: 'tabular-nums',
        }}>
          {Math.round(volume * 100)}%
        </span>
      </div>

      {/* ── Station List Toggle ────────────────────────────────────────── */}
      <button
        onClick={() => setShowStations((prev) => !prev)}
        style={{
          width: '100%',
          padding: '0.35rem',
          fontSize: '0.65rem',
          fontWeight: 500,
          borderRadius: '8px',
          border: '1px solid var(--border-light)',
          cursor: 'pointer',
          background: 'var(--surface)',
          color: 'var(--text-secondary)',
          marginBottom: showStations ? '0.5rem' : '0.6rem',
          transition: 'all 0.2s',
          letterSpacing: '0.04em',
        }}
      >
        {showStations ? '▾ Hide stations' : '▸ Browse stations'} ({filteredStations.length})
      </button>

      {/* ── Station List ───────────────────────────────────────────────── */}
      <AnimatePresence>
        {showStations && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{ overflow: 'hidden', marginBottom: '0.6rem' }}
          >
            <div style={{
              display: 'flex', flexDirection: 'column', gap: '0.25rem',
              maxHeight: '130px', overflowY: 'auto', scrollbarWidth: 'thin',
              paddingRight: '0.25rem',
            }}>
              {filteredStations.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setRadioStationId(s.id)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '0.5rem',
                    padding: '0.4rem 0.6rem', borderRadius: '10px', border: 'none',
                    cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s',
                    background: s.id === station.id ? 'var(--primary)' : 'var(--surface)',
                    color: s.id === station.id ? '#fff' : 'var(--text)',
                  }}
                >
                  <div style={{
                    width: 8, height: 8, borderRadius: '50%', flexShrink: 0,
                    background: s.id === station.id
                      ? '#fff'
                      : 'var(--text-secondary)',
                    opacity: s.id === station.id ? 0.9 : 0.35,
                    boxShadow: s.id === station.id ? '0 0 6px rgba(255,255,255,0.5)' : 'none',
                  }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontSize: '0.75rem', fontWeight: 600,
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}>
                      {s.name}
                    </div>
                    <div style={{
                      fontSize: '0.6rem',
                      color: s.id === station.id ? 'rgba(255,255,255,0.75)' : 'var(--text-secondary)',
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}>
                      {s.description}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Sleep Timer ────────────────────────────────────────────────── */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap',
      }}>
        <Timer size={14} style={{ color: 'var(--text-secondary)', flexShrink: 0 }} />
        <div style={{ display: 'flex', gap: '0.2rem', flex: 1 }}>
          {TIMER_OPTIONS.map((opt) => (
            <button
              key={opt.minutes}
              onClick={() => startSleepTimer(opt.minutes)}
              style={{
                flex: 1, padding: '0.25rem 0.35rem', fontSize: '0.65rem', fontWeight: 500,
                borderRadius: '8px', border: '1px solid var(--border-light)', cursor: 'pointer',
                background: sleepTimer === opt.minutes && opt.minutes !== 0 ? 'var(--primary)' : 'var(--surface)',
                color: sleepTimer === opt.minutes && opt.minutes !== 0 ? '#fff' : 'var(--text-secondary)',
                transition: 'all 0.2s',
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {sleepTimer > 0 && remaining > 0 && (
          <motion.span
            initial={{ opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            style={{
              fontSize: '0.7rem', fontWeight: 600,
              color: 'var(--accent)', fontVariantNumeric: 'tabular-nums',
            }}
          >
            {formatTime(remaining)}
          </motion.span>
        )}
      </div>
    </div>
  );
}

// ── Color utility helpers ────────────────────────────────────────────────────
function hexToRGBA(hex, alpha) {
  hex = hex.replace('#', '');
  if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function lerpColor(c1, c2, t) {
  const h1 = c1.replace('#', '');
  const h2 = c2.replace('#', '');
  const r = Math.round(parseInt(h1.substring(0, 2), 16) * (1 - t) + parseInt(h2.substring(0, 2), 16) * t);
  const g = Math.round(parseInt(h1.substring(2, 4), 16) * (1 - t) + parseInt(h2.substring(2, 4), 16) * t);
  const b = Math.round(parseInt(h1.substring(4, 6), 16) * (1 - t) + parseInt(h2.substring(4, 6), 16) * t);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}
