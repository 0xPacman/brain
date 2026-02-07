import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Brain, RefreshCw, Bookmark, BookmarkCheck } from 'lucide-react';
import { brainNotes } from '../data/constants';
import { pickRandom, relativeTimeFromNow } from '../utils/helpers';

// ── Category Badge ───────────────────────────────────────────────────────────

const categoryColors = {
  'Research note': { bg: 'rgba(107,180,228,0.15)', text: '#6BB4E4' },
  'Rest note': { bg: 'rgba(155,142,196,0.15)', text: '#9B8EC4' },
  'Learning note': { bg: 'rgba(132,169,140,0.15)', text: '#84A98C' },
  'Mental health': { bg: 'rgba(212,168,67,0.15)', text: '#D4A843' },
  Quote: { bg: 'rgba(226,149,120,0.15)', text: '#E29578' },
  'Therapy note': { bg: 'rgba(212,118,139,0.15)', text: '#D4768B' },
  'Movement note': { bg: 'rgba(244,162,89,0.15)', text: '#F4A259' },
  'Care note': { bg: 'rgba(163,177,138,0.15)', text: '#A3B18A' },
};

function CategoryBadge({ category }) {
  const colors = categoryColors[category] || { bg: 'var(--surface-alt)', text: 'var(--text-secondary)' };

  return (
    <span
      className="inline-flex px-2.5 py-0.5 rounded-full text-[10px] uppercase tracking-wide font-semibold whitespace-nowrap"
      style={{ background: colors.bg, color: colors.text }}
    >
      {category}
    </span>
  );
}

// ── Note Card ────────────────────────────────────────────────────────────────

function NoteCard({ note, isBookmarked, onToggleBookmark }) {
  const isQuote = note.category === 'Quote';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.3 }}
      className="group relative flex flex-col gap-3 p-4 rounded-2xl border border-[var(--border-light)] bg-[var(--surface)] hover:border-[var(--border)] transition-all"
    >
      {/* Top row: badge + bookmark */}
      <div className="flex items-start justify-between gap-2">
        <CategoryBadge category={note.category} />
        <motion.button
          whileHover={{ scale: 1.15 }}
          whileTap={{ scale: 0.85 }}
          onClick={() => onToggleBookmark(note.id)}
          className="flex-shrink-0 p-1 rounded-full text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors cursor-pointer"
          title={isBookmarked ? 'Remove bookmark' : 'Bookmark this note'}
        >
          {isBookmarked ? (
            <BookmarkCheck className="w-4 h-4 text-[var(--accent)]" />
          ) : (
            <Bookmark className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
          )}
        </motion.button>
      </div>

      {/* Note text */}
      <p
        className={`text-sm leading-relaxed text-[var(--text)] ${
          isQuote ? 'italic' : ''
        }`}
      >
        {note.text}
      </p>

      {/* Source */}
      <span className="text-[11px] text-[var(--text-secondary)] mt-auto">
        — {note.source}
      </span>
    </motion.div>
  );
}

// ── Main Component ───────────────────────────────────────────────────────────

export default function NeuroNuggets({ className = '', store, updateStore }) {
  const [activeTab, setActiveTab] = useState('feed');
  const [feedNotes, setFeedNotes] = useState(() => pickRandom(brainNotes, 6));
  const [isRefreshing, setIsRefreshing] = useState(false);
  const refreshTimeoutRef = useRef(null);

  const bookmarkedIds = store?.bookmarkedNotes ?? [];

  const shuffleFeed = useCallback(() => {
    setIsRefreshing(true);
    setFeedNotes(pickRandom(brainNotes, 6));
    if (refreshTimeoutRef.current) clearTimeout(refreshTimeoutRef.current);
    refreshTimeoutRef.current = setTimeout(() => setIsRefreshing(false), 600);
  }, []);

  useEffect(() => {
    return () => {
      if (refreshTimeoutRef.current) clearTimeout(refreshTimeoutRef.current);
    };
  }, []);

  const toggleBookmark = useCallback(
    (noteId) => {
      updateStore((s) => {
        const current = s.bookmarkedNotes ?? [];
        const next = current.includes(noteId)
          ? current.filter((id) => id !== noteId)
          : [...current, noteId];
        return { ...s, bookmarkedNotes: next };
      });
    },
    [updateStore]
  );

  const bookmarkedNotes = brainNotes.filter((n) => bookmarkedIds.includes(n.id));
  const displayNotes = activeTab === 'feed' ? feedNotes : bookmarkedNotes;

  const tabs = [
    { id: 'feed', label: 'Feed' },
    { id: 'bookmarked', label: `Bookmarked (${bookmarkedIds.length})` },
  ];

  return (
    <div className={`glass-card rounded-3xl p-6 md:p-8 flex flex-col gap-5 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Brain className="w-5 h-5 text-[var(--primary)]" strokeWidth={2} />
          <h2 className="text-lg font-semibold text-[var(--text)]">Brain Notes</h2>
        </div>
        {activeTab === 'feed' && (
          <motion.button
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            onClick={shuffleFeed}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] bg-[var(--surface-alt)] border border-[var(--border-light)] hover:border-[var(--border)] transition-all cursor-pointer"
            title="Shuffle notes"
          >
            <motion.div
              animate={isRefreshing ? { rotate: 360 } : { rotate: 0 }}
              transition={{ duration: 0.6, ease: 'easeInOut' }}
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </motion.div>
            Refresh
          </motion.button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-full bg-[var(--surface-alt)] border border-[var(--border-light)]">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`
              flex-1 px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer select-none
              ${
                activeTab === tab.id
                  ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
              }
            `}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Notes Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {displayNotes.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center py-12 text-center">
            <Bookmark className="w-8 h-8 text-[var(--border)] mb-3" />
            <p className="text-sm text-[var(--text-secondary)]">
              {activeTab === 'bookmarked'
                ? 'No bookmarked notes yet. Star a note to save it here.'
                : 'No notes to show.'}
            </p>
          </div>
        ) : (
          displayNotes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              isBookmarked={bookmarkedIds.includes(note.id)}
              onToggleBookmark={toggleBookmark}
            />
          ))
        )}
      </div>

      {/* Feed footer */}
      {activeTab === 'feed' && (
        <p className="text-[11px] text-[var(--text-secondary)] text-center">
          Showing {feedNotes.length} of {brainNotes.length} brain notes
        </p>
      )}
    </div>
  );
}
