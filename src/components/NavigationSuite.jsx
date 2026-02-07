import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Timer, CheckCircle2, Trophy, Play, Pause, RotateCcw, Sparkles } from 'lucide-react';
import { pomodoroPresets } from '../data/constants';
import { formatTime } from '../utils/helpers';

// ── Confetti Particle ────────────────────────────────────────────────────────

const confettiColors = ['#F4A259', '#D4768B', '#6BB4E4', '#84A98C', '#9B8EC4', '#E29578'];

function ConfettiParticle({ index }) {
  const color = confettiColors[index % confettiColors.length];
  const angle = (360 / 12) * index;
  const distance = 60 + Math.random() * 50;
  const rad = (angle * Math.PI) / 180;
  const x = Math.cos(rad) * distance;
  const y = Math.sin(rad) * distance;
  const size = 6 + Math.random() * 6;
  const rotation = Math.random() * 360;

  return (
    <motion.div
      initial={{ x: 0, y: 0, opacity: 1, scale: 0, rotate: 0 }}
      animate={{ x, y, opacity: 0, scale: [0, 1.2, 0.8], rotate: rotation }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.2, ease: 'easeOut' }}
      className="absolute rounded-sm"
      style={{
        width: size,
        height: size * 0.6,
        background: color,
        left: '50%',
        top: '50%',
        marginLeft: -size / 2,
        marginTop: -size / 2,
      }}
    />
  );
}

// ── Celebration Burst ────────────────────────────────────────────────────────

