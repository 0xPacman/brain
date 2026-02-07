import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, Volume2, Moon, Timer } from 'lucide-react';
import { lofiStations } from '../data/constants';

const BAR_COUNT = 24;
const SMOOTHING = 0.65;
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
}) {
  const audioRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const sourceRef = useRef(null);
  const rafRef = useRef(null);
  const prevBarsRef = useRef(new Float32Array(BAR_COUNT));

  const [volume, setVolume] = useState(0.5);
  const [bars, setBars] = useState(() => new Array(BAR_COUNT).fill(0));
  const [sleepTimer, setSleepTimer] = useState(0); // minutes, 0 = off
  const [remaining, setRemaining] = useState(0); // seconds left
  const timerRef = useRef(null);

  const station = useMemo(
    () => lofiStations.find((s) => s.id === radioStationId) || lofiStations[0],
    [radioStationId],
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

  // ── Visualizer loop ──────────────────────────────────────────────────────
  const tick = useCallback(() => {
    const analyser = analyserRef.current;
    if (!analyser) {
      rafRef.current = requestAnimationFrame(tick);
      return;
    }

    const data = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(data);

    const step = Math.max(1, Math.floor(data.length / BAR_COUNT));
    const next = new Float32Array(BAR_COUNT);

    for (let i = 0; i < BAR_COUNT; i++) {
      const raw = data[Math.min(i * step, data.length - 1)] / 255;
      next[i] = prevBarsRef.current[i] * SMOOTHING + raw * (1 - SMOOTHING);
    }

    prevBarsRef.current = next;
    setBars(Array.from(next));
    rafRef.current = requestAnimationFrame(tick);
  }, []);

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

  // Sync audio element when station changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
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
    <div className={`glass-card ${className}`} style={{ padding: '1.25rem' }}>
      {/* Hidden audio element */}
      <audio ref={audioRef} crossOrigin="anonymous" preload="none" />

      {/* Station info */}
      <div style={{ marginBottom: '0.75rem', textAlign: 'center' }}>
        <div
          style={{
            fontSize: '1rem',
            fontWeight: 600,
            color: 'var(--text)',
            marginBottom: '0.15rem',
          }}
        >
          {station.name}
        </div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
          {station.genre}
        </div>
      </div>

      {/* Visualizer */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          gap: '3px',
          height: '128px',
          padding: '0.5rem 0',
          borderRadius: '12px',
          background: 'var(--surface-alt)',
          marginBottom: '1rem',
          overflow: 'hidden',
        }}
      >
        {bars.map((value, i) => {
          const ratio = i / (BAR_COUNT - 1);
          const minH = 4;
          const maxH = 112;
          const h = isRadioPlaying ? minH + value * (maxH - minH) : minH;

          return (
            <motion.div
              key={i}
              animate={{ height: h }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              style={{
                width: `${100 / BAR_COUNT - 1.5}%`,
                minWidth: '4px',
                borderRadius: '3px',
                background: `linear-gradient(to top, var(--primary), var(--accent))`,
                opacity: isRadioPlaying ? 0.6 + value * 0.4 : 0.25,
              }}
            />
          );
        })}
      </div>

      {/* Play / Pause */}
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={togglePlay}
          aria-label={isRadioPlaying ? 'Pause' : 'Play'}
          style={{
            width: 56,
            height: 56,
            borderRadius: '50%',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--primary)',
            color: '#fff',
            boxShadow: '0 4px 14px rgba(0,0,0,0.15)',
            transition: 'background 0.2s',
          }}
        >
          {isRadioPlaying ? <Pause size={24} /> : <Play size={24} style={{ marginLeft: 3 }} />}
        </motion.button>
      </div>

      {/* Volume */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          marginBottom: '1rem',
          padding: '0 0.25rem',
        }}
      >
        <Volume2 size={16} style={{ color: 'var(--text-secondary)', flexShrink: 0 }} />
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={volume}
          onChange={(e) => setVolume(parseFloat(e.target.value))}
          aria-label="Volume"
          style={{
            flex: 1,
            accentColor: 'var(--primary)',
            cursor: 'pointer',
          }}
        />
      </div>

      {/* Sleep Timer */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          flexWrap: 'wrap',
        }}
      >
        <Timer size={16} style={{ color: 'var(--text-secondary)', flexShrink: 0 }} />
        <div style={{ display: 'flex', gap: '0.25rem', flex: 1 }}>
          {TIMER_OPTIONS.map((opt) => (
            <button
              key={opt.minutes}
              onClick={() => startSleepTimer(opt.minutes)}
              style={{
                flex: 1,
                padding: '0.3rem 0.4rem',
                fontSize: '0.7rem',
                fontWeight: 500,
                borderRadius: '8px',
                border: '1px solid var(--border-light)',
                cursor: 'pointer',
                background:
                  sleepTimer === opt.minutes && opt.minutes !== 0
                    ? 'var(--primary)'
                    : 'var(--surface)',
                color:
                  sleepTimer === opt.minutes && opt.minutes !== 0
                    ? '#fff'
                    : 'var(--text-secondary)',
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
              fontSize: '0.75rem',
              fontWeight: 600,
              color: 'var(--accent)',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {formatTime(remaining)}
          </motion.span>
        )}
      </div>
    </div>
  );
}
