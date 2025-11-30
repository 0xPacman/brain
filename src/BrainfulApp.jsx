import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Wind, NotebookPen, Palette, Brain, Compass, Sparkles, Timer, CheckCircle2, Eraser, Trash2, PanelLeftOpen, PanelLeftClose } from 'lucide-react';

const initialStore = {
  journalEntries: [],
  drawings: [],
  moodLogs: [],
  preferences: {
    oneThing: '',
    pomodoroSeconds: 25 * 60,
  },
};

const STORAGE_KEY = 'brainfulStore';

const isQuotaExceeded = (error) => {
  if (!error) return false;
  if (error?.code && error.code === 22) return true;
  if (error?.name && error.name === 'QuotaExceededError') return true;
  if (error?.number === -2147024882) return true;
  return false;
};

const useBrainfulStore = () => {
  const [store, setStore] = useState(() => {
    if (typeof window === 'undefined') return initialStore;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (!saved) return initialStore;
      const parsed = JSON.parse(saved);
      return { ...initialStore, ...parsed, preferences: { ...initialStore.preferences, ...parsed.preferences } };
    } catch (error) {
      console.warn('Brainful store hydration failed', error);
      return initialStore;
    }
  });

  const [toastMessage, setToastMessage] = useState(null);

  const updateStore = useCallback((patch) => {
    setStore((previous) => {
      const nextState = typeof patch === 'function' ? patch(previous) : { ...previous, ...patch };
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
        } catch (error) {
          if (isQuotaExceeded(error)) {
            setToastMessage('Storage is full. Delete a journal or drawing.');
          } else {
            console.warn('Brainful store persist failed', error);
          }
        }
      }
      return nextState;
    });
  }, []);

  const dismissToast = useCallback(() => setToastMessage(null), []);

  return { store, updateStore, toastMessage, dismissToast };
};

const moods = [
  { label: 'Calm', value: 'calm', tone: '#84A98C', emoji: '🌿', description: 'Calm and steady' },
  { label: 'Expansive', value: 'expansive', tone: '#6D6875', emoji: '🌌', description: 'Open mind' },
  { label: 'Tender', value: 'tender', tone: '#E29578', emoji: '🧡', description: 'Feeling kind' },
  { label: 'Grounded', value: 'grounded', tone: '#A3B18A', emoji: '🪨', description: 'Solid and sure' },
  { label: 'Sparked', value: 'sparked', tone: '#F4A259', emoji: '⚡️', description: 'Full of ideas' },
  { label: 'Stormy', value: 'stormy', tone: '#4A5568', emoji: '🌧️', description: 'Cloudy mood' },
];

const brainNotes = [
  {
    id: 'note-breath-vagus',
    category: 'Research note',
    text: 'Slow 4-7-8 breathing cues the vagus nerve and lowers heart rate in under a minute.',
    source: 'Stanford Medicine',
  },
  {
    id: 'note-sleep-glial',
    category: 'Rest note',
    text: 'Deep sleep lets glial cells clear waste so your brain wakes brighter.',
    source: 'National Institutes of Health',
  },
  {
    id: 'note-plasticity',
    category: 'Learning note',
    text: 'Ten minutes of focused practice a day is enough to trigger new brain wiring.',
    source: 'Harvard Brain Lab',
  },
  {
    id: 'note-circadian',
    category: 'Mental health',
    text: 'Morning light keeps the circadian clock steady which lifts mood later in the day.',
    source: 'World Health Organization',
  },
  {
    id: 'quote-james',
    category: 'Quote',
    text: '"The greatest weapon against stress is our ability to choose one thought over another."',
    source: 'William James',
  },
  {
    id: 'quote-hebb',
    category: 'Quote',
    text: '"Neurons that fire together wire together."',
    source: 'Donald Hebb',
  },
  {
    id: 'note-labeling',
    category: 'Therapy note',
    text: 'Naming a feeling out loud calms the amygdala in brain scans.',
    source: 'UCLA Mindful Awareness Center',
  },
  {
    id: 'note-movement',
    category: 'Movement note',
    text: 'A twenty minute walk boosts blood flow to the hippocampus.',
    source: 'American Psychological Association',
  },
  {
    id: 'quote-barrett',
    category: 'Quote',
    text: '"Emotions are stories your brain writes to make sense of sensations."',
    source: 'Lisa Feldman Barrett',
  },
  {
    id: 'note-hydration',
    category: 'Care note',
    text: 'Mild dehydration shrinks brain tissue which makes thinking harder—water breaks help focus.',
    source: 'Cognitive Neuroscience Society',
  },
  {
    id: 'note-connection',
    category: 'Mental health',
    text: 'Regular check-ins with friends lower weekly cortisol.',
    source: 'Oxford Social Neuroscience Lab',
  },
  {
    id: 'quote-brown',
    category: 'Quote',
    text: '"Calm is a practice, not a personality trait."',
    source: 'Brené Brown',
  },
];

const pickRandomEntries = (items, count) => {
  if (!Array.isArray(items) || items.length === 0) return [];
  const pool = [...items];
  for (let index = pool.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [pool[index], pool[swapIndex]] = [pool[swapIndex], pool[index]];
  }
  return pool.slice(0, Math.min(count, pool.length));
};

const brushPalette = [
  { label: 'Slate', color: '#6D6875' },
  { label: 'Sage', color: '#84A98C' },
  { label: 'Rust', color: '#E29578' },
];

const relativeTimeFromNow = (timestamp) => {
  if (!timestamp) return 'just now';
  const diff = Math.max(Date.now() - timestamp, 0);
  const units = [
    { label: 'd', ms: 1000 * 60 * 60 * 24 },
    { label: 'h', ms: 1000 * 60 * 60 },
    { label: 'm', ms: 1000 * 60 },
  ];
  for (const unit of units) {
    if (diff >= unit.ms) {
      return `${Math.floor(diff / unit.ms)}${unit.label} ago`;
    }
  }
  return 'just now';
};

const auraStates = [
  { scale: 1.15, hue: 0, glow: '0 0 60px rgba(132,169,140,0.55)', rotate: 2 },
  { scale: 1.05, hue: 18, glow: '0 0 45px rgba(226,149,120,0.45)', rotate: -6 },
  { scale: 0.95, hue: -12, glow: '0 0 55px rgba(109,104,117,0.4)', rotate: 4 },
];

const breathPhases = [
  { label: 'Inhale', duration: 4000, mantra: 'Breathe in slowly.' },
  { label: 'Hold', duration: 7000, mantra: 'Hold gently.' },
  { label: 'Exhale', duration: 8000, mantra: 'Breathe out and relax.' },
];

const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0');
  const secs = Math.floor(seconds % 60)
    .toString()
    .padStart(2, '0');
  return `${mins}:${secs}`;
};

