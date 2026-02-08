// ── Moods ────────────────────────────────────────────────────────────────────
export const moods = [
  { label: 'Calm', value: 'calm', tone: '#84A98C', emoji: '🌿', description: 'Calm and steady' },
  { label: 'Expansive', value: 'expansive', tone: '#6D6875', emoji: '🌌', description: 'Open mind' },
  { label: 'Tender', value: 'tender', tone: '#E29578', emoji: '🧡', description: 'Feeling kind' },
  { label: 'Grounded', value: 'grounded', tone: '#A3B18A', emoji: '🪨', description: 'Solid and sure' },
  { label: 'Sparked', value: 'sparked', tone: '#F4A259', emoji: '⚡️', description: 'Full of ideas' },
  { label: 'Stormy', value: 'stormy', tone: '#4A5568', emoji: '🌧️', description: 'Cloudy mood' },
  { label: 'Joyful', value: 'joyful', tone: '#D4A843', emoji: '☀️', description: 'Bright and warm' },
  { label: 'Restless', value: 'restless', tone: '#9B8EC4', emoji: '🌀', description: 'Hard to settle' },
];

// ── Breathing Patterns ───────────────────────────────────────────────────────
export const breathPatterns = [
  {
    id: '478',
    name: '4-7-8 Calm',
    description: 'The classic anxiety-relief pattern. Dr. Andrew Weil\'s prescription for the nervous system.',
    phases: [
      { label: 'Inhale', duration: 4000, mantra: 'Draw breath in gently through your nose.' },
      { label: 'Hold', duration: 7000, mantra: 'Let the stillness settle in.' },
      { label: 'Exhale', duration: 8000, mantra: 'Release everything slowly through your mouth.' },
    ],
    color: '#7BD3C6',
  },
  {
    id: 'box',
    name: 'Box Breathing',
    description: 'Used by Navy SEALs to stay calm under pressure. Four equal sides, like a box.',
    phases: [
      { label: 'Inhale', duration: 4000, mantra: 'Breathe in steadily.' },
      { label: 'Hold', duration: 4000, mantra: 'Pause at the top.' },
      { label: 'Exhale', duration: 4000, mantra: 'Let the breath out evenly.' },
      { label: 'Hold', duration: 4000, mantra: 'Rest in the emptiness.' },
    ],
    color: '#6BB4E4',
  },
  {
    id: 'coherent',
    name: 'Coherent Breathing',
    description: 'Five breaths per minute. Balances the autonomic nervous system for heart-brain coherence.',
    phases: [
      { label: 'Inhale', duration: 6000, mantra: 'Slow, steady inhalation.' },
      { label: 'Exhale', duration: 6000, mantra: 'Slow, steady exhalation.' },
    ],
    color: '#B48EAD',
  },
  {
    id: 'physiological-sigh',
    name: 'Physiological Sigh',
    description: 'The fastest way to calm down. Double inhale + long exhale. Stanford-proven.',
    phases: [
      { label: 'Inhale', duration: 2000, mantra: 'Quick breath in through nose.' },
      { label: 'Sip', duration: 1500, mantra: 'One more small sip of air.' },
      { label: 'Exhale', duration: 6000, mantra: 'Long, slow exhale through mouth.' },
    ],
    color: '#E29578',
  },
];

