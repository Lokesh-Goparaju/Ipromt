import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  FileText,
  Play,
  Video,
  Copy,
  Trash2,
} from "lucide-react";
import { Script } from "../../types";
import { countWords, formatSpeakingDuration } from "../../utils/formatters";

interface ScriptEditorProps {
  script: Script | null;
  onChange: (updated: Script) => void;
  onDuplicate: (script: Script) => void;
  onDelete: (id: string) => void;
  onStartTeleprompter: (script: Script) => void;
  onStartRecording: (script: Script) => void;
}

export const ScriptEditor: React.FC<ScriptEditorProps> = ({
  script,
  onChange,
  onDuplicate,
  onDelete,
  onStartTeleprompter,
  onStartRecording,
}) => {
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving">("saved");

  useEffect(() => {
    setSaveStatus("saved");
  }, [script?.id]);

  if (!script) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-[var(--text-muted)]">
        <FileText className="w-10 h-10 mb-3 opacity-40" />
        <p className="text-sm font-medium text-[var(--text-primary)]">
          No script selected
        </p>
        <p className="text-xs mt-1">
          Select a script from the library, create a new one, or import a TXT, PDF, or DOCX file.
        </p>
      </div>
    );
  }

  const words = countWords(script.content);
  const estDuration = formatSpeakingDuration(words);

  const handleTitleChange = (title: string) => {
    setSaveStatus("saving");
    onChange({ ...script, title });
    window.setTimeout(() => setSaveStatus("saved"), 350);
  };

  const handleContentChange = (content: string) => {
    setSaveStatus("saving");
    onChange({ ...script, content });
    window.setTimeout(() => setSaveStatus("saved"), 350);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[var(--bg-primary)]">
      {/* Top Editor Bar */}
      <div className="px-4 sm:px-6 py-3 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <input
            type="text"
            value={script.title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="Script title…"
            className="text-base sm:text-lg font-semibold bg-transparent text-[var(--text-primary)] focus:outline-none border-b border-transparent focus:border-violet-500 pb-0.5 min-w-0 flex-1"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] mr-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            {saveStatus === "saving" ? "Saving…" : "Saved locally"}
          </span>

          <button
            type="button"
            onClick={() => onDuplicate(script)}
            title="Duplicate script"
            className="p-2 rounded-lg border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <Copy className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(script.id)}
            title="Delete script"
            className="p-2 rounded-lg border border-[var(--border-subtle)] hover:border-red-500/50 text-[var(--text-secondary)] hover:text-red-400 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onStartRecording(script)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-primary)] bg-[var(--bg-elevated)] transition-colors"
          >
            <Video className="w-3.5 h-3.5" />
            Record
          </button>

          <button
            type="button"
            onClick={() => onStartTeleprompter(script)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-violet-600 hover:bg-violet-500 text-white transition-colors"
          >
            <Play className="w-3.5 h-3.5" />
            Start Teleprompter
          </button>
        </div>
      </div>

      {/* Textarea */}
      <div className="flex-1 p-4 sm:p-6 overflow-hidden flex flex-col">
        <textarea
          value={script.content}
          onChange={(e) => handleContentChange(e.target.value)}
          placeholder="Write or paste your script here… Use blank lines to separate paragraphs for easier reading on camera."
          className="flex-1 w-full max-w-4xl mx-auto resize-none bg-transparent text-[var(--text-primary)] placeholder:text-[var(--text-muted)] text-sm sm:text-base leading-relaxed focus:outline-none"
        />
      </div>

      {/* Footer Metrics */}
      <div className="px-4 sm:px-6 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex items-center justify-between text-xs text-[var(--text-muted)]">
        <div className="flex items-center gap-4">
          <span>{words} words</span>
          <span>{script.content.length} characters</span>
        </div>
        <div className="inline-flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5" />
          <span>Est. speaking time: {estDuration}</span>
        </div>
      </div>
    </div>
  );
};
