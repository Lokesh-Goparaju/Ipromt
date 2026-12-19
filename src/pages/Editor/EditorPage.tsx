import React, { useState } from "react";
import { PanelLeft } from "lucide-react";
import { Script } from "../../types";
import { ScriptLibrary } from "../../components/ScriptLibrary/ScriptLibrary";
import { ScriptEditor } from "../../components/ScriptEditor/ScriptEditor";

interface EditorPageProps {
  scripts: Script[];
  activeScript: Script | null;
  onSelectScript: (script: Script) => void;
  onUpdateScript: (script: Script) => void;
  onCreateScript: () => void;
  onDuplicateScript: (script: Script) => void;
  onDeleteScript: (id: string) => void;
  onRenameScript: (script: Script, title: string) => void;
  onImportFile: (file: File) => Promise<void>;
  onStartTeleprompter: (script: Script) => void;
  onStartRecording: (script: Script) => void;
}

export const EditorPage: React.FC<EditorPageProps> = ({
  scripts,
  activeScript,
  onSelectScript,
  onUpdateScript,
  onCreateScript,
  onDuplicateScript,
  onDeleteScript,
  onRenameScript,
  onImportFile,
  onStartTeleprompter,
  onStartRecording,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="flex h-[calc(100vh-3.5rem)] overflow-hidden relative">
      {/* Mobile toggle */}
      <button
        type="button"
        onClick={() => setSidebarOpen((v) => !v)}
        className="md:hidden fixed bottom-4 left-4 z-30 p-2.5 rounded-full bg-violet-600 text-white shadow-lg"
        title="Toggle Script Library"
      >
        <PanelLeft className="w-4 h-4" />
      </button>

      {/* Library Sidebar */}
      <div
        className={`${
          sidebarOpen ? "w-72 sm:w-80" : "w-0 overflow-hidden"
        } transition-all duration-200 shrink-0 h-full z-20 ${
          sidebarOpen ? "fixed md:static inset-y-14 left-0" : ""
        }`}
      >
        <ScriptLibrary
          scripts={scripts}
          activeScriptId={activeScript?.id ?? null}
          onSelect={(s) => {
            onSelectScript(s);
            if (window.innerWidth < 768) setSidebarOpen(false);
          }}
          onCreate={onCreateScript}
          onDuplicate={onDuplicateScript}
          onDelete={onDeleteScript}
          onRename={onRenameScript}
          onImportFile={onImportFile}
          onLaunchTeleprompter={onStartTeleprompter}
        />
      </div>

      {/* Main Editor */}
      <ScriptEditor
        script={activeScript}
        onChange={onUpdateScript}
        onDuplicate={onDuplicateScript}
        onDelete={onDeleteScript}
        onStartTeleprompter={onStartTeleprompter}
        onStartRecording={onStartRecording}
      />
    </div>
  );
};