// ── Brain Notes ──────────────────────────────────────────────────────────────
export const brainNotes = [
  { id: 'note-breath-vagus', category: 'Research note', text: 'Slow 4-7-8 breathing cues the vagus nerve and lowers heart rate in under a minute.', source: 'Stanford Medicine' },
  { id: 'note-sleep-glial', category: 'Rest note', text: 'Deep sleep lets glial cells clear waste so your brain wakes brighter.', source: 'National Institutes of Health' },
  { id: 'note-plasticity', category: 'Learning note', text: 'Ten minutes of focused practice a day is enough to trigger new brain wiring.', source: 'Harvard Brain Lab' },
  { id: 'note-circadian', category: 'Mental health', text: 'Morning light keeps the circadian clock steady which lifts mood later in the day.', source: 'World Health Organization' },
  { id: 'quote-james', category: 'Quote', text: '"The greatest weapon against stress is our ability to choose one thought over another."', source: 'William James' },
  { id: 'quote-hebb', category: 'Quote', text: '"Neurons that fire together wire together."', source: 'Donald Hebb' },
  { id: 'note-labeling', category: 'Therapy note', text: 'Naming a feeling out loud calms the amygdala in brain scans.', source: 'UCLA Mindful Awareness Center' },
  { id: 'note-movement', category: 'Movement note', text: 'A twenty minute walk boosts blood flow to the hippocampus.', source: 'American Psychological Association' },
  { id: 'quote-barrett', category: 'Quote', text: '"Emotions are stories your brain writes to make sense of sensations."', source: 'Lisa Feldman Barrett' },
  { id: 'note-hydration', category: 'Care note', text: 'Mild dehydration shrinks brain tissue which makes thinking harder—water breaks help focus.', source: 'Cognitive Neuroscience Society' },
  { id: 'note-connection', category: 'Mental health', text: 'Regular check-ins with friends lower weekly cortisol.', source: 'Oxford Social Neuroscience Lab' },
  { id: 'quote-brown', category: 'Quote', text: '"Calm is a practice, not a personality trait."', source: 'Brené Brown' },
  { id: 'note-awe', category: 'Research note', text: 'Experiencing awe—big skies, tall trees—shrinks the brain\'s default-mode chatter for hours.', source: 'UC Berkeley Greater Good' },
  { id: 'note-cold', category: 'Movement note', text: 'Brief cold exposure spikes norepinephrine 200-300%, sharpening focus for the morning.', source: 'Huberman Lab' },
  { id: 'quote-sacks', category: 'Quote', text: '"Music can lift us out of depression or move us to tears—it is a remedy, a tonic."', source: 'Oliver Sacks' },
  { id: 'note-gut', category: 'Research note', text: '95% of serotonin is made in the gut. What you eat shapes how you feel.', source: 'Johns Hopkins Medicine' },
  { id: 'note-nap', category: 'Rest note', text: 'A 20-minute nap boosts alertness without grogginess—the brain\'s natural reset button.', source: 'NASA Fatigue Research' },
  { id: 'quote-frankl', category: 'Quote', text: '"Between stimulus and response there is a space. In that space is our freedom."', source: 'Viktor Frankl' },
];

// ── Journal Prompts ──────────────────────────────────────────────────────────
export const journalPrompts = [
  'What made you smile today, even briefly?',
  'What is one thing you\'re grateful for right now?',
  'Describe a moment today when you felt at ease.',
  'What would you tell your past self about today?',
  'Name one small win from this week.',
  'What does your body need right now?',
  'Write about someone who made your day better.',
  'What are you looking forward to tomorrow?',
  'Describe the weather and how it makes you feel.',
  'What boundary did you honor today?',
  'What would "enough" look like for you today?',
  'Name three things you can see, hear, and feel right now.',
  'What patterns have you noticed in your mood this week?',
  'Write a permission slip to yourself for something you need.',
  'What thought kept returning today? Why?',
  'Describe a texture, taste, or sound that grounded you.',
  'What would your ideal slow morning look like?',
  'What emotion surprised you today?',
  'Write one sentence of kindness to yourself.',
  'What can you let go of before sleep tonight?',
];

// ── Gratitude Prompts ────────────────────────────────────────────────────────
export const gratitudePrompts = [
  'A person who makes your life better',
  'Something beautiful you noticed today',
  'A comfort you often take for granted',
  'A skill or ability you\'re glad you have',
  'Something that made you laugh recently',
];

// ── Brush Palette ────────────────────────────────────────────────────────────
export const brushPalette = [
  { label: 'Charcoal', color: '#2F3E46' },
  { label: 'Slate', color: '#6D6875' },
  { label: 'Sage', color: '#84A98C' },
  { label: 'Rust', color: '#E29578' },
  { label: 'Amber', color: '#D4A843' },
  { label: 'Ocean', color: '#6BB4E4' },
  { label: 'Lavender', color: '#9B8EC4' },
  { label: 'Rose', color: '#D4768B' },
];