const GlobalStyles = () => (
  <style>{`
    @keyframes breatheWave {
      0% { transform: scale(0.85); opacity: 0.85; }
      21% { transform: scale(1); opacity: 1; }
      58% { transform: scale(1.05); opacity: 0.95; }
      100% { transform: scale(0.85); opacity: 0.85; }
    }

    @keyframes fadeInSoft {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }

    @keyframes bloomDrift {
      0% { transform: translate3d(-10%, -5%, 0) scale(0.9); opacity: 0.35; }
      50% { transform: translate3d(4%, 6%, 0) scale(1.05); opacity: 0.5; }
      100% { transform: translate3d(12%, -4%, 0) scale(0.95); opacity: 0.4; }
    }

    @keyframes floatSoftly {
      0% { transform: translateY(0px); }
      50% { transform: translateY(-8px); }
      100% { transform: translateY(0px); }
    }

    @keyframes auroraShift {
      0% { transform: translate3d(0%, 0%, 0) scale(1); opacity: 0.45; }
      50% { transform: translate3d(6%, -4%, 0) scale(1.05); opacity: 0.6; }
      100% { transform: translate3d(-4%, 3%, 0) scale(0.98); opacity: 0.45; }
    }

    @keyframes waveFlow {
      0% { background-position: 0 0, 0 0, 0 0; }
      50% { background-position: 40px 20px, -30px 30px, 20px -20px; }
      100% { background-position: 80px -20px, -60px 0, 40px 20px; }
    }

    .shadow-soft {
      box-shadow: 0 25px 70px rgba(47, 62, 70, 0.12);
    }

    .paper-texture {
      background-image: radial-gradient(rgba(0,0,0,0.04) 1px, transparent 1px);
      background-size: 6px 6px;
    }

    .glass-panel {
      background: rgba(253, 252, 248, 0.85);
      backdrop-filter: blur(22px);
      border: 1px solid rgba(255, 255, 255, 0.6);
    }
  `}</style>
);

const BackgroundBloom = () => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
    <div
      className="absolute -top-32 -left-32 w-[32rem] h-[32rem] rounded-full bg-[#BEE0CF] blur-[160px] opacity-50"
      style={{ animation: 'bloomDrift 32s ease-in-out infinite alternate' }}
    />
    <div
      className="absolute bottom-0 right-[-8rem] w-[28rem] h-[28rem] rounded-full bg-[#E7D4C7] blur-[180px] opacity-60"
      style={{ animation: 'bloomDrift 40s ease-in-out infinite alternate-reverse' }}
    />
  </div>
);

const VistaWaves = () => (
  <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
    <div
      className="absolute inset-0 opacity-60"
      style={{
        backgroundImage:
          'radial-gradient(circle at 20% 20%, rgba(132,169,140,0.18), transparent 40%), radial-gradient(circle at 80% 0%, rgba(226,149,120,0.25), transparent 35%), radial-gradient(circle at 50% 80%, rgba(109,104,117,0.18), transparent 40%)',
        backgroundSize: '180% 180%'
      }}
    />
    <div
      className="absolute inset-0 opacity-40"
      style={{
        backgroundImage:
          'linear-gradient(125deg, rgba(255,255,255,0.15) 0%, rgba(253,252,248,0.05) 45%, rgba(132,169,140,0.12) 100%), linear-gradient(80deg, rgba(109,104,117,0.12) 0%, rgba(227,214,199,0.05) 100%)',
        backgroundSize: '160% 160%',
        animation: 'auroraShift 30s ease-in-out infinite'
      }}
    />
    <div
      className="absolute inset-0"
      style={{
        backgroundImage:
          'radial-gradient(circle at 0% 50%, rgba(255,255,255,0.4), transparent 45%), repeating-linear-gradient(135deg, rgba(255,255,255,0.07) 0px, rgba(255,255,255,0.04) 20px, transparent 20px, transparent 40px)',
        animation: 'waveFlow 28s linear infinite'
      }}
    />
  </div>
);

