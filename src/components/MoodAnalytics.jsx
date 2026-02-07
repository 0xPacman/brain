import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, Flame, Brain, Palette, Heart, Wind, Calendar, Award } from 'lucide-react';
import { moods } from '../data/constants';
import { getMoodDistribution, getWeeklyMoodData, calculateStreak, formatDate, relativeTimeFromNow } from '../utils/helpers';

// ── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ icon: Icon, value, label, color, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay }}
      className="rounded-2xl p-4 flex flex-col gap-1"
      style={{
        background: 'var(--surface-alt)',
        border: '1px solid var(--border-light)',
      }}
    >
      <div className="flex items-center gap-2 mb-1">
        <div
          className="w-8 h-8 rounded-xl flex items-center justify-center"
          style={{ background: `${color}22` }}
        >
          <Icon size={16} style={{ color }} />
        </div>
      </div>
      <span
        className="text-2xl font-bold tracking-tight"
        style={{ color: 'var(--text)' }}
      >
        {value}
      </span>
      <span
        className="text-xs font-medium"
        style={{ color: 'var(--text-secondary)' }}
      >
        {label}
      </span>
    </motion.div>
  );
}

// ── Weekly Mood Chart (Pure SVG) ─────────────────────────────────────────────
function WeeklyMoodChart({ weeklyData }) {
  const width = 100;
  const colWidth = width / 7;
  const chartHeight = 60;
  const moodMap = useMemo(() => {
    const map = {};
    moods.forEach((m) => { map[m.value] = m; });
    return map;
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.2 }}
      className="rounded-2xl p-5"
      style={{
        background: 'var(--surface-alt)',
        border: '1px solid var(--border-light)',
      }}
    >
      <h3
        className="text-sm font-semibold mb-4 flex items-center gap-2"
        style={{ color: 'var(--text)' }}
      >
        <Calendar size={15} style={{ color: 'var(--primary)' }} />
        Weekly Mood
      </h3>
      <svg
        viewBox={`0 0 ${width} ${chartHeight + 20}`}
        className="w-full"
        style={{ height: 160 }}
        preserveAspectRatio="xMidYMid meet"
      >
        {/* grid lines */}
        {[0, 1, 2].map((i) => (
          <line
            key={i}
            x1={0}
            x2={width}
            y1={chartHeight * (i / 2)}
            y2={chartHeight * (i / 2)}
            stroke="var(--border-light)"
            strokeWidth={0.3}
            strokeDasharray="2 2"
          />
        ))}
        {weeklyData.map((day, i) => {
          const cx = colWidth * i + colWidth / 2;
          const cy = chartHeight / 2;
          const moodInfo = day.mood ? moodMap[day.mood] : null;
          const fill = moodInfo ? moodInfo.tone : 'none';
          const stroke = moodInfo ? moodInfo.tone : 'var(--border)';

          return (
            <g key={day.date}>
              {/* vertical guide */}
              <line
                x1={cx}
                x2={cx}
                y1={0}
                y2={chartHeight}
                stroke="var(--border-light)"
                strokeWidth={0.2}
              />
              {/* mood dot */}
              <circle
                cx={cx}
                cy={cy}
                r={moodInfo ? 5.5 : 3.5}
                fill={fill}
                stroke={stroke}
                strokeWidth={moodInfo ? 0 : 0.6}
                opacity={moodInfo ? 0.9 : 0.35}
              />
              {moodInfo && (
                <text
                  x={cx}
                  y={cy - 9}
                  textAnchor="middle"
                  fontSize={4.5}
                  fill="var(--text-secondary)"
                  fontWeight={500}
                >
                  {moodInfo.emoji}
                </text>
              )}
              {/* day label */}
              <text
                x={cx}
                y={chartHeight + 12}
                textAnchor="middle"
                fontSize={3.8}
                fill="var(--text-secondary)"
                fontWeight={500}
              >
                {day.day}
              </text>
            </g>
          );
        })}
      </svg>
    </motion.div>
  );
}

