import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wind, ChevronDown, Trophy, RotateCcw } from 'lucide-react';
import { breathPatterns } from '../data/constants';

// ── Helpers ──────────────────────────────────────────────────────────────────

const scaleForPhase = (label) => {
  const l = label.toLowerCase();
  if (l === 'inhale' || l === 'sip') return 1;
  if (l === 'exhale') return 0.6;
  return 0.8; // hold
};

const totalPatternDuration = (pattern) =>
  pattern.phases.reduce((sum, p) => sum + p.duration, 0);

// ── Hex to RGBA helper ──────────────────────────────────────────────────────
const hexToRgb = (hex) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `${r},${g},${g}`;
};

// ── Pattern Selector Card ───────────────────────────────────────────────────

function PatternCard({ pattern, isActive, onSelect }) {
  return (
    <motion.button
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      onClick={() => onSelect(pattern.id)}
      className={`
        flex-shrink-0 flex flex-col gap-1.5 p-4 rounded-2xl border text-left transition-all
        min-w-[170px] max-w-[210px] cursor-pointer select-none
        ${isActive
          ? 'shadow-md'
          : 'hover:shadow-sm'
        }
      `}
      style={{
        background: isActive ? pattern.color + '12' : 'var(--surface)',
        borderColor: isActive ? pattern.color + '50' : 'var(--border-light)',
      }}
    >
      <div className="flex items-center gap-2">
        <span
          className="w-2.5 h-2.5 rounded-full flex-shrink-0"
          style={{ background: pattern.color }}
        />
        <span className="text-sm font-semibold text-[var(--text)] truncate">
          {pattern.name}
        </span>
      </div>
      <p className="text-[11px] leading-relaxed text-[var(--text-secondary)] line-clamp-2">
        {pattern.description}
      </p>
      <span className="text-[9px] uppercase tracking-widest text-[var(--text-secondary)] mt-auto opacity-60">
        {pattern.phases.length} phases · {Math.round(totalPatternDuration(pattern) / 1000)}s
      </span>
    </motion.button>
  );
}

// ── Phase Step ──────────────────────────────────────────────────────────────

function PhaseStep({ phase, index, isCurrent, isNext, patternColor, totalPhases }) {
  return (
    <motion.div
      layout
      className={`flex items-center gap-3 px-4 py-3 rounded-2xl border transition-all relative ${
        isCurrent ? 'shadow-sm' : ''
      }`}
      style={{
        background: isCurrent ? patternColor + '15' : 'var(--surface)',
        borderColor: isCurrent ? patternColor + '40' : 'var(--border-light)',
      }}
    >
      {/* Phase indicator dot/ring */}
      <div
        className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-[10px] font-bold"
        style={{
          background: isCurrent ? patternColor : 'transparent',
          color: isCurrent ? '#fff' : 'var(--text-secondary)',
          border: isCurrent ? 'none' : `2px solid var(--border-light)`,
        }}
      >
        {index + 1}
      </div>

      <div className="flex flex-col min-w-0 flex-1">
        <span
          className="text-sm font-semibold"
          style={{ color: isCurrent ? 'var(--text)' : 'var(--text-secondary)' }}
        >
          {phase.label}
        </span>
        <span className="text-[11px] text-[var(--text-secondary)] truncate opacity-70">
          {phase.mantra}
        </span>
      </div>

      <span className="text-xs font-medium text-[var(--text-secondary)] flex-shrink-0 tabular-nums">
        {(phase.duration / 1000).toFixed(0)}s
      </span>

      {isNext && (
        <span
          className="absolute -top-1.5 right-3 text-[8px] uppercase tracking-[0.15em] font-bold px-2 py-0.5 rounded-full"
          style={{ background: patternColor + '20', color: patternColor }}
        >
          next
        </span>
      )}
    </motion.div>
  );
}

// ── Breathing Orb Visual ────────────────────────────────────────────────────