function CelebrationBurst({ show }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 pointer-events-none flex items-center justify-center"
        >
          {Array.from({ length: 18 }).map((_, i) => (
            <ConfettiParticle key={i} index={i} />
          ))}
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: [0, 1.4, 1], opacity: [0, 1, 0] }}
            transition={{ duration: 1.5, ease: 'easeOut' }}
            className="absolute rounded-full"
            style={{
              width: 120,
              height: 120,
              background: 'radial-gradient(circle, var(--primary) 0%, transparent 70%)',
              opacity: 0.3,
            }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ── Circular Progress Ring ───────────────────────────────────────────────────

function ProgressRing({ progress, size = 200, strokeWidth = 6 }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - progress);

  return (
    <svg
      width={size}
      height={size}
      className="transform -rotate-90"
      style={{ filter: 'drop-shadow(0 0 8px var(--primary))' }}
    >
      {/* Background track */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="var(--border-light)"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      {/* Progress arc */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="var(--primary)"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        style={{ transition: 'stroke-dashoffset 0.4s ease' }}
      />
    </svg>
  );
}

// ── Main Component ───────────────────────────────────────────────────────────

export default function NavigationSuite({
  className = '',
  oneThing,
  setOneThing,
  updateStore,
  secondsLeft,
  setSecondsLeft,
  store,
}) {
  const [totalSeconds, setTotalSeconds] = useState(
    store?.preferences?.pomodoroSeconds ?? 25 * 60
  );
  const [isRunning, setIsRunning] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const intervalRef = useRef(null);

  // Sync totalSeconds when secondsLeft is reset externally
  useEffect(() => {
    if (!isRunning && secondsLeft === totalSeconds) return;
    // Keep totalSeconds if we're actively timing
  }, [secondsLeft, totalSeconds, isRunning]);

  // Timer tick
  useEffect(() => {
    if (!isRunning) return;

    intervalRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          // Timer completed
          clearInterval(intervalRef.current);
          setIsRunning(false);
          setCelebrating(true);

          // Increment completed pomodoros
          updateStore((s) => ({
            ...s,
            stats: {
              ...s.stats,
              totalPomodorosCompleted: (s.stats?.totalPomodorosCompleted ?? 0) + 1,
            },
            preferences: {
              ...s.preferences,
              completedPomodoros: (s.preferences?.completedPomodoros ?? 0) + 1,
            },
          }));

          // Clear celebration after animation
          setTimeout(() => setCelebrating(false), 2500);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(intervalRef.current);
  }, [isRunning, setSecondsLeft, updateStore]);

  const handlePreset = useCallback(
    (seconds) => {
      setIsRunning(false);
      clearInterval(intervalRef.current);
      setTotalSeconds(seconds);
      setSecondsLeft(seconds);
      setCelebrating(false);
      updateStore((s) => ({
        ...s,
        preferences: { ...s.preferences, pomodoroSeconds: seconds },
      }));
    },
    [setSecondsLeft, updateStore]
  );

  const toggleTimer = useCallback(() => {
    if (secondsLeft <= 0) {
      // Reset before starting
      setSecondsLeft(totalSeconds);
    }
    setIsRunning((r) => !r);
  }, [secondsLeft, totalSeconds, setSecondsLeft]);

  const resetTimer = useCallback(() => {
    setIsRunning(false);
    clearInterval(intervalRef.current);
    setSecondsLeft(totalSeconds);
    setCelebrating(false);
  }, [totalSeconds, setSecondsLeft]);

  const progress = totalSeconds > 0 ? secondsLeft / totalSeconds : 0;
  const completedCount = store?.stats?.totalPomodorosCompleted ?? 0;

  return (
    <div className={`glass-card rounded-3xl p-6 md:p-8 flex flex-col gap-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Timer className="w-5 h-5 text-[var(--primary)]" strokeWidth={2} />
          <h2 className="text-lg font-semibold text-[var(--text)]">Focus Timer</h2>
        </div>
        <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          <Trophy className="w-4 h-4" />
          <span>{completedCount} completed</span>
        </div>
      </div>

      {/* Preset Buttons */}
      <div className="flex flex-wrap gap-2">
        {pomodoroPresets.map((preset) => (
          <motion.button
            key={preset.seconds}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => handlePreset(preset.seconds)}
            className={`
              px-4 py-2 rounded-full text-sm font-medium transition-all cursor-pointer select-none
              ${
                totalSeconds === preset.seconds && !isRunning
                  ? 'bg-[var(--primary)] text-white shadow-md'
                  : 'bg-[var(--surface-alt)] text-[var(--text-secondary)] hover:text-[var(--text)] border border-[var(--border-light)] hover:border-[var(--border)]'
              }
            `}
          >
            {preset.label}
          </motion.button>
        ))}
      </div>

      {/* Timer Display */}
      <div className="flex flex-col items-center gap-4 py-4">
        <div className="relative flex items-center justify-center">
          <ProgressRing progress={progress} size={180} strokeWidth={6} />

          {/* Center content */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <motion.span
              key={secondsLeft}
              initial={{ scale: 1.05 }}
              animate={{ scale: 1 }}
              className="text-4xl font-bold tracking-tight text-[var(--text)] tabular-nums"
            >
              {formatTime(secondsLeft)}
            </motion.span>
            <span className="text-xs text-[var(--text-secondary)] mt-1">
              {isRunning ? 'focusing…' : secondsLeft === 0 ? 'done!' : 'ready'}
            </span>
          </div>

          {/* Celebration overlay */}
          <CelebrationBurst show={celebrating} />
        </div>

        {/* Controls */}
        <div className="flex items-center gap-3">
          <motion.button
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            onClick={toggleTimer}
            className={`
              flex items-center gap-2 px-6 py-3 rounded-full text-sm font-semibold
              transition-all cursor-pointer select-none shadow-md
              ${
                isRunning
                  ? 'bg-[var(--surface-alt)] text-[var(--text)] border border-[var(--border)]'
                  : 'bg-[var(--primary)] text-white'
              }
            `}
          >
            {isRunning ? (
              <>
                <Pause className="w-4 h-4" />
                Pause
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                {secondsLeft === 0 ? 'Restart' : secondsLeft < totalSeconds ? 'Resume' : 'Start'}
              </>
            )}
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            onClick={resetTimer}
            className="p-3 rounded-full bg-[var(--surface-alt)] text-[var(--text-secondary)] hover:text-[var(--text)] border border-[var(--border-light)] hover:border-[var(--border)] transition-all cursor-pointer"
            title="Reset timer"
          >
            <RotateCcw className="w-4 h-4" />
          </motion.button>
        </div>
      </div>

      {/* Streak / Stats Bar */}
      {completedCount > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-center gap-4 px-4 py-3 rounded-2xl bg-[var(--surface-alt)] border border-[var(--border-light)]"
        >
          <div className="flex items-center gap-1.5 text-sm text-[var(--text-secondary)]">
            <Sparkles className="w-4 h-4 text-[var(--accent)]" />
            <span className="font-semibold text-[var(--text)]">{completedCount}</span>
            <span>pomodoro{completedCount !== 1 ? 's' : ''}</span>
          </div>
          <div className="w-px h-4 bg-[var(--border-light)]" />
          <div className="flex items-center gap-1.5 text-sm text-[var(--text-secondary)]">
            <Trophy className="w-4 h-4 text-[var(--primary)]" />
            <span>
              {completedCount >= 10
                ? 'Focus Master'
                : completedCount >= 5
                ? 'On a Roll'
                : 'Getting Started'}
            </span>
          </div>
        </motion.div>
      )}

      {/* Celebration Banner */}
      <AnimatePresence>
        {celebrating && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            className="flex items-center gap-3 px-5 py-4 rounded-2xl border border-[var(--primary)] bg-[var(--surface-alt)] text-center"
          >
            <CheckCircle2 className="w-6 h-6 text-[var(--primary)] flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-[var(--text)]">Session Complete! 🎉</p>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Great focus. Take a short break before the next one.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Divider */}
      <div className="w-full h-px bg-[var(--border-light)]" />

      {/* One Thing Focus */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[var(--accent)]" />
          <h3 className="text-sm font-semibold text-[var(--text)]">One Thing Focus</h3>
        </div>
        <p className="text-xs text-[var(--text-secondary)] -mt-1">
          What's the single most important thing to focus on right now?
        </p>
        <div className="relative">
          <input
            type="text"
            value={oneThing}
            onChange={(e) => setOneThing(e.target.value)}
            onBlur={() => {
              updateStore((s) => ({
                ...s,
                preferences: { ...s.preferences, oneThing },
              }));
            }}
            placeholder="e.g. Finish the design review…"
            className="w-full px-4 py-3 rounded-2xl text-sm bg-[var(--surface)] text-[var(--text)] placeholder:text-[var(--text-secondary)] border border-[var(--border-light)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20 transition-all"
          />
          {oneThing && (
            <motion.button
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => {
                setOneThing('');
                updateStore((s) => ({
                  ...s,
                  preferences: { ...s.preferences, oneThing: '' },
                }));
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface-alt)] transition-all cursor-pointer"
              title="Clear task"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </motion.button>
          )}
        </div>
      </div>
    </div>
  );
}
