import { useCallback, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sun, Moon, Monitor, Download, Upload, Trash2, Info, HardDrive, AlertTriangle } from 'lucide-react';

// ── Theme Options ────────────────────────────────────────────────────────────

const themeOptions = [
  { id: 'light', label: 'Light', icon: Sun, description: 'Bright and clean' },
  { id: 'dark', label: 'Dark', icon: Moon, description: 'Easy on the eyes' },
  { id: 'system', label: 'System', icon: Monitor, description: 'Match your OS' },
];

// ── Storage Calculator ───────────────────────────────────────────────────────

function getStorageUsage() {
  try {
    const data = localStorage.getItem('brainfulStore');
    if (!data) return { bytes: 0, formatted: '0 KB' };
    const bytes = new Blob([data]).size;
    const kb = bytes / 1024;
    if (kb >= 1024) {
      return { bytes, formatted: `${(kb / 1024).toFixed(2)} MB` };
    }
    return { bytes, formatted: `${kb.toFixed(1)} KB` };
  } catch {
    return { bytes: 0, formatted: '0 KB' };
  }
}

const MAX_STORAGE_BYTES = 5 * 1024 * 1024; // 5 MB

// ── Section Wrapper ──────────────────────────────────────────────────────────

function Section({ title, children }) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-sm font-semibold text-[var(--text)] uppercase tracking-wide">
        {title}
      </h3>
      {children}
    </div>
  );
}

// ── Main Component ───────────────────────────────────────────────────────────

