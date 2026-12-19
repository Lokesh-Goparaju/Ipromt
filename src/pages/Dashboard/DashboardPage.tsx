import React, { useRef, useState } from "react";
import {
  Camera,
  Clock,
  FilePlus2,
  FileUp,
  Play,
  Settings2,
  Sliders,
  Sparkles,
  Sun,
  Moon,
  Video,
} from "lucide-react";
import { AppSettings, PageRoute, Script } from "../../types";
import { countWords, formatRelativeDate, formatSpeakingDuration } from "../../utils/formatters";

interface DashboardPageProps {
  scripts: Script[];
  activeScript: Script | null;
  settings: AppSettings;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onCreateScript: () => void;
  onImportFile: (file: File) => Promise<void>;
  onOpenScriptInEditor: (script: Script) => void;
  onStartTeleprompter: (script?: Script) => void;
  onNavigate: (route: PageRoute) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  scripts,
  activeScript,
  settings,
  onUpdateSettings,
  onCreateScript,
  onImportFile,
  onOpenScriptInEditor,
  onStartTeleprompter,
  onNavigate,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const recentScripts = [...scripts]
    .sort((a, b) => b.lastOpenedAt - a.lastOpenedAt)
    .slice(0, 6);

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setImporting(true);
    setImportError(null);
    try {
      await onImportFile(file);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "Import failed.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6 border-b border-[var(--border-subtle)]">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-violet-400">
            <Camera className="w-3.5 h-3.5" />
            <span>Camera-First Studio · Local-First Storage</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
            Teleprompt Studio
          </h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-xl">
            Deliver natural, confident presentations with your script floating transparently over your live camera feed.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onStartTeleprompter(activeScript ?? recentScripts[0])}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-violet-600 hover:bg-violet-500 text-white transition-colors"
          >
            <Play className="w-4 h-4" />
            Start Teleprompter
          </button>

          <button
            type="button"
            onClick={() => onNavigate("recording")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border border-[var(--border-subtle)] hover:border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] transition-colors"
          >
            <Video className="w-4 h-4" />
            Recording Studio
          </button>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={onCreateScript}
          className="flex items-center gap-3.5 p-4 rounded-xl border border-[var(--border-subtle)] hover:border-violet-500/60 bg-[var(--bg-secondary)] text-left transition-colors"
        >
          <div className="w-10 h-10 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-violet-400">
            <FilePlus2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Create New Script
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Write from scratch with auto-save
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={importing}
          className="flex items-center gap-3.5 p-4 rounded-xl border border-[var(--border-subtle)] hover:border-violet-500/60 bg-[var(--bg-secondary)] text-left transition-colors disabled:opacity-60"
        >
          <div className="w-10 h-10 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-primary)]">
            <FileUp className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-medium text-[var(--text-primary)]">
              {importing ? "Importing Document…" : "Import TXT / PDF / DOCX"}
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Extract readable script locally
            </p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md,.pdf,.docx"
            onChange={handleImport}
            className="hidden"
          />
        </button>

        <button
          type="button"
          onClick={() => onNavigate("settings")}
          className="flex items-center gap-3.5 p-4 rounded-xl border border-[var(--border-subtle)] hover:border-violet-500/60 bg-[var(--bg-secondary)] text-left transition-colors"
        >
          <div className="w-10 h-10 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-primary)]">
            <Settings2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Studio Preferences
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Devices, shortcuts, and defaults
            </p>
          </div>
        </button>
      </div>

      {importError && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-400">
          {importError}
        </div>
      )}

      {/* Main Content Grid: Recent Scripts + Quick Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Recent Scripts
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("editor")}
              className="text-xs text-violet-400 hover:text-violet-300"
            >
              View all ({scripts.length})
            </button>
          </div>

          {recentScripts.length === 0 ? (
            <div className="p-8 rounded-xl border border-dashed border-[var(--border-subtle)] text-center text-xs text-[var(--text-muted)]">
              No scripts saved yet. Click "Create New Script" or import a file to begin.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {recentScripts.map((script) => {
                const words = countWords(script.content);
                return (
                  <div
                    key={script.id}
                    onClick={() => onOpenScriptInEditor(script)}
                    className="group p-4 rounded-xl border border-[var(--border-subtle)] hover:border-[var(--border-strong)] bg-[var(--bg-secondary)] cursor-pointer transition-colors flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-medium text-[var(--text-primary)] truncate">
                          {script.title}
                        </h3>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onStartTeleprompter(script);
                          }}
                          title="Launch in Teleprompter"
                          className="p-1.5 rounded-lg bg-violet-600/15 text-violet-400 hover:bg-violet-600 hover:text-white transition-colors shrink-0"
                        >
                          <Play className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-xs text-[var(--text-muted)] line-clamp-2 leading-relaxed">
                        {script.content || "Empty script…"}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
                      <span>{words} words</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatSpeakingDuration(words)} · {formatRelativeDate(script.lastOpenedAt)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick Settings Panel */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[var(--text-secondary)]" />
            Quick Settings
          </h2>

          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--text-secondary)]">Theme</span>
              <div className="inline-flex rounded-lg border border-[var(--border-subtle)] p-0.5 bg-[var(--bg-primary)]">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ theme: "dark" })}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs transition-colors ${
                    settings.theme === "dark"
                      ? "bg-violet-600 text-white"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  <Moon className="w-3 h-3" />
                  Black
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ theme: "light" })}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs transition-colors ${
                    settings.theme === "light"
                      ? "bg-violet-600 text-white"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  <Sun className="w-3 h-3" />
                  Light
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--text-secondary)]">Font Size</span>
                <span className="text-[var(--text-primary)] font-mono">
                  {settings.defaultFontSize}px
                </span>
              </div>
              <input
                type="range"
                min={24}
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
                <span className="text-[var(--text-secondary)]">Scroll Speed</span>
                <span className="text-[var(--text-primary)] font-mono">
                  {settings.defaultScrollSpeed} px/s
                </span>
              </div>
              <input
                type="range"
                min={15}
                max={160}
                value={settings.defaultScrollSpeed}
                onChange={(e) =>
                  onUpdateSettings({ defaultScrollSpeed: Number(e.target.value) })
                }
                className="w-full accent-violet-500"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--text-secondary)]">Text Opacity</span>
                <span className="text-[var(--text-primary)] font-mono">
                  {Math.round(settings.textOpacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={25}
                max={100}
                value={Math.round(settings.textOpacity * 100)}
                onChange={(e) =>
                  onUpdateSettings({ textOpacity: Number(e.target.value) / 100 })
                }
                className="w-full accent-violet-500"
              />
            </div>

            <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between">
              <span className="text-xs text-[var(--text-secondary)]">
                Mirror Camera Preview
              </span>
              <input
                type="checkbox"
                checked={settings.mirrorCamera}
                onChange={(e) =>
                  onUpdateSettings({ mirrorCamera: e.target.checked })
                }
                className="accent-violet-500 w-4 h-4"
              />
            </div>

            <div className="pt-2 border-t border-[var(--border-subtle)] flex items-start gap-2 text-[11px] text-[var(--text-muted)]">
              <Sparkles className="w-3.5 h-3.5 text-violet-400 shrink-0 mt-0.5" />
              <span>
                Voice-follow scrolling and local MP4/WebM recording are ready in Studio mode.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