const SanctuarySummary = ({ store, pomodoroProgress, oneThing }) => {
  const lastMood = store.moodLogs[store.moodLogs.length - 1];
  const lastJournal = store.journalEntries[0];
  const stats = [
    {
      heading: 'Mood',
      detail: lastMood ? `${lastMood.moodLabel} · ${new Date(lastMood.timestamp).toLocaleDateString()}` : 'No check-in yet',
    },
    {
      heading: 'Journal',
      detail: lastJournal ? `${lastJournal.content.slice(0, 48)}${lastJournal.content.length > 48 ? '…' : ''}` : 'Start a note when ready',
    },
    {
      heading: 'Drawings',
      detail: `${store.drawings.length} saved drawings`,
    },
    {
      heading: 'Focus Goal',
      detail: oneThing || 'Add one task',
    },
  ];

  return (
    <section className="bg-[#FDFCF8]/80 rounded-3xl p-6 lg:p-8 shadow-soft border border-[#F3F0E6]" style={{ animation: 'fadeInSoft 600ms ease forwards' }}>
      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        <div className="flex-1 lg:max-w-lg">
          <p className="uppercase tracking-[0.25em] text-xs text-[#6D6875] mb-3">Sanctuary</p>
          <h1 className="text-3xl lg:text-4xl text-[#2F3E46] font-semibold leading-tight mb-4">Brainful keeps things quiet so you can breathe, reflect, and rest.</h1>
          <p className="text-[#2F3E46]/70 leading-relaxed text-base">Take a moment for yourself. Notice how you feel, breathe slowly, and move at an easy pace.</p>
        </div>
        <div className="flex flex-wrap gap-3 flex-1">
          {stats.map((card) => (
            <div key={card.heading} className="flex-1 min-w-[150px] bg-white rounded-2xl p-4 border border-[#F3F0E6] shadow-sm hover:shadow-md transition-shadow">
              <p className="text-xs uppercase tracking-[0.25em] text-[#6D6875]/70 mb-2">{card.heading}</p>
              <p className="text-[#2F3E46] text-sm leading-relaxed">{card.detail}</p>
            </div>
          ))}
          <div className="flex flex-col justify-between bg-[#F3F0E6] rounded-2xl p-4 border border-[#E7E1D0] min-w-[150px] shadow-sm">
            <p className="text-xs uppercase tracking-[0.25em] text-[#6D6875]/70 mb-2">Focus Cycle</p>
            <div className="mt-2">
              <div className="text-2xl font-semibold text-[#2F3E46] mb-3" aria-label="Pomodoro progress">
                {(pomodoroProgress * 100).toFixed(0)}%
              </div>
              <div className="w-full bg-white/60 rounded-full h-2.5">
                <div className="h-2.5 rounded-full bg-[#84A98C] transition-all duration-300" style={{ width: `${pomodoroProgress * 100}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const BreathingGuide = ({ className = '' }) => {
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [pulseKey, setPulseKey] = useState(0);
  const phase = breathPhases[phaseIndex];
  const nextPhase = breathPhases[(phaseIndex + 1) % breathPhases.length];
  const balloonScaleMap = useMemo(
    () => ({
      Inhale: 1.2,
      Hold: 1.25,
      Exhale: 0.85,
    }),
    []
  );
  const balloonGlowMap = useMemo(
    () => ({
      Inhale: '0 25px 65px rgba(111, 201, 190, 0.55)',
      Hold: '0 30px 70px rgba(104, 176, 214, 0.55)',
      Exhale: '0 20px 50px rgba(242, 179, 163, 0.45)',
    }),
    []
  );
  const balloonTintMap = useMemo(
    () => ({
      Inhale: '#7BD3C6',
      Hold: '#6BB4E4',
      Exhale: '#F2B7A0',
    }),
    []
  );
  const haloOpacityMap = useMemo(
    () => ({
      Inhale: 0.45,
      Hold: 0.6,
      Exhale: 0.35,
    }),
    []
  );
  const phaseColorMap = useMemo(
    () => ({
      Inhale: '#7DD3B0',
      Hold: '#70BFE0',
      Exhale: '#F2A9A3',
    }),
    []
  );
  const phaseScaleMap = useMemo(
    () => ({
      Inhale: 1.12,
      Hold: 1.05,
      Exhale: 0.92,
    }),
    []
  );
  const phaseColor = phaseColorMap[phase.label] || '#84A98C';
  const orbScale = phaseScaleMap[phase.label] || 1;
  const balloonScale = balloonScaleMap[phase.label] || 1;
  const balloonGlow = balloonGlowMap[phase.label] || '0 25px 65px rgba(132,169,140,0.45)';
  const balloonTint = balloonTintMap[phase.label] || '#84A98C';
  const haloOpacity = haloOpacityMap[phase.label] || 0.4;
  const floatingOrbs = useMemo(
    () =>
      Array.from({ length: 4 }, (_, index) => ({
        id: `orb-${index}`,
        duration: 5 + index,
        delay: index * 0.6,
        offset: 20 + index * 12,
      })),
    []
  );

  useEffect(() => {
    setProgress(0);
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        const increment = 200 / phase.duration;
        const nextValue = prev + increment;
        return nextValue >= 1 ? 1 : nextValue;
      });
    }, 200);

    const phaseTimer = setTimeout(() => {
      setPhaseIndex((prev) => (prev + 1) % breathPhases.length);
      setPulseKey((prev) => prev + 1);
    }, phase.duration);

    return () => {
      clearInterval(progressInterval);
      clearTimeout(phaseTimer);
    };
  }, [phase.duration]);

  return (
    <div className={`bg-[#FDFCF8] rounded-3xl border border-[#F3F0E6] p-6 shadow-soft flex flex-col gap-6 ${className}`}>
      <div>
        <p className="uppercase tracking-[0.3em] text-xs text-[#6D6875]/70">Breathing Exercise</p>
        <h2 className="text-2xl text-[#2F3E46] font-semibold">4-7-8 Rhythm</h2>
        <p className="text-sm text-[#2F3E46]/70 mt-1">Follow the circle as it expands and contracts.</p>
      </div>
      <div className="flex flex-col gap-8 lg:flex-row lg:gap-10">
        <div className="flex-1 flex items-center justify-center py-8">
          <div className="relative w-full max-w-[260px] sm:max-w-[300px] md:max-w-[320px] aspect-square">
            <motion.div
              className="absolute inset-0 rounded-full"
              style={{
                background: `radial-gradient(circle, ${balloonTint}40 0%, ${balloonTint}20 50%, transparent 70%)`,
                filter: 'blur(50px)',
              }}
              animate={{ 
                scale: Math.min(balloonScale, 1.02),
                opacity: haloOpacity
              }}
              transition={{ duration: phase.duration / 1000, ease: [0.4, 0.0, 0.2, 1] }}
            />
            <motion.div
              className="absolute inset-0 rounded-full"
              style={{
                background: `radial-gradient(circle, ${balloonTint}25 0%, ${balloonTint}10 60%, transparent 80%)`,
                filter: 'blur(30px)',
              }}
              animate={{ 
                scale: Math.min(balloonScale * 0.95, 0.98),
                opacity: haloOpacity * 1.2
              }}
              transition={{ duration: phase.duration / 1000, ease: [0.4, 0.0, 0.2, 1] }}
            />
            <motion.div
              className="absolute inset-0 rounded-full border-[3px]"
              style={{
                background: `radial-gradient(circle at 30% 30%, rgba(255,255,255,0.98) 0%, rgba(255,255,255,0.92) 40%, ${balloonTint}15 100%)`,
                borderColor: balloonTint,
                boxShadow: `${balloonGlow}, inset 0 2px 20px rgba(255,255,255,0.8)`,
              }}
              animate={{ scale: Math.min(balloonScale, 1.0) }}
              transition={{ duration: phase.duration / 1000, ease: [0.4, 0.0, 0.2, 1] }}
            />
            {floatingOrbs.map((orb, index) => {
              const angle = (index * 360) / floatingOrbs.length;
              const radius = 42;
              return (
                <motion.div
                  key={orb.id}
                  className="absolute w-2 h-2 rounded-full"
                  style={{
                    left: '50%',
                    top: '50%',
                    marginLeft: '-4px',
                    marginTop: '-4px',
                    background: balloonTint,
                    boxShadow: `0 0 8px ${balloonTint}, 0 0 16px ${balloonTint}80`,
                  }}
                  animate={{
                    x: `${Math.cos((angle * Math.PI) / 180) * radius}%`,
                    y: `${Math.sin((angle * Math.PI) / 180) * radius}%`,
                    scale: [1, 1.5, 1],
                    opacity: [0.5, 1, 0.5],
                  }}
                  transition={{ duration: orb.duration, repeat: Infinity, ease: 'easeInOut', delay: orb.delay }}
                />
              );
            })}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center z-10">
              <motion.p
                key={`${phase.label}-label`}
                className="text-sm uppercase tracking-[0.4em] text-[#6D6875] mb-2"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.6, ease: [0.4, 0.0, 0.2, 1] }}
              >
                {phase.label}
              </motion.p>
              <motion.p
                key={`${phase.label}-timer`}
                className="text-6xl font-bold text-[#2F3E46]"
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85 }}
                transition={{ duration: 0.6, ease: [0.4, 0.0, 0.2, 1] }}
              >
                {Math.max(0, Math.ceil((phase.duration / 1000) * (1 - progress)))}
              </motion.p>
              <p className="text-xs text-[#6D6875] tracking-wider mt-1">seconds</p>
            </div>
          </div>
        </div>
        <div className="flex-1 space-y-4">
          <div className="space-y-3">
            {breathPhases.map((step, index) => (
              <motion.div
                key={step.label}
                animate={{
                  backgroundColor: index === phaseIndex ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.5)',
                  borderColor: index === phaseIndex ? phaseColor : 'rgba(226,225,220,0.6)',
                  scale: index === phaseIndex ? 1.02 : 1,
                  boxShadow: index === phaseIndex ? `0 8px 24px ${phaseColor}20` : '0 2px 8px rgba(0,0,0,0.04)'
                }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className="rounded-2xl px-5 py-4 border text-[#2F3E46]"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-base font-semibold">{step.label}</span>
                  <span className="text-sm text-[#6D6875] font-medium">{Math.round(step.duration / 1000)}s</span>
                </div>
                <p className="text-sm leading-relaxed text-[#2F3E46]/80">{step.mantra}</p>
              </motion.div>
            ))}
          </div>
          <div className="pt-2 pb-1 text-center">
            <p className="text-xs uppercase tracking-[0.3em] text-[#6D6875]/70 mb-1">Up Next</p>
            <p className="text-sm text-[#2F3E46] font-medium">{nextPhase.label} · {Math.round(nextPhase.duration / 1000)} seconds</p>
          </div>
        </div>
      </div>
    </div>
  );
};