function BreathingOrb({ scale, color, isRunning, label, countdown, phaseDuration }) {
  // Smooth easing duration based on the phase length
  const dur = phaseDuration / 1000;

  return (
    <div className="relative flex items-center justify-center" style={{ width: 280, height: 280 }}>
      {/* Layer 1 — outer aurora glow (widest, softest) */}
      <motion.div
        className="absolute rounded-full"
        style={{
          width: '100%',
          height: '100%',
          background: `radial-gradient(circle, ${color}18 0%, ${color}08 50%, transparent 70%)`,
        }}
        animate={{
          scale: isRunning ? [scale * 1.1, scale * 1.15, scale * 1.1] : 0.85,
          opacity: isRunning ? [0.6, 0.8, 0.6] : 0.3,
        }}
        transition={{
          scale: { duration: dur, ease: 'easeInOut' },
          opacity: { duration: dur * 0.5, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' },
        }}
      />

      {/* Layer 2 — mid glow ring */}
      <motion.div
        className="absolute rounded-full"
        style={{
          width: '82%',
          height: '82%',
          background: `radial-gradient(circle at 45% 40%, ${color}25 0%, ${color}12 45%, transparent 70%)`,
        }}
        animate={{
          scale: isRunning ? scale * 1.02 : 0.78,
          opacity: isRunning ? 0.9 : 0.4,
        }}
        transition={{ duration: dur * 0.8, ease: [0.4, 0, 0.2, 1] }}
      />

      {/* Layer 3 — core orb */}
      <motion.div
        className="absolute rounded-full flex items-center justify-center"
        style={{
          width: '64%',
          height: '64%',
          background: `radial-gradient(circle at 38% 35%, ${color}50 0%, ${color}30 40%, ${color}15 70%, transparent 100%)`,
          boxShadow: `inset 0 -6px 24px ${color}15, 0 0 40px ${color}18`,
        }}
        animate={{
          scale: isRunning ? scale : 0.7,
        }}
        transition={{ duration: 0.12, ease: 'linear' }}
      >
        {/* Specular highlight for glass feel */}
        <div
          className="absolute rounded-full pointer-events-none"
          style={{
            width: '70%',
            height: '50%',
            top: '8%',
            left: '15%',
            background: `linear-gradient(180deg, rgba(255,255,255,0.15) 0%, transparent 100%)`,
            borderRadius: '50%',
          }}
        />

        {/* Phase label + countdown */}
        <AnimatePresence mode="wait">
          <motion.div
            key={label}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.25 }}
            className="flex flex-col items-center gap-0.5 z-10"
          >
            <span
              className="text-[10px] uppercase tracking-[0.3em] font-semibold"
              style={{ color: color }}
            >
              {label}
            </span>
            <span className="text-5xl font-bold text-[var(--text)] tabular-nums leading-none">
              {isRunning ? countdown : '—'}
            </span>
            {isRunning && (
              <span className="text-[9px] uppercase tracking-[0.2em] text-[var(--text-secondary)] mt-1">
                seconds
              </span>
            )}
          </motion.div>
        </AnimatePresence>
      </motion.div>

      {/* SVG progress ring */}
      {isRunning && (
        <svg
          className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
          viewBox="0 0 280 280"
        >
          {/* Background ring track */}
          <circle
            cx="140"
            cy="140"
            r="120"
            fill="none"
            stroke={color}
            strokeWidth="1.5"
            strokeOpacity="0.1"
          />
          {/* Progress arc */}
          <motion.circle
            cx="140"
            cy="140"
            r="120"
            fill="none"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeOpacity="0.5"
            strokeDasharray={2 * Math.PI * 120}
            style={{
              strokeDashoffset: 2 * Math.PI * 120 * (1 - (countdown / (phaseDuration / 1000))),
            }}
          />
        </svg>
      )}
    </div>
  );
}

// ── Main Component ──────────────────────────────────────────────────────────

