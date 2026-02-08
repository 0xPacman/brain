import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Wind, NotebookPen, Palette, Brain, Compass, BarChart3,
  Settings, Sparkles, PanelLeftOpen, PanelLeftClose, Music, Pause,
} from 'lucide-react';

import { useBrainfulStore } from './hooks/useBrainfulStore';
import { useTheme } from './hooks/useTheme';
import { dockSections, lofiStations, radioGenres } from './data/constants';

import BreathingGuide from './components/BreathingGuide';
import ReflectionJournal from './components/ReflectionJournal';
import ZenCanvas from './components/ZenCanvas';
import NeuroNuggets from './components/NeuroNuggets';
import NavigationSuite from './components/NavigationSuite';
import MoodAnalytics from './components/MoodAnalytics';
import SettingsPanel from './components/SettingsPanel';
import LofiRadio from './components/LofiRadio';

/* ── Icon map for dock sections ────────────────────────────────────────────── */
const iconMap = {
  breath: Wind,
  reflection: NotebookPen,
  art: Palette,
  insight: Brain,
  navigation: Compass,
  analytics: BarChart3,
};

/* ── Background visuals ───────────────────────────────────────────────────── */
const BackgroundBloom = () => (
  <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden -z-20">
    <div
      className="absolute -top-32 -left-32 w-[32rem] h-[32rem] rounded-full blur-[160px] opacity-30"
      style={{ background: 'var(--primary)', animation: 'bloomDrift 32s ease-in-out infinite alternate' }}
    />
    <div
      className="absolute bottom-0 right-[-8rem] w-[28rem] h-[28rem] rounded-full blur-[180px] opacity-25"
      style={{ background: 'var(--accent)', animation: 'bloomDrift 40s ease-in-out infinite alternate-reverse' }}
    />
    <div
      className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[40rem] h-[40rem] rounded-full blur-[200px] opacity-15"
      style={{ background: 'var(--primary)' }}
    />
  </div>
);

