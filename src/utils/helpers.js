// ── Formatting ───────────────────────────────────────────────────────────────
export const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
  const secs = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
};

export const relativeTimeFromNow = (timestamp) => {
  if (!timestamp) return 'just now';
  const diff = Math.max(Date.now() - new Date(timestamp).getTime(), 0);
  const units = [
    { label: 'd', ms: 86400000 },
    { label: 'h', ms: 3600000 },
    { label: 'm', ms: 60000 },
  ];
  for (const unit of units) {
    if (diff >= unit.ms) return `${Math.floor(diff / unit.ms)}${unit.label} ago`;
  }
  return 'just now';
};

export const formatDate = (dateStr) => {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

export const formatDateFull = (dateStr) => {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
};

export const isSameDay = (d1, d2) => {
  const a = new Date(d1);
  const b = new Date(d2);
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
};

export const getDaysBetween = (d1, d2) => {
  const a = new Date(d1);
  const b = new Date(d2);
  a.setHours(0, 0, 0, 0);
  b.setHours(0, 0, 0, 0);
  return Math.round((b - a) / 86400000);
};

// ── Random pick ──────────────────────────────────────────────────────────────
export const pickRandom = (items, count) => {
  if (!Array.isArray(items) || items.length === 0) return [];
  const pool = [...items];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
};

// ── Unique ID ────────────────────────────────────────────────────────────────
export const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

// ── Clamp ────────────────────────────────────────────────────────────────────
export const clamp = (val, min, max) => Math.min(Math.max(val, min), max);

// ── Quota check ──────────────────────────────────────────────────────────────
export const isQuotaExceeded = (error) => {
  if (!error) return false;
  return error?.code === 22 || error?.name === 'QuotaExceededError' || error?.number === -2147024882;
};

// ── Streak calculator ────────────────────────────────────────────────────────
export const calculateStreak = (entries) => {
  if (!entries.length) return 0;
  const dates = [...new Set(entries.map(e => {
    const d = new Date(e.timestamp);
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  }))].sort().reverse();

  let streak = 0;
  const today = new Date();
  let checkDate = new Date(today);
  checkDate.setHours(0, 0, 0, 0);

  for (const dateKey of dates) {
    const [y, m, d] = dateKey.split('-').map(Number);
    const entryDate = new Date(y, m, d);
    const diff = Math.round((checkDate - entryDate) / 86400000);
    if (diff <= 1) {
      streak++;
      checkDate = entryDate;
    } else {
      break;
    }
  }
  return streak;
};

// ── Mood distribution ────────────────────────────────────────────────────────
export const getMoodDistribution = (moodLogs, moods) => {
  const counts = {};
  moods.forEach(m => { counts[m.value] = 0; });
  moodLogs.forEach(log => {
    if (counts[log.mood] !== undefined) counts[log.mood]++;
  });
  const total = moodLogs.length || 1;
  return moods.map(m => ({
    ...m,
    count: counts[m.value] || 0,
    percentage: Math.round(((counts[m.value] || 0) / total) * 100),
  }));
};

// ── Weekly mood data (last 7 days) ───────────────────────────────────────────
export const getWeeklyMoodData = (moodLogs) => {
  const days = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);
    const dayStr = d.toLocaleDateString('en-US', { weekday: 'short' });
    const dayLogs = moodLogs.filter(log => isSameDay(log.timestamp, d));
    days.push({
      day: dayStr,
      date: d.toISOString(),
      logs: dayLogs,
      count: dayLogs.length,
      mood: dayLogs.length > 0 ? dayLogs[dayLogs.length - 1].mood : null,
      moodLabel: dayLogs.length > 0 ? dayLogs[dayLogs.length - 1].moodLabel : null,
    });
  }
  return days;
};