export default function SettingsPanel({
  className = '',
  theme,
  themePref,
  setTheme,
  store,
  exportData,
  importData,
  clearAllData,
}) {
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [importStatus, setImportStatus] = useState(null);
  const fileInputRef = useRef(null);

  const storage = getStorageUsage();
  const storagePercent = Math.min((storage.bytes / MAX_STORAGE_BYTES) * 100, 100);

  const handleImport = useCallback(
    (e) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        const result = importData(event.target.result);
        setImportStatus(result ? 'success' : 'error');
        setTimeout(() => setImportStatus(null), 3000);
      };
      reader.readAsText(file);

      // Reset input so same file can be re-imported
      if (fileInputRef.current) fileInputRef.current.value = '';
    },
    [importData]
  );

  const handleClearConfirm = useCallback(() => {
    clearAllData();
    setShowClearConfirm(false);
  }, [clearAllData]);

  return (
    <div className={`glass-card rounded-3xl p-6 md:p-8 flex flex-col gap-8 ${className}`}>
      {/* Header */}
      <div className="flex items-center gap-2.5">
        <Info className="w-5 h-5 text-[var(--primary)]" strokeWidth={2} />
        <h2 className="text-lg font-semibold text-[var(--text)]">Settings</h2>
      </div>

      {/* ── Theme Selector ──────────────────────────────────────────────── */}
      <Section title="Appearance">
        <div className="grid grid-cols-3 gap-3">
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            const isActive = themePref === opt.id;

            return (
              <motion.button
                key={opt.id}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setTheme(opt.id)}
                className={`
                  flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all cursor-pointer select-none
                  ${
                    isActive
                      ? 'border-[var(--primary)] bg-[var(--surface-alt)] shadow-md'
                      : 'border-[var(--border-light)] bg-[var(--surface)] hover:border-[var(--border)]'
                  }
                `}
              >
                <div
                  className={`
                    p-2.5 rounded-full transition-colors
                    ${isActive ? 'bg-[var(--primary)] text-white' : 'bg-[var(--surface-alt)] text-[var(--text-secondary)]'}
                  `}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span
                  className={`text-sm font-semibold ${
                    isActive ? 'text-[var(--text)]' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {opt.label}
                </span>
                <span className="text-[10px] text-[var(--text-secondary)]">{opt.description}</span>
              </motion.button>
            );
          })}
        </div>
        <p className="text-xs text-[var(--text-secondary)]">
          Currently using <span className="font-semibold text-[var(--text)]">{theme}</span> theme
          {themePref === 'system' && ' (auto)'}
        </p>
      </Section>

      {/* Divider */}
      <div className="w-full h-px bg-[var(--border-light)]" />

      {/* ── Storage Usage ───────────────────────────────────────────────── */}
      <Section title="Storage">
        <div className="flex flex-col gap-2 p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border-light)]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
              <HardDrive className="w-4 h-4" />
              <span>Local Storage</span>
            </div>
            <span className="text-sm font-semibold text-[var(--text)]">
              {storage.formatted} / 5 MB
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-[var(--surface-alt)] overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${storagePercent}%` }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className="h-full rounded-full"
              style={{
                background:
                  storagePercent > 80
                    ? '#E29578'
                    : storagePercent > 50
                    ? '#D4A843'
                    : 'var(--primary)',
              }}
            />
          </div>
          <p className="text-[11px] text-[var(--text-secondary)]">
            {storagePercent < 1
              ? 'Plenty of space available'
              : storagePercent > 80
              ? 'Storage is getting full — consider exporting and clearing old data'
              : `${storagePercent.toFixed(1)}% used`}
          </p>
        </div>
      </Section>

      {/* Divider */}
      <div className="w-full h-px bg-[var(--border-light)]" />

      {/* ── Data Management ─────────────────────────────────────────────── */}
      <Section title="Data Management">
        <div className="flex flex-col gap-3">
          {/* Export */}
          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            onClick={exportData}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-2xl bg-[var(--surface)] border border-[var(--border-light)] hover:border-[var(--border)] transition-all cursor-pointer select-none text-left"
          >
            <div className="p-2 rounded-full bg-[var(--surface-alt)]">
              <Download className="w-4 h-4 text-[var(--primary)]" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-[var(--text)]">Export Data</p>
              <p className="text-xs text-[var(--text-secondary)]">
                Download a JSON backup of all your data
              </p>
            </div>
          </motion.button>

          {/* Import */}
          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-2xl bg-[var(--surface)] border border-[var(--border-light)] hover:border-[var(--border)] transition-all cursor-pointer select-none text-left"
          >
            <div className="p-2 rounded-full bg-[var(--surface-alt)]">
              <Upload className="w-4 h-4 text-[var(--accent)]" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-[var(--text)]">Import Data</p>
              <p className="text-xs text-[var(--text-secondary)]">
                Restore from a JSON backup file
              </p>
            </div>
          </motion.button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImport}
            className="hidden"
          />

          {/* Import status toast */}
          <AnimatePresence>
            {importStatus && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className={`px-4 py-2.5 rounded-2xl text-sm font-medium text-center ${
                  importStatus === 'success'
                    ? 'bg-[rgba(132,169,140,0.15)] text-[#84A98C]'
                    : 'bg-[rgba(226,149,120,0.15)] text-[#E29578]'
                }`}
              >
                {importStatus === 'success'
                  ? '✓ Data imported successfully!'
                  : '✗ Import failed. Check file format.'}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Clear Data */}
          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowClearConfirm(true)}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-2xl bg-[var(--surface)] border border-[var(--border-light)] hover:border-[#E29578] transition-all cursor-pointer select-none text-left"
          >
            <div className="p-2 rounded-full bg-[rgba(226,149,120,0.12)]">
              <Trash2 className="w-4 h-4 text-[#E29578]" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-[#E29578]">Clear All Data</p>
              <p className="text-xs text-[var(--text-secondary)]">
                Permanently delete all saved data
              </p>
            </div>
          </motion.button>
        </div>
      </Section>

      {/* ── Clear Confirmation Modal ────────────────────────────────────── */}
      <AnimatePresence>
        {showClearConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)' }}
            onClick={() => setShowClearConfirm(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 20 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm p-6 rounded-3xl bg-[var(--bg)] border border-[var(--border)] shadow-2xl flex flex-col gap-4"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-full bg-[rgba(226,149,120,0.15)]">
                  <AlertTriangle className="w-5 h-5 text-[#E29578]" />
                </div>
                <h3 className="text-base font-semibold text-[var(--text)]">Clear All Data?</h3>
              </div>

              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                This will delete all your journal entries, drawings, moods, and settings.
                This cannot be undone.
              </p>

              <div className="flex gap-3 mt-2">
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setShowClearConfirm(false)}
                  className="flex-1 px-4 py-2.5 rounded-full text-sm font-semibold bg-[var(--surface-alt)] text-[var(--text)] border border-[var(--border-light)] hover:border-[var(--border)] transition-all cursor-pointer"
                >
                  Cancel
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleClearConfirm}
                  className="flex-1 px-4 py-2.5 rounded-full text-sm font-semibold bg-[#E29578] text-white hover:bg-[#d4856a] transition-all cursor-pointer shadow-md"
                >
                  Delete Everything
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Divider */}
      <div className="w-full h-px bg-[var(--border-light)]" />

      {/* ── About ───────────────────────────────────────────────────────── */}
      <Section title="About">
        <div className="flex flex-col gap-2 p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border-light)]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-full bg-[var(--surface-alt)]">
              <Info className="w-4 h-4 text-[var(--primary)]" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--text)]">Brainful</p>
              <p className="text-xs text-[var(--text-secondary)]">v1.0.0</p>
            </div>
          </div>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed mt-1">
            A mindful space for breathing, journaling, and self-reflection.
            Built with care for your mental well-being.
          </p>
          <p className="text-[11px] text-[var(--text-secondary)] mt-1">
            Made with React, Tailwind CSS, and Framer Motion.
          </p>
        </div>
      </Section>
    </div>
  );
}