// ── Mood Distribution ────────────────────────────────────────────────────────
function MoodDistribution({ distribution }) {
  const maxCount = Math.max(...distribution.map((d) => d.count), 1);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.3 }}
      className="rounded-2xl p-5"
      style={{
        background: 'var(--surface-alt)',
        border: '1px solid var(--border-light)',
      }}
    >
      <h3
        className="text-sm font-semibold mb-4 flex items-center gap-2"
        style={{ color: 'var(--text)' }}
      >
        <TrendingUp size={15} style={{ color: 'var(--accent)' }} />
        Mood Distribution
      </h3>
      <div className="flex flex-col gap-2.5">
        {distribution.map((mood, i) => (
          <div key={mood.value} className="flex items-center gap-3">
            <span className="text-base w-6 text-center shrink-0">{mood.emoji}</span>
            <span
              className="text-xs font-medium w-16 shrink-0 truncate"
              style={{ color: 'var(--text-secondary)' }}
            >
              {mood.label}
            </span>
            <div className="flex-1 h-5 rounded-full overflow-hidden relative" style={{ background: 'var(--bg)' }}>
              <motion.div
                className="h-full rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${mood.percentage}%` }}
                transition={{ duration: 0.7, delay: 0.1 * i, ease: 'easeOut' }}
                style={{ background: mood.tone, opacity: 0.8, minWidth: mood.count > 0 ? 8 : 0 }}
              />
            </div>
            <span
              className="text-xs tabular-nums w-8 text-right shrink-0"
              style={{ color: 'var(--text-secondary)' }}
            >
              {mood.percentage}%
            </span>
            <span
              className="text-xs tabular-nums w-5 text-right shrink-0"
              style={{ color: 'var(--text-secondary)', opacity: 0.6 }}
            >
              {mood.count}
            </span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

// ── Activity Icon Map ────────────────────────────────────────────────────────
const activityConfig = {
  journal: { icon: Brain, color: 'var(--primary)', label: 'journal' },
  breathing: { icon: Wind, color: '#7BD3C6', label: 'breathing' },
  drawing: { icon: Palette, color: '#9B8EC4', label: 'drawing' },
  gratitude: { icon: Heart, color: 'var(--accent)', label: 'gratitude' },
};

function buildDescription(activity) {
  switch (activity.type) {
    case 'journal':
      return `Logged ${activity.moodLabel || 'a'} mood`;
    case 'breathing':
      return `Completed ${activity.patternName || 'breathing'} session`;
    case 'drawing':
      return 'Saved a drawing';
    case 'gratitude':
      return 'Wrote a gratitude note';
    default:
      return 'Activity logged';
  }
}

// ── Activity Timeline ────────────────────────────────────────────────────────
function ActivityTimeline({ activities }) {
  if (activities.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.35 }}
      className="rounded-2xl p-5"
      style={{
        background: 'var(--surface-alt)',
        border: '1px solid var(--border-light)',
      }}
    >
      <h3
        className="text-sm font-semibold mb-4 flex items-center gap-2"
        style={{ color: 'var(--text)' }}
      >
        <Award size={15} style={{ color: 'var(--primary)' }} />
        Recent Activity
      </h3>
      <div className="flex flex-col gap-1">
        {activities.map((activity, i) => {
          const config = activityConfig[activity.type] || activityConfig.journal;
          const Icon = config.icon;
          return (
            <motion.div
              key={activity.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 0.04 * i }}
              className="flex items-center gap-3 py-2 px-2 rounded-xl transition-colors"
              style={{ '--hover-bg': 'var(--surface)' }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--surface)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                style={{ background: `${config.color}18` }}
              >
                <Icon size={14} style={{ color: config.color }} />
              </div>
              <div className="flex-1 min-w-0">
                <p
                  className="text-xs font-medium truncate"
                  style={{ color: 'var(--text)' }}
                >
                  {buildDescription(activity)}
                </p>
              </div>
              <span
                className="text-[10px] shrink-0"
                style={{ color: 'var(--text-secondary)', opacity: 0.7 }}
              >
                {relativeTimeFromNow(activity.timestamp)}
              </span>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}

// ── Insights ─────────────────────────────────────────────────────────────────
function Insights({ insights }) {
  if (insights.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.4 }}
      className="rounded-2xl p-5"
      style={{
        background: 'var(--surface-alt)',
        border: '1px solid var(--border-light)',
      }}
    >
      <h3
        className="text-sm font-semibold mb-3 flex items-center gap-2"
        style={{ color: 'var(--text)' }}
      >
        <Brain size={15} style={{ color: 'var(--accent)' }} />
        Insights
      </h3>
      <ul className="flex flex-col gap-2">
        {insights.map((text, i) => (
          <motion.li
            key={i}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.45 + 0.08 * i }}
            className="text-xs leading-relaxed pl-3 relative"
            style={{ color: 'var(--text-secondary)' }}
          >
            <span
              className="absolute left-0 top-1 w-1.5 h-1.5 rounded-full"
              style={{ background: 'var(--primary)', opacity: 0.6 }}
            />
            {text}
          </motion.li>
        ))}
      </ul>
    </motion.div>
  );
}

// ── Empty State ──────────────────────────────────────────────────────────────
function EmptyState() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col items-center justify-center py-16 px-6 text-center"
    >
      <motion.div
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        className="mb-6"
      >
        <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
          <circle cx="40" cy="40" r="36" stroke="var(--border)" strokeWidth="1.5" strokeDasharray="4 4" />
          <circle cx="40" cy="40" r="20" fill="var(--surface-alt)" stroke="var(--border-light)" strokeWidth="1" />
          <path
            d="M32 42 C34 38, 38 36, 40 36 C42 36, 46 38, 48 42"
            stroke="var(--primary)"
            strokeWidth="1.5"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="34" cy="36" r="1.5" fill="var(--text-secondary)" />
          <circle cx="46" cy="36" r="1.5" fill="var(--text-secondary)" />
          <path
            d="M24 20 L28 24 M56 20 L52 24 M40 12 L40 18"
            stroke="var(--accent)"
            strokeWidth="1"
            strokeLinecap="round"
            opacity="0.5"
          />
        </svg>
      </motion.div>
      <h3
        className="text-lg font-semibold mb-2"
        style={{ color: 'var(--text)' }}
      >
        Your story starts here
      </h3>
      <p
        className="text-sm max-w-xs leading-relaxed"
        style={{ color: 'var(--text-secondary)' }}
      >
        Journal, breathe, and create — your patterns will appear.
      </p>
    </motion.div>
  );
}