/* ── Sanctuary summary header ─────────────────────────────────────────────── */
const SanctuarySummary = ({ store, pomodoroProgress, oneThing }) => {
  const lastMood = store.moodLogs[store.moodLogs.length - 1];
  const lastJournal = store.journalEntries[0];

  const stats = [
    {
      heading: 'Mood',
      detail: lastMood ? `${lastMood.moodLabel} · ${new Date(lastMood.timestamp).toLocaleDateString()}` : 'No check-in yet',
      color: 'var(--primary)',
    },
    {
      heading: 'Journal',
      detail: lastJournal
        ? `${lastJournal.content.slice(0, 48)}${lastJournal.content.length > 48 ? '…' : ''}`
        : 'Start a note when ready',
      color: 'var(--accent)',
    },
    {
      heading: 'Focus Goal',
      detail: oneThing || 'Set your one thing',
      color: '#D4A843',
    },
    {
      heading: 'Focus Cycle',
      detail: `${(pomodoroProgress * 100).toFixed(0)}%`,
      progress: pomodoroProgress,
      color: 'var(--primary)',
    },
  ];

  return (
    <section className="glass-card rounded-3xl p-6 lg:p-8 animate-fade-in">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div className="flex-1 lg:max-w-lg">
          <p className="section-label mb-3">Sanctuary</p>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold leading-tight mb-3" style={{ color: 'var(--text)' }}>
            A quiet space for your mind to breathe, reflect, and rest.
          </h1>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Take a moment for yourself. Notice how you feel and move at an easy pace.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 flex-1 lg:max-w-md">
          {stats.map((card) => (
            <div
              key={card.heading}
              className="rounded-2xl p-4 border transition-shadow hover:shadow-md"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border-light)',
              }}
            >
              <p className="section-label mb-2" style={{ fontSize: '0.6rem' }}>{card.heading}</p>
              {card.progress !== undefined ? (
                <div>
                  <div className="text-2xl font-semibold mb-2" style={{ color: 'var(--text)' }}>
                    {card.detail}
                  </div>
                  <div className="w-full rounded-full h-2" style={{ background: 'var(--border-light)' }}>
                    <motion.div
                      className="h-2 rounded-full"
                      style={{ background: card.color }}
                      initial={{ width: 0 }}
                      animate={{ width: `${card.progress * 100}%` }}
                      transition={{ duration: 0.5 }}
                    />
                  </div>
                </div>
              ) : (
                <p className="text-sm leading-relaxed line-clamp-2" style={{ color: 'var(--text)' }}>{card.detail}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

/* ── Section Display ──────────────────────────────────────────────────────── */
const SectionDisplay = ({
  section, store, updateStore,
  oneThing, setOneThing, secondsLeft, setSecondsLeft,
  theme, themePref, setTheme, exportData, importData, clearAllData,
}) => {
  const common = { store, updateStore, className: 'h-full' };
  switch (section) {
    case 'breath': return <BreathingGuide {...common} />;
    case 'reflection': return <ReflectionJournal {...common} />;
    case 'art': return <ZenCanvas {...common} />;
    case 'insight': return <NeuroNuggets {...common} />;
    case 'navigation':
      return (
        <NavigationSuite
          {...common}
          oneThing={oneThing}
          setOneThing={setOneThing}
          secondsLeft={secondsLeft}
          setSecondsLeft={setSecondsLeft}
        />
      );
    case 'analytics': return <MoodAnalytics className="h-full" store={store} />;
    case 'settings':
      return (
        <SettingsPanel
          className="h-full"
          theme={theme}
          themePref={themePref}
          setTheme={setTheme}
          store={store}
          exportData={exportData}
          importData={importData}
          clearAllData={clearAllData}
        />
      );
    default: return null;
  }
};

/* ── Toast ────────────────────────────────────────────────────────────────── */
const GentleToast = ({ message, onDismiss }) => {
  if (!message) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.95 }}
      className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 rounded-2xl px-4 py-3 shadow-lg flex items-center gap-3"
      style={{ background: 'var(--text)', color: 'var(--bg)' }}
      role="status"
    >
      <Sparkles size={16} style={{ color: 'var(--accent)' }} />
      <span className="text-sm">{message}</span>
      <button onClick={onDismiss} className="text-xs opacity-70 hover:opacity-100 ml-2">Close</button>
    </motion.div>
  );
};

/* ── Main App ─────────────────────────────────────────────────────────────── */
export default function BrainfulApp() {
  const { store, updateStore, toastMessage, dismissToast, exportData, importData, clearAllData } = useBrainfulStore();
  const { theme, themePref, setTheme } = useTheme(store.preferences?.theme || 'system');

  const [activeSection, setActiveSection] = useState('breath');
  const [secondsLeft, setSecondsLeft] = useState(store.preferences?.pomodoroSeconds || 25 * 60);
  const [oneThing, setOneThing] = useState(store.preferences?.oneThing || '');
  const [isDockOpen, setIsDockOpen] = useState(false);
  const [radioStationId, setRadioStationId] = useState(lofiStations[0].id);
  const [isRadioPlaying, setIsRadioPlaying] = useState(false);
  const [isRadioVisible, setIsRadioVisible] = useState(false);
  const audioRef = useRef(null);

  // Persist theme preference
  useEffect(() => {
    if (store.preferences?.theme !== themePref) {
      updateStore(prev => ({
        ...prev,
        preferences: { ...prev.preferences, theme: themePref },
      }));
    }
  }, [themePref]); // eslint-disable-line react-hooks/exhaustive-deps

  // Persist pomodoro
  useEffect(() => {
    updateStore(prev => ({
      ...prev,
      preferences: { ...prev.preferences, pomodoroSeconds: secondsLeft },
    }));
  }, [secondsLeft, updateStore]);

  const pomodoroProgress = useMemo(() => 1 - secondsLeft / (25 * 60), [secondsLeft]);

  useEffect(() => {
    setOneThing(store.preferences?.oneThing || '');
  }, [store.preferences?.oneThing]);

  // Auto-open sidebar on desktop
  useEffect(() => {
    const handleResize = () => {
      setIsDockOpen(window.innerWidth >= 1024);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const selectSection = useCallback((sectionId) => {
    setActiveSection(sectionId);
    if (window.innerWidth < 1024) setIsDockOpen(false);
  }, []);

  const allSections = [...dockSections, { id: 'settings', label: 'Settings', caption: 'Preferences' }];
  const activeInfo = allSections.find(s => s.id === activeSection) || dockSections[0];

  return (
    <div className="relative min-h-screen font-sans overflow-x-hidden" style={{ background: 'var(--bg)', color: 'var(--text)' }}>
      <BackgroundBloom />

      {/* ── Desktop Sidebar ────────────────────────────────────────────────── */}
      {isDockOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          className="lg:hidden fixed inset-0 z-30"
          style={{ background: 'rgba(0,0,0,0.3)', backdropFilter: 'blur(4px)' }}
          onClick={() => setIsDockOpen(false)}
        />
      )}

      <button
        type="button"
        aria-label={isDockOpen ? 'Hide panels' : 'Open panels'}
        className="lg:hidden fixed top-4 left-4 z-40 glass-card rounded-full shadow-soft p-3 flex items-center justify-center"
        style={{ color: 'var(--text)' }}
        onClick={() => setIsDockOpen(prev => !prev)}
      >
        {isDockOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
      </button>

      <nav
        className={`fixed z-40 top-0 left-0 h-full w-72 glass-card shadow-lg px-5 py-8 flex flex-col gap-6 transition-all duration-300
          ${isDockOpen ? 'translate-x-0 opacity-100' : '-translate-x-full opacity-0 pointer-events-none'}
          lg:translate-x-0 lg:opacity-100 lg:pointer-events-auto lg:rounded-none`}
      >
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#84A98C] via-[#E29578] to-[#6D6875] shadow-md flex items-center justify-center">
            <span className="text-xs font-bold text-white tracking-widest">BF</span>
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-lg font-semibold tracking-wide" style={{ color: 'var(--text)' }}>Brainful</span>
            <span className="text-[0.6rem] uppercase tracking-[0.2em]" style={{ color: 'var(--text-secondary)' }}>Calm Console</span>
          </div>
        </div>

        {/* Nav items */}
        <div className="flex flex-col gap-1.5 flex-1 overflow-y-auto pr-1">
          {dockSections.map((section) => {
            const Icon = iconMap[section.id] || Compass;
            const isActive = activeSection === section.id;
            return (
              <button
                key={section.id}
                onClick={() => selectSection(section.id)}
                className={`flex items-center gap-3 px-3 py-3 rounded-2xl text-left transition-all duration-200 group ${
                  isActive ? 'shadow-md' : 'hover:scale-[1.01]'
                }`}
                style={{
                  background: isActive ? 'var(--primary)' : 'transparent',
                  color: isActive ? '#FFFFFF' : 'var(--text)',
                }}
              >
                <Icon size={20} className={!isActive ? 'opacity-60 group-hover:opacity-100 transition-opacity' : ''} />
                <div className="flex flex-col leading-snug">
                  <span className="text-sm font-semibold">{section.label}</span>
                  <span className={`text-[0.6rem] uppercase tracking-[0.2em] ${isActive ? 'opacity-80' : 'opacity-50'}`}>
                    {section.caption}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Bottom: Settings + Theme indicator */}
        <div className="flex flex-col gap-2 pt-2 border-t" style={{ borderColor: 'var(--border-light)' }}>
          <button
            onClick={() => selectSection('settings')}
            className={`flex items-center gap-3 px-3 py-3 rounded-2xl text-left transition-all duration-200 ${
              activeSection === 'settings' ? 'shadow-md' : ''
            }`}
            style={{
              background: activeSection === 'settings' ? 'var(--primary)' : 'transparent',
              color: activeSection === 'settings' ? '#FFFFFF' : 'var(--text)',
            }}
          >
            <Settings size={20} className={activeSection !== 'settings' ? 'opacity-60' : ''} />
            <span className="text-sm font-semibold">Settings</span>
          </button>
          <div className="px-3 py-1">
            <span className="text-[0.6rem] uppercase tracking-[0.2em]" style={{ color: 'var(--text-secondary)' }}>
              {theme === 'dark' ? '🌙 Dark' : '☀️ Light'} mode
            </span>
          </div>
        </div>
      </nav>

      {/* ── Main Content ──────────────────────────────────────────────────── */}
      <div
        className="relative max-w-5xl mx-auto px-4 py-6 lg:py-10 lg:px-8 lg:ml-[300px] flex flex-col gap-6 pb-28 lg:pb-10"
      >
        <SanctuarySummary store={store} pomodoroProgress={pomodoroProgress} oneThing={oneThing} />

        <div className="glass-card rounded-[2rem] p-5 lg:p-8 shadow-soft flex flex-col gap-6 min-h-[520px]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="section-label mb-1">B.R.A.I.N. Console</p>
              <h2 className="text-2xl lg:text-3xl font-semibold" style={{ color: 'var(--text)' }}>
                {activeInfo.label}
              </h2>
              <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                {activeInfo.caption}
              </p>
            </div>
          </div>

          <div className="flex-1 min-h-[400px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSection}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                className="h-full"
              >
                <SectionDisplay
                  section={activeSection}
                  store={store}
                  updateStore={updateStore}
                  oneThing={oneThing}
                  setOneThing={setOneThing}
                  secondsLeft={secondsLeft}
                  setSecondsLeft={setSecondsLeft}
                  theme={theme}
                  themePref={themePref}
                  setTheme={setTheme}
                  exportData={exportData}
                  importData={importData}
                  clearAllData={clearAllData}
                />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* ── Mobile Bottom Navigation ──────────────────────────────────────── */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 glass-card border-t safe-bottom"
        style={{ borderColor: 'var(--border-light)' }}
      >
        <div className="flex items-center justify-around px-2 py-1">
          {dockSections.slice(0, 5).map((section) => {
            const Icon = iconMap[section.id] || Compass;
            const isActive = activeSection === section.id;
            return (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className="flex flex-col items-center justify-center py-2 px-3 rounded-xl transition-all min-w-[48px]"
                style={{
                  color: isActive ? 'var(--primary)' : 'var(--text-secondary)',
                }}
              >
                <Icon size={20} strokeWidth={isActive ? 2.5 : 1.8} />
                <span className="text-[0.55rem] mt-1 font-medium tracking-wider uppercase">
                  {section.label.slice(0, 6)}
                </span>
                {isActive && (
                  <motion.div
                    layoutId="mobile-nav-dot"
                    className="w-1 h-1 rounded-full mt-0.5"
                    style={{ background: 'var(--primary)' }}
                  />
                )}
              </button>
            );
          })}
          {/* More tab for analytics + settings */}
          <button
            onClick={() => {
              const next = activeSection === 'analytics' ? 'settings' : 'analytics';
              setActiveSection(next);
            }}
            className="flex flex-col items-center justify-center py-2 px-3 rounded-xl transition-all min-w-[48px]"
            style={{
              color: ['analytics', 'settings'].includes(activeSection) ? 'var(--primary)' : 'var(--text-secondary)',
            }}
          >
            <BarChart3 size={20} strokeWidth={['analytics', 'settings'].includes(activeSection) ? 2.5 : 1.8} />
            <span className="text-[0.55rem] mt-1 font-medium tracking-wider uppercase">More</span>
            {['analytics', 'settings'].includes(activeSection) && (
              <motion.div
                layoutId="mobile-nav-dot"
                className="w-1 h-1 rounded-full mt-0.5"
                style={{ background: 'var(--primary)' }}
              />
            )}
          </button>
        </div>
      </nav>

      {/* ── Persistent audio element (never unmounts) ──────────────────── */}
      <audio ref={audioRef} crossOrigin="anonymous" preload="none" style={{ display: 'none' }} />

      {/* ── Floating Radio Widget ─────────────────────────────────────────── */}
      <div className="fixed bottom-20 lg:bottom-4 right-4 z-40 pointer-events-none">
        <div className="flex flex-col items-end gap-2 pointer-events-auto">
          <AnimatePresence>
            {isRadioVisible && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="w-72 sm:w-80"
              >
                <LofiRadio
                  className="shadow-xl"
                  radioStationId={radioStationId}
                  setRadioStationId={setRadioStationId}
                  isRadioPlaying={isRadioPlaying}
                  setIsRadioPlaying={setIsRadioPlaying}
                  audioRef={audioRef}
                />
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex items-center gap-1.5">
            {/* Play/Pause quick button — always visible when playing */}
            {isRadioPlaying && (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                type="button"
                className="glass-card rounded-full shadow-md w-9 h-9 flex items-center justify-center hover:shadow-lg transition-shadow"
                style={{ color: 'var(--text)' }}
                onClick={() => {
                  const audio = audioRef.current;
                  if (audio) { audio.pause(); setIsRadioPlaying(false); }
                }}
                aria-label="Pause music"
              >
                <Pause size={14} />
              </motion.button>
            )}

            {/* Toggle panel button */}
            <button
              type="button"
              className="glass-card rounded-full shadow-md px-3 py-2.5 flex items-center gap-2 hover:shadow-lg transition-shadow"
              style={{ color: 'var(--text)' }}
              onClick={() => setIsRadioVisible(prev => !prev)}
              aria-label={isRadioVisible ? 'Hide radio player' : 'Show radio player'}
            >
              <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-[#84A98C] via-[#E29578] to-[#6D6875] flex items-center justify-center">
                <Music size={10} className="text-white" />
              </div>
              <span className="hidden sm:inline text-xs font-medium tracking-wide">
                {isRadioPlaying ? 'Now Playing' : 'Ambient Radio'}
              </span>
              {isRadioPlaying && (
                <span className="flex gap-0.5 items-end h-3">
                  {[0, 1, 2].map(i => (
                    <motion.span
                      key={i}
                      className="w-0.5 rounded-full"
                      style={{ background: 'var(--primary)' }}
                      animate={{ height: [4, 12, 4] }}
                      transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }}
                    />
                  ))}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ── Toast ─────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {toastMessage && <GentleToast message={toastMessage} onDismiss={dismissToast} />}
      </AnimatePresence>
    </div>
  );
}