const ReflectionJournal = ({ store, updateStore, className = '' }) => {
  const latestEntry = store.journalEntries[0];
  const [entryText, setEntryText] = useState(latestEntry?.content || '');
  const [mood, setMood] = useState(latestEntry?.mood || moods[0].value);
  const draftId = useRef(latestEntry?.id || `draft-${Date.now()}`);
  const activeMood = moods.find((option) => option.value === mood) || moods[0];

  useEffect(() => {
    const handle = setTimeout(() => {
      if (!entryText && !latestEntry) return;
      updateStore((prev) => {
        const filtered = prev.journalEntries.filter((note) => note.id !== draftId.current);
        const nextEntry = {
          id: draftId.current,
          content: entryText,
          mood,
          moodLabel: moods.find((m) => m.value === mood)?.label || mood,
          timestamp: new Date().toISOString(),
        };
        const moodLog = {
          timestamp: nextEntry.timestamp,
          mood: mood,
          moodLabel: nextEntry.moodLabel,
        };
        return {
          ...prev,
          journalEntries: entryText ? [nextEntry, ...filtered] : filtered,
          moodLogs: entryText ? [...prev.moodLogs.slice(-19), moodLog] : prev.moodLogs,
        };
      });
    }, 600);
    return () => clearTimeout(handle);
    // Intentional dependency omission for latestEntry to avoid resetting drafts mid-typing
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entryText, mood, updateStore]);

  return (
    <div className={`bg-[#FDFCF8] rounded-3xl border border-[#F3F0E6] p-6 shadow-soft flex flex-col gap-5 ${className}`}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="uppercase tracking-[0.3em] text-xs text-[#6D6875]/70">Reflection</p>
          <h2 className="text-2xl text-[#2F3E46] font-semibold">How are you really?</h2>
        </div>
        <p className="text-xs text-[#6D6875]/70">Tap a face, leave a tiny note.</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-5">
        {/* Left: pill mood strip + current mood chip */}
        <div className="lg:w-64 flex flex-col gap-2.5">
          <div className="bg-white rounded-full border border-[#ECE7DB] px-4 py-2.5 shadow-soft flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div
                className="w-8 h-8 rounded-2xl flex items-center justify-center text-xl"
                style={{ background: `${activeMood.tone}20` }}
              >
                <span role="img" aria-label={activeMood.label}>{activeMood.emoji}</span>
              </div>
              <div className="flex flex-col leading-tight">
                <span className="text-[0.6rem] uppercase tracking-[0.22em] text-[#6D6875]/70">Today feels</span>
                <span className="text-[0.8rem] font-semibold text-[#2F3E46] leading-snug">{activeMood.label}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-full border border-[#ECE7DB] px-4 py-2 shadow-soft flex items-center justify-center gap-2">
            <div className="flex items-center justify-center gap-2 w-full max-w-[200px]">
              {moods.map((moodChoice) => {
                const isActive = moodChoice.value === mood;
                return (
                  <button
                    key={moodChoice.value}
                    type="button"
                    onClick={() => setMood(moodChoice.value)}
                    className="flex items-center justify-center group w-8 h-8 touch-manipulation"
                    aria-pressed={isActive}
                  >
                    <span
                      className={`w-8 h-8 rounded-2xl flex items-center justify-center text-lg transition transform border border-transparent bg-[#FFFEFB] group-hover:-translate-y-0.5 ${
                        isActive ? 'shadow-soft border-[#84A98C]/60 scale-105' : 'border-[#F3F0E6] opacity-90'
                      }`}
                    >
                      <span role="img" aria-label={moodChoice.label}>{moodChoice.emoji}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: minimalist note area */}
        <div className="flex-1 flex flex-col gap-3">
          <div className="bg-white rounded-3xl border border-[#ECE7DB] shadow-soft p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#6D6875]/80">One small paragraph is enough.</span>
              <span className="text-[0.65rem] text-[#6D6875]/60">
                {entryText.length ? `${Math.min(entryText.length, 240)} / 240` : '0 / 240'}
              </span>
            </div>
            <textarea
              value={entryText}
              onChange={(event) => setEntryText(event.target.value.slice(0, 240))}
              placeholder="Describe one moment, one thought, or one win from today."
              className="min-h-[120px] w-full rounded-2xl p-3 paper-texture bg-[#FFFEFB] text-[#2F3E46] text-sm border border-[#F3F0E6] focus:outline-none focus:ring-2 focus:ring-[#84A98C]/40 leading-relaxed resize-none"
            />
          </div>
          <p className="text-xs text-[#6D6875]/80">Saved automatically. Change the face, change the story.</p>
        </div>
      </div>
    </div>
  );
};

const ZenCanvas = ({ store, updateStore, className = '' }) => {
  const canvasRef = useRef(null);
  const [brush, setBrush] = useState(brushPalette[0].color);
  const [isDrawing, setIsDrawing] = useState(false);

  const getContext = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    return canvas.getContext('2d');
  }, []);

  const pointerPosition = (event) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const point = event.touches ? event.touches[0] : event;
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (point.clientX - rect.left) * scaleX,
      y: (point.clientY - rect.top) * scaleY,
    };
  };

  useEffect(() => {
    const context = getContext();
    if (!context) return;
    context.lineJoin = 'round';
    context.lineCap = 'round';
    context.lineWidth = brush === 'erase' ? 18 : 6;
  }, [brush, getContext]);

  const startDrawing = (event) => {
    event.preventDefault();
    setIsDrawing(true);
    const context = getContext();
    if (!context) return;
    context.beginPath();
    const { x, y } = pointerPosition(event);
    context.moveTo(x, y);
  };

  const draw = (event) => {
    if (!isDrawing) return;
    event.preventDefault();
    const context = getContext();
    if (!context) return;
    context.strokeStyle = brush === 'erase' ? '#FFFEFB' : brush;
    context.lineWidth = brush === 'erase' ? 20 : 6;
    const { x, y } = pointerPosition(event);
    context.lineTo(x, y);
    context.stroke();
  };

  const stopDrawing = (event) => {
    if (event) {
      event.preventDefault();
    }
    if (!isDrawing) return;
    getContext()?.closePath();
    setIsDrawing(false);
  };

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const context = getContext();
    if (!canvas || !context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#FFFEFB';
    context.fillRect(0, 0, canvas.width, canvas.height);
  }, [getContext]);

  useEffect(() => {
    clearCanvas();
  }, [clearCanvas]);

  const saveDrawing = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const data = canvas.toDataURL('image/png');
    updateStore((prev) => ({
      ...prev,
      drawings: [data, ...prev.drawings].slice(0, 6),
    }));
  };

  const deleteDrawing = (indexToRemove) => {
    updateStore((prev) => ({
      ...prev,
      drawings: prev.drawings.filter((_, index) => index !== indexToRemove),
    }));
  };

  return (
    <div className={`bg-[#FDFCF8] rounded-3xl border border-[#F3F0E6] p-6 shadow-soft flex flex-col gap-4 ${className}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="uppercase tracking-[0.3em] text-xs text-[#6D6875]/70">Zen Doodling</p>
          <h2 className="text-2xl text-[#2F3E46] font-semibold">Draw and relax</h2>
        </div>
        <div className="flex gap-2">
          {brushPalette.map((option) => (
            <button
              key={option.color}
              onClick={() => setBrush(option.color)}
              className={`w-9 h-9 rounded-full border-2 transition ${brush === option.color ? 'border-[#2F3E46]' : 'border-transparent'}`}
              style={{ background: option.color }}
              aria-label={`Select ${option.label} brush`}
            />
          ))}
          <button
            onClick={() => setBrush('erase')}
            className={`w-9 h-9 rounded-full border-2 transition flex items-center justify-center text-[#2F3E46] ${brush === 'erase' ? 'border-[#2F3E46] bg-white' : 'border-[#E7E1D0] bg-white/70'}`}
            aria-label="Select eraser"
          >
            <Eraser size={16} />
          </button>
        </div>
      </div>
      <canvas
        ref={canvasRef}
        width={800}
        height={400}
        className="w-full h-72 rounded-3xl border border-[#E7E1D0] bg-[#FFFEFB]"
        onMouseDown={startDrawing}
        onMouseMove={draw}
        onMouseUp={stopDrawing}
        onMouseLeave={stopDrawing}
        onTouchStart={startDrawing}
        onTouchMove={draw}
        onTouchEnd={stopDrawing}
        onTouchCancel={stopDrawing}
      />
      <div className="flex gap-3 flex-wrap">
        <button
          onClick={saveDrawing}
          className="px-4 py-2 rounded-full bg-[#84A98C] text-white text-sm shadow-soft active:scale-[0.98] transition"
        >
          Save drawing
        </button>
        <button
          onClick={clearCanvas}
          className="px-4 py-2 rounded-full bg-white border border-[#E7E1D0] text-sm text-[#2F3E46] active:scale-[0.98] transition"
        >
          Clear canvas
        </button>
      </div>
      {store.drawings.length > 0 && (
        <div>
          <p className="text-sm text-[#6D6875]/80 mb-3">Recent sketches</p>
          <div className="grid grid-cols-3 gap-3">
            {store.drawings.map((dataUrl, index) => (
              <div key={`${dataUrl}-${index}`} className="relative group rounded-2xl overflow-hidden border border-[#F3F0E6]">
                <img src={dataUrl} alt="Saved zen doodle" className="w-full h-full object-cover" />
                <button
                  onClick={() => deleteDrawing(index)}
                  className="absolute top-2 right-2 bg-[#2F3E46]/80 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition"
                  aria-label="Delete drawing"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const NeuroNuggets = ({ className = '' }) => {
  const refreshDelay = useRef(null);
  const [notes, setNotes] = useState(() => pickRandomEntries(brainNotes, 6));
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  const refreshNotes = useCallback(() => {
    if (refreshDelay.current) {
      clearTimeout(refreshDelay.current);
    }
    setIsRefreshing(true);
    refreshDelay.current = setTimeout(() => {
      setNotes(pickRandomEntries(brainNotes, 6));
      setLastUpdated(Date.now());
      setIsRefreshing(false);
      refreshDelay.current = null;
    }, 420);
  }, []);

  useEffect(() => {
    refreshNotes();
    return () => {
      if (refreshDelay.current) {
        clearTimeout(refreshDelay.current);
      }
    };
  }, [refreshNotes]);

  return (
    <div className={`bg-[#FDFCF8] rounded-3xl border border-[#F3F0E6] p-6 shadow-soft flex flex-col gap-6 ${className}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="uppercase tracking-[0.3em] text-xs text-[#6D6875]/70">Insight Library</p>
          <h2 className="text-2xl text-[#2F3E46] font-semibold">Brain notes feed</h2>
          <p className="text-sm text-[#2F3E46]/70">Only notes and quotes on the brain, neuroscience, and mental health. Refresh to shuffle the sources.</p>
        </div>
        <div className="flex flex-col gap-1 items-start sm:items-end">
          <button
            type="button"
            onClick={refreshNotes}
            disabled={isRefreshing}
            className={`px-4 py-2 rounded-full border text-sm transition ${
              isRefreshing ? 'bg-white/60 border-[#E7E1D0] text-[#6D6875]/70 cursor-wait' : 'bg-white border-[#E7E1D0] text-[#2F3E46] hover:border-[#84A98C]'
            }`}
          >
            {isRefreshing ? 'Refreshing…' : 'Refresh voices'}
          </button>
          <span className="text-xs text-[#6D6875]/70">
            {lastUpdated ? `Updated ${relativeTimeFromNow(lastUpdated)}` : 'Auto-refreshes on load'}
          </span>
        </div>
      </div>

      <div className="grid gap-3">
        {notes.map((entry) => (
          <div key={entry.id} className="rounded-2xl border border-[#E7E1D0] bg-white px-4 py-3 flex flex-col gap-2">
            <div className="flex items-center justify-between text-[0.65rem] uppercase tracking-[0.3em] text-[#6D6875]/80">
              <span>{entry.category}</span>
              <span className="truncate max-w-[40%] text-right">{entry.source}</span>
            </div>
            <p className={`text-sm text-[#2F3E46] leading-relaxed ${entry.category === 'Quote' ? 'italic' : ''}`}>{entry.text}</p>
          </div>
        ))}
      </div>

      <p className="text-xs text-[#6D6875]/70">
        A new mix loads every refresh, blending lab findings, therapists, and authors so the feed always feels alive.
      </p>
    </div>
  );
};

const NavigationSuite = ({ oneThing, setOneThing, updateStore, secondsLeft, setSecondsLeft, className = '' }) => {
  const baseDuration = 25 * 60;
  const [isRunning, setIsRunning] = useState(false);
  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    let ticker;
    if (isRunning) {
      ticker = setInterval(() => {
        setSecondsLeft((previous) => {
          if (previous <= 1) {
            setIsRunning(false);
            return baseDuration;
          }
          return previous - 1;
        });
      }, 1000);
    }
    return () => clearInterval(ticker);
  }, [isRunning, setSecondsLeft, baseDuration]);

  const toggleTimer = () => setIsRunning((state) => !state);
  const resetTimer = () => {
    setIsRunning(false);
    setSecondsLeft(baseDuration);
  };

  const addOneThing = () => {
    if (!inputValue.trim() || oneThing) return;
    const nextTask = inputValue.trim();
    setOneThing(nextTask);
    updateStore((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, oneThing: nextTask },
    }));
    setInputValue('');
  };

  const clearOneThing = () => {
    setOneThing('');
    updateStore((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, oneThing: '' },
    }));
  };

  return (
    <div className={`bg-[#FDFCF8] rounded-3xl border border-[#F3F0E6] p-6 shadow-soft flex flex-col gap-6 ${className}`}>
      <div>
        <p className="uppercase tracking-[0.3em] text-xs text-[#6D6875]/70">Navigation</p>
        <h2 className="text-2xl text-[#2F3E46] font-semibold">Executive calm tools</h2>
      </div>
      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1 bg-white rounded-3xl border border-[#E7E1D0] p-4">
          <div className="flex items-center gap-2 text-[#6D6875]/80 mb-4">
            <Timer size={18} />
            Soft Pomodoro
          </div>
          <div className="text-5xl text-[#2F3E46] font-semibold tracking-widest text-center">{formatTime(secondsLeft)}</div>
          <div className="flex gap-3 mt-5">
            <button onClick={toggleTimer} className="flex-1 px-4 py-2 rounded-full bg-[#84A98C] text-white text-sm shadow-soft active:scale-[0.98] transition">
              {isRunning ? 'Pause' : 'Start'}
            </button>
            <button onClick={resetTimer} className="flex-1 px-4 py-2 rounded-full bg-white border border-[#E7E1D0] text-sm text-[#2F3E46] active:scale-[0.98] transition">
              Reset
            </button>
          </div>
        </div>
        <div className="flex-1 bg-white rounded-3xl border border-[#E7E1D0] p-4 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-[#6D6875]/80">
            <CheckCircle2 size={18} />
            One Thing List
          </div>
          {oneThing ? (
            <div className="bg-[#F3F0E6] rounded-2xl p-4 flex items-center justify-between text-[#2F3E46]">
              <span>{oneThing}</span>
              <button onClick={clearOneThing} className="text-sm text-[#6D6875] underline-offset-2 hover:underline">
                Complete
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <input
                value={inputValue}
                onChange={(event) => setInputValue(event.target.value)}
                placeholder="Name one gentle target"
                className="flex-1 rounded-2xl border border-[#E7E1D0] px-4 py-2 text-sm bg-[#FFFEFB] text-[#2F3E46] focus:outline-none"
              />
              <button
                onClick={addOneThing}
                disabled={!inputValue.trim()}
                className="px-4 py-2 rounded-2xl bg-[#84A98C] text-white text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Set
              </button>
            </div>
          )}
          <p className="text-xs text-[#6D6875]/70">Only one task lives here to guard your attention.</p>
        </div>
      </div>
    </div>
  );
};

const LofiRadio = ({ className = '', radioStationId, setRadioStationId, isRadioPlaying, setIsRadioPlaying }) => {
  const [currentStation, setCurrentStation] = useState(() => lofiStations.find((s) => s.id === radioStationId) || lofiStations[0]);
  const [isPlaying, setIsPlaying] = useState(isRadioPlaying);
  const [volume, setVolume] = useState(0.5);
  const [audioLevel, setAudioLevel] = useState(0);
  const audioRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const animationFrameRef = useRef(null);
  const [barHeights, setBarHeights] = useState(() => Array.from({ length: 24 }, () => 18));

  useEffect(() => {
    if (!audioRef.current) return;
    
    if (!audioContextRef.current) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      audioContextRef.current = new AudioContext();
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;
      const source = audioContextRef.current.createMediaElementSource(audioRef.current);
      source.connect(analyserRef.current);
      analyserRef.current.connect(audioContextRef.current.destination);
    }

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);

    const updateLevel = () => {
      if (!analyserRef.current) return;
      analyserRef.current.getByteFrequencyData(dataArray);

      const sliceSize = Math.floor(dataArray.length / 24) || 1;
      const nextHeights = [];
      for (let index = 0; index < 24; index += 1) {
        const start = index * sliceSize;
        const end = Math.min(start + sliceSize, dataArray.length);
        let sum = 0;
        for (let i = start; i < end; i += 1) sum += dataArray[i];
        const avg = sum / Math.max(end - start, 1);
        const normalized = avg / 255;
        const minHeight = 10;
        const maxHeight = 90;
        nextHeights.push(minHeight + normalized * (maxHeight - minHeight));
      }

      setBarHeights((previous) =>
        previous.map((value, index) => {
          const target = nextHeights[index] || 10;
          const blend = 0.35; // smoothing factor
          return value * (1 - blend) + target * blend;
        })
      );

      const average = dataArray.reduce((sum, value) => sum + value, 0) / dataArray.length;
      setAudioLevel(average / 255);
      animationFrameRef.current = requestAnimationFrame(updateLevel);
    };

    if (isPlaying) {
      updateLevel();
    } else {
      setBarHeights((previous) => previous.map(() => 12));
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
      setIsRadioPlaying(false);
    } else {
      if (audioContextRef.current?.state === 'suspended') {
        audioContextRef.current.resume();
      }
      audioRef.current.play();
      setIsPlaying(true);
      setIsRadioPlaying(true);
    }
  };

  const selectStation = (station) => {
    const wasPlaying = isPlaying;
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setCurrentStation(station);
    setRadioStationId(station.id);
    setIsPlaying(false);
    
    setTimeout(() => {
      if (wasPlaying && audioRef.current) {
        audioRef.current.play();
        setIsPlaying(true);
      }
    }, 100);
  };

  const visualizerBars = useMemo(
    () => Array.from({ length: 24 }, (_, index) => ({ id: index })),
    []
  );

  return (
  <div className={`bg-[#FDFCF8]/90 rounded-3xl border border-[#F3F0E6] p-6 shadow-soft flex flex-col gap-6 backdrop-blur-sm ${className}`}>
    <audio ref={audioRef} src={currentStation.url} crossOrigin="anonymous" preload="none" />
      
      <div>
        <p className="uppercase tracking-[0.3em] text-xs text-[#6D6875]/70">Lofi Radio</p>
        <h2 className="text-2xl text-[#2F3E46] font-semibold">Brain-friendly audio</h2>
        <p className="text-sm text-[#2F3E46]/70 mt-1">Ambient music to help you focus and relax.</p>
      </div>

      <div className="flex-1 flex flex-col gap-6">
        <div className="bg-gradient-to-br from-[#84A98C]/10 via-[#6D6875]/10 to-[#E29578]/10 rounded-3xl p-8 border border-white/50 relative overflow-hidden">
          <motion.div
            className="absolute inset-0 rounded-3xl"
            style={{
              background: `radial-gradient(circle at 50% 50%, ${currentStation.id.includes('lofi') ? '#84A98C' : currentStation.id.includes('ambient') ? '#6D6875' : '#E29578'}20 0%, transparent 70%)`,
              filter: 'blur(40px)',
            }}
            animate={{
              opacity: isPlaying ? [0.3, 0.6, 0.3] : 0.2,
              scale: isPlaying ? [1, 1.1, 1] : 1,
            }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          />
          
          <div className="relative z-10 flex flex-col items-center gap-6">
            <div className="flex items-end justify-center gap-1 h-32">
              {visualizerBars.map((bar, index) => (
                <motion.div
                  key={bar.id}
                  className="w-2 rounded-full"
                  style={{
                    background: `linear-gradient(to top, ${currentStation.id.includes('lofi') ? '#84A98C' : currentStation.id.includes('ambient') ? '#6D6875' : '#E29578'}, ${currentStation.id.includes('lofi') ? '#84A98C' : currentStation.id.includes('ambient') ? '#6D6875' : '#E29578'}60)`,
                    boxShadow: `0 0 8px ${currentStation.id.includes('lofi') ? '#84A98C' : currentStation.id.includes('ambient') ? '#6D6875' : '#E29578'}40`,
                  }}
                  animate={{
                    height: isPlaying ? barHeights[index] ?? 18 : 12,
                    opacity: isPlaying ? 0.9 : 0.25,
                  }}
                  transition={{
                    duration: 0.18,
                    ease: 'linear',
                  }}
                />
              ))}
            </div>

            <div className="text-center">
              <h3 className="text-2xl font-semibold text-[#2F3E46] mb-1">{currentStation.name}</h3>
              <p className="text-sm text-[#6D6875]">{currentStation.genre}</p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={togglePlay}
                className="px-8 py-3 rounded-full bg-[#2F3E46] text-white font-medium shadow-lg hover:shadow-xl active:scale-95 transition-all"
              >
                {isPlaying ? 'Pause' : 'Play'}
              </button>
            </div>

            <div className="w-full max-w-xs">
              <div className="flex items-center gap-3">
                <span className="text-xs text-[#6D6875]">Volume</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={volume * 100}
                  onChange={(e) => setVolume(e.target.value / 100)}
                  className="flex-1 h-2 rounded-full appearance-none bg-[#F3F0E6] cursor-pointer"
                  style={{
                    background: `linear-gradient(to right, #84A98C 0%, #84A98C ${volume * 100}%, #F3F0E6 ${volume * 100}%, #F3F0E6 100%)`,
                  }}
                />
                <span className="text-xs text-[#6D6875] w-8 text-right">{Math.round(volume * 100)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Station list removed – single Ambient Rain stream is always active */}
      </div>
    </div>
  );
};

// Single ambient / brain music stream.
// Remote services can still change, but this keeps the UI simple.
const lofiStations = [
  {
    id: 'ambient-1',
    name: 'Ambient',
    url: 'https://radio.stereoscenic.com/asp-s_128',
    genre: 'Ambient / Brain Music',
  },
];

const dockSections = [
  { id: 'breath', label: 'Breath', icon: Wind, caption: '4·7·8 ritual' },
  { id: 'reflection', label: 'Reflection', icon: NotebookPen, caption: 'Journal & moods' },
  { id: 'art', label: 'Art', icon: Palette, caption: 'Zen doodles' },
  { id: 'insight', label: 'Insight', icon: Brain, caption: 'Notes & quotes' },
  { id: 'navigation', label: 'Navigation', icon: Compass, caption: 'Focus tools' },
];

const SectionDisplay = ({ section, store, updateStore, oneThing, setOneThing, secondsLeft, setSecondsLeft, radioStationId, setRadioStationId, isRadioPlaying, setIsRadioPlaying }) => {
  switch (section) {
    case 'breath':
      return <BreathingGuide className="h-full" />;
    case 'reflection':
      return <ReflectionJournal className="h-full overflow-auto" store={store} updateStore={updateStore} />;
    case 'art':
      return <ZenCanvas className="h-full overflow-auto" store={store} updateStore={updateStore} />;
    case 'insight':
      return <NeuroNuggets className="h-full overflow-auto" />;
    case 'navigation':
      return (
        <NavigationSuite
          className="h-full overflow-auto"
          oneThing={oneThing}
          setOneThing={setOneThing}
          updateStore={updateStore}
          secondsLeft={secondsLeft}
          setSecondsLeft={setSecondsLeft}
        />
      );
    default:
      return null;
  }
};

const GentleToast = ({ message, onDismiss }) => {
  if (!message) return null;
  return (
    <div className="fixed bottom-6 right-6 bg-[#2F3E46] text-white px-4 py-3 rounded-2xl shadow-soft flex items-center gap-3" role="status">
      <Sparkles size={16} className="text-[#E29578]" />
      <span className="text-sm">{message}</span>
      <button onClick={onDismiss} className="text-xs opacity-70 hover:opacity-100">Close</button>
    </div>
  );
};

export default function BrainfulApp() {
  const { store, updateStore, toastMessage, dismissToast } = useBrainfulStore();
  const [activeSection, setActiveSection] = useState('breath');
  const [secondsLeft, setSecondsLeft] = useState(store.preferences?.pomodoroSeconds || 25 * 60);
  const [oneThing, setOneThing] = useState(store.preferences?.oneThing || '');
  const [isDockOpen, setIsDockOpen] = useState(false);
  const [radioStationId, setRadioStationId] = useState(lofiStations[0].id);
  const [isRadioPlaying, setIsRadioPlaying] = useState(false);
  const [isRadioVisible, setIsRadioVisible] = useState(false);

  useEffect(() => {
    updateStore((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, pomodoroSeconds: secondsLeft },
    }));
  }, [secondsLeft, updateStore]);

  const pomodoroProgress = useMemo(() => 1 - secondsLeft / (25 * 60), [secondsLeft]);

  useEffect(() => {
    setOneThing(store.preferences?.oneThing || '');
  }, [store.preferences?.oneThing]);

  useEffect(() => {
    const handleResize = () => {
      if (typeof window === 'undefined') return;
      setIsDockOpen(window.innerWidth >= 1024);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const selectSection = (sectionId) => {
    setActiveSection(sectionId);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setIsDockOpen(false);
    }
  };

  return (
	<div className="relative min-h-screen bg-[#F3F0E6] text-[#2F3E46] font-sans overflow-hidden">
      <GlobalStyles />
      <BackgroundBloom />
      <VistaWaves />
      {/* Global ambient gradient that responds to radio state, kept light */}
      <motion.div
      className="pointer-events-none fixed inset-0 -z-10"
      initial={false}
      animate={{
        opacity: isRadioPlaying ? 0.55 : 0.3,
        scale: isRadioPlaying ? 1.04 : 1,
      }}
      transition={{ duration: 2, ease: 'easeInOut' }}
      style={{
        background:
        radioStationId.includes('ambient')
          ? 'radial-gradient(circle at 10% 0%, #D1FAE5 0%, transparent 40%), radial-gradient(circle at 90% 100%, #BFDBFE 0%, transparent 45%), radial-gradient(circle at 50% 50%, #E5E7EB 0%, transparent 55%)'
          : 'radial-gradient(circle at 0% 0%, #84A98C 0%, transparent 45%), radial-gradient(circle at 100% 100%, #E29578 0%, transparent 45%), radial-gradient(circle at 50% 50%, #F5F3FF 0%, transparent 55%)',
        filter: 'blur(8px)',
      }}
      />
      <div className="relative max-w-6xl mx-auto px-4 py-6 lg:py-10 lg:px-10 lg:ml-[320px] flex flex-col gap-8 pb-32" style={{ animation: 'fadeInSoft 500ms ease' }}>
        <SanctuarySummary store={store} pomodoroProgress={pomodoroProgress} oneThing={oneThing} />
        <div className="glass-panel rounded-[32px] p-6 lg:p-10 shadow-soft flex flex-col gap-8 min-h-[580px]">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <p className="uppercase tracking-[0.35em] text-xs text-[#6D6875]/70 mb-2">B.R.A.I.N. Console</p>
              <h2 className="text-3xl lg:text-4xl font-semibold text-[#2F3E46] mb-1">{dockSections.find((item) => item.id === activeSection)?.label}</h2>
              <p className="text-base text-[#2F3E46]/70">{dockSections.find((item) => item.id === activeSection)?.caption}</p>
            </div>
          </div>
          <div className="flex-1 min-h-[420px]">
            <div key={activeSection} className="h-full" style={{ animation: 'fadeInSoft 400ms ease' }}>
              <SectionDisplay
                section={activeSection}
                store={store}
                updateStore={updateStore}
                oneThing={oneThing}
                setOneThing={setOneThing}
                secondsLeft={secondsLeft}
                setSecondsLeft={setSecondsLeft}
                radioStationId={radioStationId}
                setRadioStationId={setRadioStationId}
                isRadioPlaying={isRadioPlaying}
                setIsRadioPlaying={setIsRadioPlaying}
              />
            </div>
          </div>
        </div>
      </div>
      {isDockOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          className="lg:hidden fixed inset-0 bg-[#2F3E46]/30 backdrop-blur-sm z-30"
          onClick={() => setIsDockOpen(false)}
        />
      )}
      <button
        type="button"
        aria-label={isDockOpen ? 'Hide panels' : 'Open panels'}
        className="lg:hidden fixed top-4 left-4 z-40 glass-panel rounded-full shadow-soft p-3 text-[#2F3E46] border border-white/70 flex items-center justify-center"
        onClick={() => setIsDockOpen((prev) => !prev)}
      >
        {isDockOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
      </button>
      <nav
        className={`fixed z-40 top-0 left-0 h-full w-72 glass-panel shadow-soft px-5 py-8 border border-white/70 flex flex-col gap-6 transition-all duration-300 ${
          isDockOpen ? 'translate-x-0 opacity-100' : '-translate-x-full opacity-0 pointer-events-none'
        } lg:translate-x-0 lg:opacity-100 lg:pointer-events-auto lg:border-r lg:border-white/70 lg:shadow-none lg:rounded-none`}
      >
    <div className="flex items-center gap-2">
      <div className="w-8 h-8 rounded-2xl bg-gradient-to-tr from-[#84A98C] via-[#E29578] to-[#6D6875] shadow-soft flex items-center justify-center">
      <span className="text-xs font-semibold text-white tracking-[0.18em]">BF</span>
      </div>
      <div className="flex flex-col leading-tight">
      <span className="text-lg font-semibold text-[#2F3E46] tracking-wide">Brainfull</span>
      <span className="text-[0.65rem] uppercase tracking-[0.2em] text-[#6D6875]/80">Calm Console</span>
      </div>
    </div>
        <div className="flex flex-col gap-2 overflow-y-auto pr-1">
          {dockSections.map((section) => {
            const Icon = section.icon;
            const isActive = activeSection === section.id;
            return (
              <button
                key={section.id}
                onClick={() => selectSection(section.id)}
                className={`flex items-center gap-3 px-3 py-3 rounded-2xl text-left transition ${
                  isActive ? 'bg-[#84A98C] text-white shadow-soft' : 'text-[#2F3E46]/80 hover:text-[#2F3E46] hover:bg-white/60'
                }`}
              >
                <Icon size={20} />
                <div className="flex flex-col leading-snug">
                  <span className="text-sm font-semibold">{section.label}</span>
                  <span className="text-[0.65rem] uppercase tracking-[0.25em]">{section.caption}</span>
                </div>
              </button>
            );
          })}
        </div>
      </nav>
      <GentleToast message={toastMessage} onDismiss={dismissToast} />
      {/* Floating radio widget that stays available across the app */}
      <div className="fixed bottom-4 right-4 z-40 w-auto px-4 sm:px-6 pointer-events-none">
        <div className="flex justify-end pointer-events-none">
          <div className="flex items-end gap-2 sm:gap-3 pointer-events-auto">
            {/* Chat-style audio icon toggle (mobile + desktop) */}
            <button
              type="button"
              className="glass-panel rounded-full shadow-soft px-3 py-2 text-[#2F3E46] border border-white/80 bg-white/95 backdrop-blur flex items-center gap-2 hover:shadow-md transition"
              onClick={() => setIsRadioVisible((prev) => !prev)}
              aria-label={isRadioVisible ? 'Hide radio player' : 'Show radio player'}
              style={{ pointerEvents: 'auto' }}
            >
              <span className="inline-block w-4 h-4 rounded-full bg-gradient-to-tr from-[#84A98C] via-[#E29578] to-[#6D6875]" />
              <span className="hidden sm:inline text-xs font-medium tracking-wide">Ambient Radio</span>
            </button>
            {/* Actual player: slides in/out like a chat panel */}
            <div
              className={`max-w-xs transition-all duration-200 ease-out
              ${isRadioVisible ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-2 pointer-events-none'}`}
            >
              <LofiRadio
                className="shadow-xl border border-white/80"
                radioStationId={radioStationId}
                setRadioStationId={setRadioStationId}
                isRadioPlaying={isRadioPlaying}
                setIsRadioPlaying={setIsRadioPlaying}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
