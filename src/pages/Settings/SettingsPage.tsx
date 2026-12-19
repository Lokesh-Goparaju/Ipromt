import React, { useEffect, useState } from "react";
import {
  Camera,
  Keyboard,
  Mic,
  Moon,
  Sparkles,
  Sun,
  Trash2,
} from "lucide-react";
import { AppSettings, DEFAULT_SHORTCUTS, KeyboardShortcuts } from "../../types";

interface SettingsPageProps {
  settings: AppSettings;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onClearAllData: () => Promise<void>;
}

const SHORTCUT_LABELS: Array<{ key: keyof KeyboardShortcuts; label: string }> = [
  { key: "playPause", label: "Play / Pause" },
  { key: "speedUp", label: "Increase Speed" },
  { key: "speedDown", label: "Decrease Speed" },
  { key: "reset", label: "Reset to Beginning" },
  { key: "toggleOverlay", label: "Hide / Show Script Overlay" },
  { key: "emergencyHide", label: "Emergency Privacy Hide" },
  { key: "exitFullscreen", label: "Exit Fullscreen / Privacy" },
];

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  onUpdateSettings,
  onClearAllData,
}) => {
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
  const [capturingKey, setCapturingKey] = useState<keyof KeyboardShortcuts | null>(
    null
  );
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    navigator.mediaDevices
      ?.enumerateDevices?.()
      .then((all) => {
        setVideoDevices(all.filter((d) => d.kind === "videoinput"));
        setAudioDevices(all.filter((d) => d.kind === "audioinput"));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!capturingKey) return;
    const handler = (e: KeyboardEvent) => {
      e.preventDefault();
      const value = e.key === " " ? " " : e.key;
      onUpdateSettings({
        shortcuts: {
          ...settings.shortcuts,
          [capturingKey]: value,
        },
      });
      setCapturingKey(null);
    };
    window.addEventListener("keydown", handler, { once: true });
    return () => window.removeEventListener("keydown", handler);
  }, [capturingKey, onUpdateSettings, settings.shortcuts]);

  const formatShortcutDisplay = (k: string) =>
    k === " " ? "Space" : k.length === 1 ? k.toUpperCase() : k;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="pb-4 border-b border-[var(--border-subtle)]">
        <h1 className="text-xl font-semibold text-[var(--text-primary)]">
          Settings
        </h1>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          All preferences, shortcuts, scripts, and recordings are stored locally in your browser.
        </p>
      </div>

      {/* Theme & Defaults */}
      <section className="p-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-4">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Appearance & Teleprompter Defaults
        </h2>

        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[var(--text-primary)]">
              Interface Theme
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Pure black studio theme is recommended for recording.
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] p-0.5 bg-[var(--bg-primary)]">
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: "dark" })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs ${
                settings.theme === "dark"
                  ? "bg-violet-600 text-white"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              Black
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: "light" })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs ${
                settings.theme === "light"
                  ? "bg-violet-600 text-white"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              Light
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border-subtle)]">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--text-secondary)]">Default Font Size</span>
              <span className="font-mono">{settings.defaultFontSize}px</span>
            </div>
            <input
              type="range"
              min={22}
              max={72}
              value={settings.defaultFontSize}
              onChange={(e) =>
                onUpdateSettings({ defaultFontSize: Number(e.target.value) })
              }
              className="w-full accent-violet-500"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--text-secondary)]">Default Scroll Speed</span>
              <span className="font-mono">{settings.defaultScrollSpeed} px/s</span>
            </div>
            <input
              type="range"
              min={10}
              max={180}
              value={settings.defaultScrollSpeed}
              onChange={(e) =>
                onUpdateSettings({ defaultScrollSpeed: Number(e.target.value) })
              }
              className="w-full accent-violet-500"
            />
          </div>
        </div>
      </section>

      {/* Hardware Preferences */}
      <section className="p-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-4">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Camera & Microphone Preferences
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-[var(--text-secondary)]">
              <Camera className="w-3.5 h-3.5" />
              Preferred Camera
            </label>
            <select
              value={settings.preferredCameraId}
              onChange={(e) =>
                onUpdateSettings({ preferredCameraId: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
            >
              <option value="">System Default</option>
              {videoDevices.map((d, i) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label || `Camera ${i + 1}`}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-[var(--text-secondary)]">
              <Mic className="w-3.5 h-3.5" />
              Preferred Microphone
            </label>
            <select
              value={settings.preferredMicId}
              onChange={(e) =>
                onUpdateSettings({ preferredMicId: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
            >
              <option value="">System Default</option>
              {audioDevices.map((d, i) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label || `Microphone ${i + 1}`}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Keyboard Shortcuts */}
      <section className="p-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-[var(--text-secondary)]" />
            Keyboard Shortcuts
          </h2>
          <button
            type="button"
            onClick={() => onUpdateSettings({ shortcuts: DEFAULT_SHORTCUTS })}
            className="text-xs text-violet-400 hover:text-violet-300"
          >
            Reset Defaults
          </button>
        </div>

        <div className="divide-y divide-[var(--border-subtle)] text-xs">
          {SHORTCUT_LABELS.map(({ key, label }) => (
            <div
              key={key}
              className="py-2.5 flex items-center justify-between gap-4"
            >
              <span className="text-[var(--text-secondary)]">{label}</span>
              <button
                type="button"
                onClick={() => setCapturingKey(key)}
                className={`px-3 py-1 rounded-md border font-mono text-[11px] transition-colors ${
                  capturingKey === key
                    ? "border-violet-500 bg-violet-600/20 text-violet-300"
                    : "border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-primary)]"
                }`}
              >
                {capturingKey === key
                  ? "Press a key…"
                  : formatShortcutDisplay(settings.shortcuts[key])}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Future AI Architecture */}
      <section className="p-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-2">
        <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-violet-400" />
          Modular AI Post-Processing Architecture
        </h2>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Teleprompt Studio includes modular pipeline interfaces for future post-processing features—AI eye-contact correction, gaze detection, filler-word analysis, speaking pace feedback, and automatic subtitles—without adding cloud dependencies or slowing down live recording.
        </p>
      </section>

      {/* Local Data Management */}
      <section className="p-5 rounded-xl border border-red-500/25 bg-[var(--bg-secondary)] space-y-3">
        <h2 className="text-sm font-semibold text-red-400">
          Local Data Management
        </h2>
        <p className="text-xs text-[var(--text-secondary)]">
          Clear all locally stored scripts, recordings, and preferences from IndexedDB.
        </p>
        {!confirmClear ? (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-red-500/40 text-red-400 hover:bg-red-500/10"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear All Local Data
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                await onClearAllData();
                setConfirmClear(false);
              }}
              className="px-3.5 py-2 rounded-lg text-xs font-medium bg-red-600 hover:bg-red-500 text-white"
            >
              Confirm Delete Everything
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="px-3.5 py-2 rounded-lg text-xs border border-[var(--border-subtle)] text-[var(--text-secondary)]"
            >
              Cancel
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