// ── Main Component ───────────────────────────────────────────────────────────
export default function MoodAnalytics({ className = '', store }) {
  const {
    journalEntries = [],
    moodLogs = [],
    breathingSessions = [],
    drawings = [],
    gratitudeEntries = [],
    stats = {},
  } = store || {};

  const totalEntries = journalEntries.length;
  const streak = useMemo(() => calculateStreak(journalEntries), [journalEntries]);
  const distribution = useMemo(() => getMoodDistribution(moodLogs, moods), [moodLogs]);
  const weeklyData = useMemo(() => getWeeklyMoodData(moodLogs), [moodLogs]);

  const mostFrequent = useMemo(() => {
    if (distribution.length === 0) return null;
    const sorted = [...distribution].sort((a, b) => b.count - a.count);
    return sorted[0]?.count > 0 ? sorted[0] : null;
  }, [distribution]);

  const breathingCount = breathingSessions.length;

  // Build unified activity timeline
  const activities = useMemo(() => {
    const items = [];

    journalEntries.forEach((entry) => {
      const moodInfo = moods.find((m) => m.value === entry.mood);
      items.push({
        id: `j-${entry.timestamp}`,
        type: 'journal',
        timestamp: entry.timestamp,
        moodLabel: moodInfo?.label || entry.mood,
      });
    });

    breathingSessions.forEach((session) => {
      items.push({
        id: `b-${session.timestamp}`,
        type: 'breathing',
        timestamp: session.timestamp,
        patternName: session.patternName || session.pattern,
      });
    });

    drawings.forEach((drawing) => {
      items.push({
        id: `d-${drawing.timestamp || drawing.id}`,
        type: 'drawing',
        timestamp: drawing.timestamp || drawing.savedAt,
      });
    });

    gratitudeEntries.forEach((entry) => {
      items.push({
        id: `g-${entry.timestamp}`,
        type: 'gratitude',
        timestamp: entry.timestamp,
      });
    });

    items.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    return items.slice(0, 10);
  }, [journalEntries, breathingSessions, drawings, gratitudeEntries]);

  // Generate insights
  const insights = useMemo(() => {
    const lines = [];

    if (mostFrequent) {
      lines.push(
        `Your most frequent mood this week is ${mostFrequent.emoji} ${mostFrequent.label}.`
      );
    }

    if (totalEntries > 0) {
      lines.push(
        `You've journaled ${totalEntries} time${totalEntries !== 1 ? 's' : ''}. ${
          streak > 3 ? 'Great streak!' : 'Try writing daily.'
        }`
      );
    }

    if (breathingCount > 0) {
      lines.push(
        `You've completed ${breathingCount} breathing session${breathingCount !== 1 ? 's' : ''}.`
      );
    }

    if (stats.totalBreathMinutes > 0) {
      lines.push(
        `Total mindful breathing: ${Math.round(stats.totalBreathMinutes)} minute${
          Math.round(stats.totalBreathMinutes) !== 1 ? 's' : ''
        }.`
      );
    }

    if (lines.length === 0) {
      lines.push('Start journaling and breathing to see your insights here.');
    }

    return lines;
  }, [mostFrequent, totalEntries, streak, breathingCount, stats.totalBreathMinutes]);

  const hasData = totalEntries > 0 || moodLogs.length > 0 || breathingCount > 0 || drawings.length > 0 || gratitudeEntries.length > 0;

  return (
    <div className={`glass-card rounded-3xl p-5 sm:p-6 ${className}`}>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-5"
      >
        <h2
          className="text-base font-bold tracking-tight flex items-center gap-2"
          style={{ color: 'var(--text)' }}
        >
          <TrendingUp size={18} style={{ color: 'var(--primary)' }} />
          Mood Analytics
        </h2>
        <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
          Your mindfulness patterns at a glance
        </p>
      </motion.div>

      {!hasData ? (
        <EmptyState />
      ) : (
        <div className="flex flex-col gap-4">
          {/* Stats Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard
              icon={Brain}
              value={totalEntries}
              label="Journal entries"
              color="var(--primary)"
              delay={0}
            />
            <StatCard
              icon={Flame}
              value={`${streak}d`}
              label="Current streak"
              color="var(--accent)"
              delay={0.06}
            />
            <StatCard
              icon={Heart}
              value={mostFrequent ? `${mostFrequent.emoji} ${mostFrequent.label}` : '—'}
              label="Top mood"
              color="#D4768B"
              delay={0.12}
            />
            <StatCard
              icon={Wind}
              value={breathingCount}
              label="Breathing sessions"
              color="#7BD3C6"
              delay={0.18}
            />
          </div>

          {/* Weekly Chart */}
          <WeeklyMoodChart weeklyData={weeklyData} />

          {/* Distribution + Insights side-by-side on larger screens */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <MoodDistribution distribution={distribution} />
            <Insights insights={insights} />
          </div>

          {/* Activity Timeline */}
          <ActivityTimeline activities={activities} />
        </div>
      )}
    </div>
  );
}