// ── Radio Station Genres ─────────────────────────────────────────────────────
export const radioGenres = [
  { id: 'chill', label: 'Chill', emoji: '🌊' },
  { id: 'ambient', label: 'Ambient', emoji: '🌌' },
  { id: 'classical', label: 'Classical', emoji: '🎻' },
  { id: 'jazz', label: 'Jazz', emoji: '🎷' },
];

// ── Radio Stations (all verified working streams) ───────────────────────────
export const lofiStations = [
  // Chill / Lofi
  { id: 'chill-1', name: 'Groove Salad', url: 'https://stream.radioparadise.com/aac-128', genre: 'chill', description: 'Eclectic DJ-mixed chill' },
  { id: 'chill-2', name: 'Mellow Mix', url: 'https://stream.radioparadise.com/mellow-128', genre: 'chill', description: 'Soft & mellow vibes' },
  { id: 'chill-3', name: 'FIP Radio', url: 'https://icecast.radiofrance.fr/fip-midfi.mp3', genre: 'chill', description: 'French eclectic & chill' },

  // Ambient
  { id: 'ambient-1', name: 'Ambient Sleeping Pill', url: 'https://radio.stereoscenic.com/asp-s', genre: 'ambient', description: 'Deep ambient for focus & sleep' },
  { id: 'ambient-2', name: 'Listen.moe', url: 'https://listen.moe/stream', genre: 'ambient', description: 'Anime & ambient radio' },

  // Classical
  { id: 'classical-1', name: 'France Musique', url: 'https://icecast.radiofrance.fr/francemusique-midfi.mp3', genre: 'classical', description: 'French classical & orchestral' },
  { id: 'classical-2', name: 'SWR2 Klassik', url: 'https://liveradio.swr.de/sw282p3/swr2/play.mp3', genre: 'classical', description: 'German classical public radio' },
  { id: 'classical-3', name: 'BR Klassik', url: 'https://dispatcher.rndfnk.com/br/brklassik/live/mp3/mid', genre: 'classical', description: 'Bavarian classical & concerts' },
  { id: 'classical-4', name: 'Swiss Classic', url: 'https://stream.srg-ssr.ch/m/rsc_de/mp3_128', genre: 'classical', description: 'Swiss classical radio' },

  // Jazz
  { id: 'jazz-1', name: 'Jazz Radio', url: 'https://stream.0nlineradio.com/jazz', genre: 'jazz', description: 'Smooth jazz 24/7' },
  { id: 'jazz-2', name: 'World Mix', url: 'https://stream.radioparadise.com/world-etc-128', genre: 'jazz', description: 'World music & jazz fusion' },
  { id: 'jazz-3', name: 'Rock Mix', url: 'https://stream.radioparadise.com/rock-128', genre: 'jazz', description: 'Classic rock & blues' },
];

// ── Dock Sections ────────────────────────────────────────────────────────────
export const dockSections = [
  { id: 'breath', label: 'Breathe', caption: '4·7·8 & more' },
  { id: 'reflection', label: 'Reflect', caption: 'Journal & mood' },
  { id: 'art', label: 'Create', caption: 'Zen canvas' },
  { id: 'insight', label: 'Learn', caption: 'Brain notes' },
  { id: 'navigation', label: 'Focus', caption: 'Timer & tasks' },
  { id: 'analytics', label: 'Analytics', caption: 'Your trends' },
];

// ── Pomodoro Presets ─────────────────────────────────────────────────────────
export const pomodoroPresets = [
  { label: '5 min', seconds: 5 * 60 },
  { label: '15 min', seconds: 15 * 60 },
  { label: '25 min', seconds: 25 * 60 },
  { label: '45 min', seconds: 45 * 60 },
];

// ── Initial Store ────────────────────────────────────────────────────────────
export const initialStore = {
  journalEntries: [],
  drawings: [],
  moodLogs: [],
  gratitudeEntries: [],
  breathingSessions: [],
  bookmarkedNotes: [],
  preferences: {
    oneThing: '',
    pomodoroSeconds: 25 * 60,
    theme: 'system',
    breathPattern: '478',
    completedPomodoros: 0,
  },
  stats: {
    totalBreathMinutes: 0,
    totalPomodorosCompleted: 0,
    journalStreak: 0,
    lastJournalDate: null,
  },
};

export const STORAGE_KEY = 'brainfulStore';