export default function BreathingGuide({ className = '', store, updateStore }) {
  const [selectedPatternId, setSelectedPatternId] = useState(
    () => store?.preferences?.breathPattern || breathPatterns[0].id,
  );
  const [isRunning, setIsRunning] = useState(false);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [completedCycles, setCompletedCycles] = useState(0);
  const [showPatternPicker, setShowPatternPicker] = useState(true);

  const timerRef = useRef(null);
  const startTimeRef = useRef(null);

  const pattern = useMemo(
    () => breathPatterns.find((p) => p.id === selectedPatternId) || breathPatterns[0],
    [selectedPatternId],
  );
  const currentPhase = pattern.phases[phaseIndex];
  const nextPhaseIndex = (phaseIndex + 1) % pattern.phases.length;
  const isLastPhase = phaseIndex === pattern.phases.length - 1;

  const sessionCount = useMemo(
    () => (store?.breathingSessions ?? []).length,
    [store?.breathingSessions],
  );

  // ── Timer Logic ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isRunning) return;

    startTimeRef.current = Date.now();
    const duration = currentPhase.duration;

    const tick = () => {
      const elapsed = Date.now() - startTimeRef.current;
      const pct = Math.min(elapsed / duration, 1);
      setProgress(pct);

      if (pct >= 1) {
        if (isLastPhase) {
          setCompletedCycles((c) => c + 1);
          logSession();
        }
        setPhaseIndex((prev) => (prev + 1) % pattern.phases.length);
        setProgress(0);
        startTimeRef.current = Date.now();
      }
    };

    timerRef.current = setInterval(tick, 50);
    return () => clearInterval(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning, phaseIndex, pattern]);

  // ── Session Logging ─────────────────────────────────────────────────────
  const logSession = useCallback(() => {
    if (!updateStore) return;
    const dur = totalPatternDuration(pattern);
    updateStore((prev) => ({
      ...prev,
      breathingSessions: [
        ...(prev.breathingSessions ?? []).slice(-50),
        { pattern: pattern.id, timestamp: new Date().toISOString() },
      ],
      stats: {
        ...(prev.stats ?? {}),
        totalBreathMinutes: ((prev.stats?.totalBreathMinutes) ?? 0) + dur / 60000,
      },
    }));
  }, [updateStore, pattern]);

  // ── Controls ────────────────────────────────────────────────────────────
  const handleStartStop = useCallback(() => setIsRunning((r) => !r), []);

  const handleReset = useCallback(() => {
    setIsRunning(false);
    setPhaseIndex(0);
    setProgress(0);
    clearInterval(timerRef.current);
  }, []);

  const handlePatternSelect = useCallback(
    (id) => {
      handleReset();
      setSelectedPatternId(id);
      if (updateStore) {
        updateStore((prev) => ({
          ...prev,
          preferences: { ...(prev.preferences ?? {}), breathPattern: id },
        }));
      }
    },
    [handleReset, updateStore],
  );

  // ── Derived values ────────────────────────────────────────────────────
  const countdown = Math.max(
    Math.ceil((currentPhase.duration * (1 - progress)) / 1000),
    0,
  );

  const orbScale = useMemo(() => {
    const prevIdx = (phaseIndex - 1 + pattern.phases.length) % pattern.phases.length;
    const from = phaseIndex === 0 && progress === 0 ? 0.6 : scaleForPhase(pattern.phases[prevIdx].label);
    const to = scaleForPhase(currentPhase.label);
    return from + (to - from) * progress;
  }, [phaseIndex, progress, currentPhase, pattern]);

  // ── Render ──────────────────────────────────────────────────────────────
  return (
    <div className={`glass-card rounded-3xl p-6 md:p-8 flex flex-col gap-5 ${className}`}>
      {/* ── Header ───────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ background: pattern.color + '18' }}
          >
            <Wind className="w-4 h-4" style={{ color: pattern.color }} strokeWidth={2.5} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[var(--text)] leading-tight">Breathing</h2>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--text-secondary)]">
              mindful rhythm
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] px-2.5 py-1 rounded-full" style={{ background: 'var(--surface)' }}>
            <Trophy className="w-3 h-3" />
            <span>{sessionCount}</span>
          </div>

          {completedCycles > 0 && (
            <motion.span
              key={completedCycles}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-[11px] font-bold px-2.5 py-1 rounded-full"
              style={{ background: pattern.color + '18', color: pattern.color }}
            >
              {completedCycles}×
            </motion.span>
          )}
        </div>
      </div>

      {/* ── Pattern Selector ─────────────────────────────────────────────── */}
      <div>
        <button
          onClick={() => setShowPatternPicker((s) => !s)}
          className="flex items-center gap-2 text-sm hover:opacity-80 transition-opacity mb-3 cursor-pointer"
        >
          <span
            className="w-2 h-2 rounded-full"
            style={{ background: pattern.color }}
          />
          <span className="text-[var(--text)] font-semibold text-sm">{pattern.name}</span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-[var(--text-secondary)] transition-transform ${showPatternPicker ? 'rotate-180' : ''}`}
          />
        </button>

        <AnimatePresence>
          {showPatternPicker && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="flex gap-2.5 overflow-x-auto pb-2 -mx-1 px-1 custom-scrollbar">
                {breathPatterns.map((bp) => (
                  <PatternCard
                    key={bp.id}
                    pattern={bp}
                    isActive={bp.id === selectedPatternId}
                    onSelect={handlePatternSelect}
                  />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Breathing Orb ────────────────────────────────────────────────── */}
      <div className="flex flex-col items-center gap-5 py-2">
        <BreathingOrb
          scale={orbScale}
          color={pattern.color}
          isRunning={isRunning}
          label={currentPhase.label}
          countdown={countdown}
          phaseDuration={currentPhase.duration}
        />

        {/* Mantra text */}
        <AnimatePresence mode="wait">
          <motion.p
            key={isRunning ? currentPhase.mantra : 'idle'}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 0.7, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.3 }}
            className="text-sm text-center text-[var(--text-secondary)] italic max-w-[280px] leading-relaxed"
          >
            {isRunning ? currentPhase.mantra : pattern.description}
          </motion.p>
        </AnimatePresence>

        {/* Controls */}
        <div className="flex items-center gap-3">
          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            onClick={handleStartStop}
            className="px-10 py-3 rounded-full text-sm font-semibold text-white cursor-pointer transition-shadow tracking-wide"
            style={{
              background: `linear-gradient(135deg, ${pattern.color}, ${pattern.color}CC)`,
              boxShadow: `0 4px 24px ${pattern.color}35`,
            }}
          >
            {isRunning ? 'Pause' : 'Begin'}
          </motion.button>

          {(isRunning || phaseIndex > 0 || progress > 0) && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={handleReset}
              className="p-3 rounded-full border text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors cursor-pointer"
              style={{ borderColor: 'var(--border-light)' }}
              aria-label="Reset"
            >
              <RotateCcw className="w-4 h-4" />
            </motion.button>
          )}
        </div>
      </div>

      {/* ── Phase Steps ──────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-1.5">
        <span className="text-[9px] uppercase tracking-[0.2em] font-semibold text-[var(--text-secondary)] mb-1 opacity-60">
          Phases
        </span>
        {pattern.phases.map((phase, idx) => (
          <PhaseStep
            key={`${pattern.id}-${idx}`}
            phase={phase}
            index={idx}
            isCurrent={isRunning && idx === phaseIndex}
            isNext={isRunning && idx === nextPhaseIndex && pattern.phases.length > 1}
            patternColor={pattern.color}
            totalPhases={pattern.phases.length}
          />
        ))}
      </div>
    </div>
  );
}
