import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  FileText,
  Home,
  Settings,
  Video,
  Sun,
  Moon,
} from "lucide-react";
import {
  AppSettings,
  DEFAULT_SETTINGS,
  PageRoute,
  RecordingItem,
  Script,
} from "./types";
import {
  clearAllData,
  createScript,
  deleteRecording,
  deleteScript,
  duplicateScript,
  getAllRecordings,
  getAllScripts,
  getSettings,
  saveScript,
  saveSettings,
  touchScriptOpened,
} from "./services/storage";
import { importDocument } from "./services/documentImport";
import { DashboardPage } from "./pages/Dashboard/DashboardPage";
import { EditorPage } from "./pages/Editor/EditorPage";
import { TeleprompterPage } from "./pages/Teleprompter/TeleprompterPage";
import { RecordingPage } from "./pages/Recording/RecordingPage";
import { SettingsPage } from "./pages/Settings/SettingsPage";

export function App() {
  const [route, setRoute] = useState<PageRoute>("dashboard");
  const [scripts, setScripts] = useState<Script[]>([]);
  const [activeScriptId, setActiveScriptId] = useState<string | null>(null);
  const [recordings, setRecordings] = useState<RecordingItem[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  const saveTimerRef = useRef<number | null>(null);

  const loadInitialData = useCallback(async () => {
    setLoading(true);
    try {
      const [loadedScripts, loadedRecs, loadedSettings] = await Promise.all([
        getAllScripts(),
        getAllRecordings(),
        getSettings(),
      ]);
      setScripts(loadedScripts);
      setRecordings(loadedRecs);
      setSettings(loadedSettings);
      if (loadedScripts.length > 0) {
        setActiveScriptId(loadedScripts[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInitialData();
  }, [loadInitialData]);

  // Apply theme class on <html>
  useEffect(() => {
    const html = document.documentElement;
    if (settings.theme === "dark") {
      html.classList.add("dark");
    } else {
      html.classList.remove("dark");
    }
  }, [settings.theme]);

  const activeScript =
    scripts.find((s) => s.id === activeScriptId) ?? scripts[0] ?? null;

  const handleUpdateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      void saveSettings(next);
      return next;
    });
  }, []);

  const handleSelectScript = useCallback(async (script: Script) => {
    setActiveScriptId(script.id);
    const touched = await touchScriptOpened(script);
    setScripts((prev) =>
      prev.map((s) => (s.id === touched.id ? touched : s))
    );
  }, []);

  const handleCreateScript = useCallback(async () => {
    const created = await createScript("Untitled Script", "");
    setScripts((prev) => [created, ...prev]);
    setActiveScriptId(created.id);
    setRoute("editor");
  }, []);

  const handleUpdateScript = useCallback((updated: Script) => {
    setScripts((prev) =>
      prev.map((s) =>
        s.id === updated.id ? { ...updated, updatedAt: Date.now() } : s
      )
    );
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      void saveScript(updated);
    }, 300);
  }, []);

  const handleDuplicateScript = useCallback(async (script: Script) => {
    const copy = await duplicateScript(script);
    setScripts((prev) => [copy, ...prev]);
    setActiveScriptId(copy.id);
  }, []);

  const handleDeleteScript = useCallback(
    async (id: string) => {
      await deleteScript(id);
      setScripts((prev) => {
        const remaining = prev.filter((s) => s.id !== id);
        if (activeScriptId === id) {
          setActiveScriptId(remaining[0]?.id ?? null);
        }
        return remaining;
      });
    },
    [activeScriptId]
  );

  const handleRenameScript = useCallback(
    async (script: Script, newTitle: string) => {
      const saved = await saveScript({ ...script, title: newTitle });
      setScripts((prev) => prev.map((s) => (s.id === saved.id ? saved : s)));
    },
    []
  );

  const handleImportFile = useCallback(async (file: File) => {
    const imported = await importDocument(file);
    const created = await createScript(imported.title, imported.content);
    setScripts((prev) => [created, ...prev]);
    setActiveScriptId(created.id);
    setRoute("editor");
  }, []);

  const handleStartTeleprompter = useCallback(
    async (script?: Script) => {
      if (script) {
        await handleSelectScript(script);
      }
      setRoute("teleprompter");
    },
    [handleSelectScript]
  );

  const handleRecordingSaved = useCallback((item: RecordingItem) => {
    setRecordings((prev) => [item, ...prev]);
  }, []);

  const handleDeleteRecording = useCallback(async (id: string) => {
    await deleteRecording(id);
    setRecordings((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const handleClearAllData = useCallback(async () => {
    await clearAllData();
    await loadInitialData();
  }, [loadInitialData]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] flex items-center justify-center">
        <div className="w-7 h-7 border-2 border-zinc-700 border-t-violet-500 rounded-full animate-spin" />
      </div>
    );
  }

  // Full-bleed Camera-First Teleprompter Studio
  if (route === "teleprompter") {
    return (
      <TeleprompterPage
        scripts={scripts}
        activeScript={activeScript}
        onSelectScript={(s) => void handleSelectScript(s)}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onExit={() => setRoute("dashboard")}
      />
    );
  }

  const navItems: Array<{
    id: PageRoute;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: "dashboard", label: "Dashboard", icon: <Home className="w-4 h-4" /> },
    { id: "editor", label: "Scripts", icon: <FileText className="w-4 h-4" /> },
    {
      id: "teleprompter",
      label: "Teleprompter",
      icon: <Camera className="w-4 h-4" />,
    },
    { id: "recording", label: "Recording", icon: <Video className="w-4 h-4" /> },
    {
      id: "settings",
      label: "Settings",
      icon: <Settings className="w-4 h-4" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col">
      {/* Top Studio Navbar */}
      <header className="h-14 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/90 backdrop-blur-md sticky top-0 z-30 px-4 sm:px-6 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setRoute("dashboard")}
          className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-[var(--text-primary)]"
        >
          <span className="w-7 h-7 rounded-lg bg-violet-600 flex items-center justify-center text-white">
            <Camera className="w-4 h-4" />
          </span>
          <span>Teleprompt Studio</span>
        </button>

        <nav className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {navItems.map((item) => {
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setRoute(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? "bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {item.icon}
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() =>
            handleUpdateSettings({
              theme: settings.theme === "dark" ? "light" : "dark",
            })
          }
          title="Toggle Black / Light Theme"
          className="p-2 rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          {settings.theme === "dark" ? (
            <Sun className="w-4 h-4" />
          ) : (
            <Moon className="w-4 h-4" />
          )}
        </button>
      </header>

      {/* Active Page */}
      <main className="flex-1">
        {route === "dashboard" && (
          <DashboardPage
            scripts={scripts}
            activeScript={activeScript}
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onCreateScript={() => void handleCreateScript()}
            onImportFile={handleImportFile}
            onOpenScriptInEditor={(s) => {
              void handleSelectScript(s);
              setRoute("editor");
            }}
            onStartTeleprompter={(s) => void handleStartTeleprompter(s)}
            onNavigate={setRoute}
          />
        )}

        {route === "editor" && (
          <EditorPage
            scripts={scripts}
            activeScript={activeScript}
            onSelectScript={(s) => void handleSelectScript(s)}
            onUpdateScript={handleUpdateScript}
            onCreateScript={() => void handleCreateScript()}
            onDuplicateScript={(s) => void handleDuplicateScript(s)}
            onDeleteScript={(id) => void handleDeleteScript(id)}
            onRenameScript={(s, t) => void handleRenameScript(s, t)}
            onImportFile={handleImportFile}
            onStartTeleprompter={(s) => void handleStartTeleprompter(s)}
            onStartRecording={(s) => {
              void handleSelectScript(s);
              setRoute("recording");
            }}
          />
        )}

        {route === "recording" && (
          <RecordingPage
            scripts={scripts}
            activeScript={activeScript}
            onSelectScript={(s) => void handleSelectScript(s)}
            recordings={recordings}
            onRecordingSaved={handleRecordingSaved}
            onDeleteRecording={(id) => void handleDeleteRecording(id)}
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
          />
        )}

        {route === "settings" && (
          <SettingsPage
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onClearAllData={handleClearAllData}
          />
        )}
      </main>
    </div>
  );
}

export default App;
