import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { NotebookPen, Search, Lightbulb, Heart, Trash2, ChevronRight, Sparkles } from 'lucide-react';
import { moods, journalPrompts, gratitudePrompts } from '../data/constants';
import { uid, formatDate, formatDateFull, isSameDay, pickRandom } from '../utils/helpers';

// ── Constants ────────────────────────────────────────────────────────────────

const MAX_CHARS = 300;
const DEBOUNCE_MS = 600;
const MAX_GRATITUDE_ENTRIES = 30;
const PREVIEW_LENGTH = 80;

const tabs = [
  { id: 'write', label: 'Write', Icon: NotebookPen },
  { id: 'history', label: 'History', Icon: Search },
  { id: 'gratitude', label: 'Gratitude', Icon: Heart },
];

const tabMotion = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -12 },
  transition: { duration: 0.25, ease: 'easeInOut' },
};

// ── Write Tab ────────────────────────────────────────────────────────────────

function WriteTab({ store, updateStore }) {
  const entries = store?.journalEntries ?? [];
  const todayEntry = entries.find((e) => isSameDay(e.timestamp, new Date()));

  const [content, setContent] = useState(() => todayEntry?.content ?? '');
  const [selectedMood, setSelectedMood] = useState(() => {
    if (todayEntry?.mood) return moods.find((m) => m.value === todayEntry.mood) ?? moods[0];
    return moods[0];
  });
  const [prompt, setPrompt] = useState(() => pickRandom(journalPrompts, 1)[0]);
  const [saved, setSaved] = useState(false);

  const debounceRef = useRef(null);
  const savedTimerRef = useRef(null);

  // Sync from store if entry changes externally
  useEffect(() => {
    const entry = (store?.journalEntries ?? []).find((e) => isSameDay(e.timestamp, new Date()));
    if (entry && entry.content !== content) {
      setContent(entry.content);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store?.journalEntries]);

  const saveEntry = useCallback(
    (text, mood) => {
      if (!updateStore || !text.trim()) return;

      updateStore((prev) => {
        const prevEntries = prev.journalEntries ?? [];
        const existingIdx = prevEntries.findIndex((e) => isSameDay(e.timestamp, new Date()));
        const entry = {
          id: existingIdx >= 0 ? prevEntries[existingIdx].id : uid(),
          content: text,
          mood: mood.value,
          moodLabel: mood.label,
          timestamp: existingIdx >= 0 ? prevEntries[existingIdx].timestamp : new Date().toISOString(),
        };

        const nextEntries =
          existingIdx >= 0
            ? prevEntries.map((e, i) => (i === existingIdx ? { ...e, content: text, mood: mood.value, moodLabel: mood.label } : e))
            : [entry, ...prevEntries];

        // Mood log
        const prevMoodLogs = prev.moodLogs ?? [];
        const todayMoodIdx = prevMoodLogs.findIndex((l) => isSameDay(l.timestamp, new Date()));
        const moodLog = { timestamp: new Date().toISOString(), mood: mood.value, moodLabel: mood.label };
        const nextMoodLogs =
          todayMoodIdx >= 0
            ? prevMoodLogs.map((l, i) => (i === todayMoodIdx ? moodLog : l))
            : [moodLog, ...prevMoodLogs];

        return { ...prev, journalEntries: nextEntries, moodLogs: nextMoodLogs };
      });

      setSaved(true);
      clearTimeout(savedTimerRef.current);
      savedTimerRef.current = setTimeout(() => setSaved(false), 1800);
    },
    [updateStore],
  );

  const handleContentChange = useCallback(
    (e) => {
      const text = e.target.value.slice(0, MAX_CHARS);
      setContent(text);
      clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => saveEntry(text, selectedMood), DEBOUNCE_MS);
    },
    [saveEntry, selectedMood],
  );

  const handleMoodSelect = useCallback(
    (mood) => {
      setSelectedMood(mood);
      if (content.trim()) {
        clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => saveEntry(content, mood), DEBOUNCE_MS);
      }
    },
    [content, saveEntry],
  );

  const refreshPrompt = useCallback(() => {
    setPrompt(pickRandom(journalPrompts, 1)[0]);
  }, []);

  // Cleanup timers
  useEffect(() => () => {
    clearTimeout(debounceRef.current);
    clearTimeout(savedTimerRef.current);
  }, []);

  return (
    <div className="flex flex-col gap-5">
      {/* Daily prompt */}
      <div className="flex items-start gap-3 p-4 rounded-2xl bg-[var(--surface-alt)] border border-[var(--border-light)]">
        <Lightbulb size={18} className="flex-shrink-0 mt-0.5 text-[var(--accent)]" />
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed flex-1 italic">
          {prompt}
        </p>
        <button
          onClick={refreshPrompt}
          className="flex-shrink-0 p-1.5 rounded-full hover:bg-[var(--surface)] transition-colors text-[var(--text-secondary)] hover:text-[var(--text)]"
          aria-label="New prompt"
        >
          <Sparkles size={14} />
        </button>
      </div>

      {/* Mood selector */}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
          How are you feeling?
        </span>
        <div className="flex flex-wrap gap-2">
          {moods.map((mood) => {
            const isActive = selectedMood.value === mood.value;
            return (
              <motion.button
                key={mood.value}
                whileTap={{ scale: 0.92 }}
                onClick={() => handleMoodSelect(mood)}
                className={`
                  flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium
                  border transition-all cursor-pointer select-none
                  ${isActive
                    ? 'border-transparent text-white shadow-md'
                    : 'border-[var(--border-light)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--border)]'
                  }
                `}
                style={isActive ? { background: mood.tone } : undefined}
              >
                <span>{mood.emoji}</span>
                <span className="text-xs">{mood.label}</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Active mood chip */}
      <div className="flex items-center gap-2">
        <span
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-white"
          style={{ background: selectedMood.tone }}
        >
          {selectedMood.emoji} {selectedMood.label}
        </span>
        {saved && (
          <motion.span
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            className="text-xs text-[var(--accent)] font-medium"
          >
            ✓ saved
          </motion.span>
        )}
      </div>

      {/* Textarea */}
      <div className="relative">
        <textarea
          value={content}
          onChange={handleContentChange}
          placeholder="What's on your mind today…"
          rows={6}
          maxLength={MAX_CHARS}
          className="
            w-full p-4 rounded-2xl resize-none text-sm leading-relaxed
            bg-[var(--surface-alt)] text-[var(--text)]
            border border-[var(--border-light)]
            placeholder:text-[var(--text-secondary)]
            focus:outline-none focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]
            transition-colors
          "
          style={{ fontFamily: "'Georgia', serif" }}
        />
        <span
          className={`
            absolute bottom-3 right-4 text-xs font-medium
            ${content.length >= MAX_CHARS ? 'text-red-400' : 'text-[var(--text-secondary)]'}
          `}
        >
          {content.length}/{MAX_CHARS}
        </span>
      </div>
    </div>
  );
}

// ── History Tab ──────────────────────────────────────────────────────────────

function HistoryTab({ store, updateStore }) {
  const entries = store?.journalEntries ?? [];
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  const filtered = entries.filter((e) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      e.content?.toLowerCase().includes(q) ||
      e.moodLabel?.toLowerCase().includes(q)
    );
  });

  const handleDelete = useCallback(
    (id) => {
      if (!updateStore) return;
      updateStore((prev) => ({
        ...prev,
        journalEntries: (prev.journalEntries ?? []).filter((e) => e.id !== id),
      }));
      if (expandedId === id) setExpandedId(null);
    },
    [updateStore, expandedId],
  );

  const getMoodEmoji = (moodValue) => {
    const found = moods.find((m) => m.value === moodValue);
    return found?.emoji ?? '📝';
  };

  const getMoodTone = (moodValue) => {
    const found = moods.find((m) => m.value === moodValue);
    return found?.tone ?? 'var(--text-secondary)';
  };

  const relativeTime = (timestamp) => {
    if (!timestamp) return '';
    const diff = Date.now() - new Date(timestamp).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days === 1) return 'yesterday';
    if (days < 7) return `${days}d ago`;
    return formatDate(timestamp);
  };

  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-4 text-center">
        <div className="w-14 h-14 rounded-full bg-[var(--surface-alt)] flex items-center justify-center">
          <NotebookPen size={24} className="text-[var(--text-secondary)]" />
        </div>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed max-w-[240px]">
          Your journal is empty. Start writing in the <strong>Write</strong> tab — every thought counts.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Search */}
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search entries…"
          className="
            w-full pl-9 pr-4 py-2.5 rounded-2xl text-sm
            bg-[var(--surface-alt)] text-[var(--text)]
            border border-[var(--border-light)]
            placeholder:text-[var(--text-secondary)]
            focus:outline-none focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]
            transition-colors
          "
        />
      </div>

      {/* Entries */}
      <div className="flex flex-col gap-2">
        <AnimatePresence mode="popLayout">
          {filtered.map((entry) => {
            const isExpanded = expandedId === entry.id;
            return (
              <motion.div
                key={entry.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="group relative p-4 rounded-2xl border border-[var(--border-light)] bg-[var(--surface)] hover:border-[var(--border)] transition-colors cursor-pointer"
                onClick={() => setExpandedId(isExpanded ? null : entry.id)}
              >
                {/* Header */}
                <div className="flex items-center gap-2 mb-1.5">
                  <span
                    className="w-7 h-7 rounded-full flex items-center justify-center text-sm flex-shrink-0"
                    style={{ background: getMoodTone(entry.mood) + '25' }}
                  >
                    {getMoodEmoji(entry.mood)}
                  </span>
                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="text-xs font-semibold text-[var(--text)]">
                      {entry.moodLabel || 'Entry'}
                    </span>
                    <span className="text-[10px] text-[var(--text-secondary)]">
                      {formatDateFull(entry.timestamp)} · {relativeTime(entry.timestamp)}
                    </span>
                  </div>
                  <ChevronRight
                    size={14}
                    className={`text-[var(--text-secondary)] transition-transform flex-shrink-0 ${isExpanded ? 'rotate-90' : ''}`}
                  />
                </div>

                {/* Content preview / full */}
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed pl-9">
                  {isExpanded
                    ? entry.content
                    : entry.content?.length > PREVIEW_LENGTH
                      ? entry.content.slice(0, PREVIEW_LENGTH) + '…'
                      : entry.content}
                </p>

                {/* Delete button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(entry.id);
                  }}
                  className="
                    absolute top-3 right-3 p-1.5 rounded-full
                    opacity-0 group-hover:opacity-100
                    text-[var(--text-secondary)] hover:text-red-400 hover:bg-red-400/10
                    transition-all
                  "
                  aria-label="Delete entry"
                >
                  <Trash2 size={14} />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {filtered.length === 0 && search.trim() && (
          <p className="text-center text-sm text-[var(--text-secondary)] py-8">
            No entries match "<strong>{search}</strong>"
          </p>
        )}
      </div>
    </div>
  );
}

// ── Gratitude Tab ────────────────────────────────────────────────────────────

function GratitudeTab({ store, updateStore }) {
  const gratitudeEntries = store?.gratitudeEntries ?? [];
  const todayEntry = gratitudeEntries.find((e) => isSameDay(e.timestamp, new Date()));

  const [items, setItems] = useState(() =>
    todayEntry?.items?.length === 3 ? [...todayEntry.items] : ['', '', ''],
  );
  const [saved, setSaved] = useState(false);
  const [placeholders] = useState(() => {
    const picks = pickRandom(gratitudePrompts, 3);
    while (picks.length < 3) picks.push('Something you appreciate…');
    return picks;
  });
  const savedTimerRef = useRef(null);

  const handleChange = useCallback((index, value) => {
    setItems((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  }, []);

  const handleSave = useCallback(() => {
    if (!updateStore) return;
    if (items.every((i) => !i.trim())) return;

    updateStore((prev) => {
      const prevEntries = prev.gratitudeEntries ?? [];
      const todayIdx = prevEntries.findIndex((e) => isSameDay(e.timestamp, new Date()));

      const entry = {
        id: todayIdx >= 0 ? prevEntries[todayIdx].id : uid(),
        items: [...items],
        timestamp: todayIdx >= 0 ? prevEntries[todayIdx].timestamp : new Date().toISOString(),
      };

      let nextEntries;
      if (todayIdx >= 0) {
        nextEntries = prevEntries.map((e, i) => (i === todayIdx ? entry : e));
      } else {
        nextEntries = [entry, ...prevEntries];
      }

      // Trim to max
      if (nextEntries.length > MAX_GRATITUDE_ENTRIES) {
        nextEntries = nextEntries.slice(0, MAX_GRATITUDE_ENTRIES);
      }

      return { ...prev, gratitudeEntries: nextEntries };
    });

    setSaved(true);
    clearTimeout(savedTimerRef.current);
    savedTimerRef.current = setTimeout(() => setSaved(false), 2000);
  }, [items, updateStore]);

  useEffect(() => () => clearTimeout(savedTimerRef.current), []);

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Heart size={16} className="text-[var(--accent)]" />
        <span className="text-sm font-medium text-[var(--text)]">
          Three things you're grateful for today
        </span>
      </div>

      {/* Inputs */}
      <div className="flex flex-col gap-3">
        {items.map((item, idx) => (
          <div key={idx} className="flex items-center gap-3">
            <span
              className="flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold flex-shrink-0"
              style={{ background: 'var(--surface-alt)', color: 'var(--text-secondary)' }}
            >
              {idx + 1}
            </span>
            <input
              type="text"
              value={item}
              onChange={(e) => handleChange(idx, e.target.value)}
              placeholder={placeholders[idx]}
              className="
                flex-1 px-4 py-2.5 rounded-2xl text-sm
                bg-[var(--surface-alt)] text-[var(--text)]
                border border-[var(--border-light)]
                placeholder:text-[var(--text-secondary)]
                focus:outline-none focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]
                transition-colors
              "
            />
          </div>
        ))}
      </div>

      {/* Save button */}
      <div className="flex items-center gap-3">
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={handleSave}
          disabled={items.every((i) => !i.trim())}
          className="
            px-5 py-2.5 rounded-full text-sm font-semibold
            bg-[var(--primary)] text-white
            hover:opacity-90 transition-opacity
            disabled:opacity-40 disabled:cursor-not-allowed
          "
        >
          Save Gratitude
        </motion.button>
        {saved && (
          <motion.span
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            className="text-xs text-[var(--accent)] font-medium"
          >
            ✓ saved
          </motion.span>
        )}
      </div>

      {/* Recent entries */}
      {gratitudeEntries.length > 0 && (
        <div className="flex flex-col gap-3 mt-2">
          <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
            Recent Gratitude
          </span>
          <div className="flex flex-col gap-2">
            {gratitudeEntries.slice(0, 8).map((entry) => (
              <div
                key={entry.id}
                className="p-3 rounded-2xl border border-[var(--border-light)] bg-[var(--surface)]"
              >
                <span className="text-[10px] uppercase tracking-wide text-[var(--text-secondary)] mb-1.5 block">
                  {formatDate(entry.timestamp)}
                </span>
                <ul className="flex flex-col gap-1">
                  {entry.items
                    .filter((i) => i.trim())
                    .map((item, idx) => (
                      <li key={idx} className="text-sm text-[var(--text)] flex items-start gap-2">
                        <Heart size={10} className="flex-shrink-0 mt-1.5 text-[var(--accent)]" />
                        <span>{item}</span>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main Component ──────────────────────────────────────────────────────────

export default function ReflectionJournal({ className = '', store, updateStore }) {
  const [activeTab, setActiveTab] = useState('write');

  return (
    <div className={`glass-card rounded-3xl p-5 sm:p-6 flex flex-col gap-5 ${className}`}>
      {/* Tab bar */}
      <div className="flex items-center gap-1.5 p-1 rounded-full bg-[var(--surface-alt)] self-start">
        {tabs.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <motion.button
              key={id}
              whileTap={{ scale: 0.95 }}
              onClick={() => setActiveTab(id)}
              className={`
                flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium
                transition-colors select-none cursor-pointer
                ${isActive
                  ? 'bg-[var(--primary)] text-white shadow-sm'
                  : 'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text)]'
                }
              `}
            >
              <Icon size={14} />
              <span>{label}</span>
            </motion.button>
          );
        })}
      </div>

      {/* Tab content */}
      <AnimatePresence mode="wait">
        {activeTab === 'write' && (
          <motion.div key="write" {...tabMotion}>
            <WriteTab store={store} updateStore={updateStore} />
          </motion.div>
        )}
        {activeTab === 'history' && (
          <motion.div key="history" {...tabMotion}>
            <HistoryTab store={store} updateStore={updateStore} />
          </motion.div>
        )}
        {activeTab === 'gratitude' && (
          <motion.div key="gratitude" {...tabMotion}>
            <GratitudeTab store={store} updateStore={updateStore} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
