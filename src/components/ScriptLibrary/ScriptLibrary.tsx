import React, { useMemo, useRef, useState } from "react";
import {
  Copy,
  FilePlus2,
  FileUp,
  Play,
  Search,
  Trash2,
  Edit3,
  Check,
  X,
} from "lucide-react";
import { Script } from "../../types";
import { countWords, formatRelativeDate } from "../../utils/formatters";

interface ScriptLibraryProps {
  scripts: Script[];
  activeScriptId: string | null;
  onSelect: (script: Script) => void;
  onCreate: () => void;
  onDuplicate: (script: Script) => void;
  onDelete: (id: string) => void;
  onRename: (script: Script, newTitle: string) => void;
  onImportFile: (file: File) => Promise<void>;
  onLaunchTeleprompter?: (script: Script) => void;
}

export const ScriptLibrary: React.FC<ScriptLibraryProps> = ({
  scripts,
  activeScriptId,
  onSelect,
  onCreate,
  onDuplicate,
  onDelete,
  onRename,
  onImportFile,
  onLaunchTeleprompter,
}) => {
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return scripts;
    return scripts.filter(
      (s) =>
        s.title.toLowerCase().includes(q) || s.content.toLowerCase().includes(q)
    );
  }, [query, scripts]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setImporting(true);
    setImportError(null);
    try {
      await onImportFile(file);
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : "Failed to import document."
      );
    } finally {
      setImporting(false);
    }
  };

  const startRename = (script: Script, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(script.id);
    setDraftTitle(script.title);
  };

  const commitRename = (script: Script, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const cleaned = draftTitle.trim();
    if (cleaned && cleaned !== script.title) {
      onRename(script, cleaned);
    }
    setEditingId(null);
  };

  return (
    <div className="flex flex-col h-full border-r border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
      <div className="p-3.5 border-b border-[var(--border-subtle)] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Scripts ({scripts.length})
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={importing}
              title="Import TXT, PDF, or DOCX"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-primary)] bg-[var(--bg-elevated)] transition-colors disabled:opacity-50"
            >
              <FileUp className="w-3.5 h-3.5" />
              {importing ? "Importing…" : "Import"}
            </button>
            <button
              type="button"
              onClick={onCreate}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-violet-600 hover:bg-violet-500 text-white transition-colors"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              New
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md,.pdf,.docx,text/plain,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search scripts…"
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-[var(--bg-primary)] border border-[var(--border-subtle)] focus:border-violet-500 focus:outline-none text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
        </div>

        {importError && (
          <div className="p-2 rounded-lg bg-red-500/10 border border-red-500/30 text-[11px] text-red-400 flex items-start justify-between gap-2">
            <span>{importError}</span>
            <button
              type="button"
              onClick={() => setImportError(null)}
              className="text-red-300 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {filtered.length === 0 ? (
          <div className="text-center py-10 px-4 text-xs text-[var(--text-muted)]">
            {query ? "No scripts match your search." : "No scripts yet. Create or import one."}
          </div>
        ) : (
          filtered.map((script) => {
            const isActive = script.id === activeScriptId;
            const isEditing = editingId === script.id;
            const words = countWords(script.content);

            return (
              <div
                key={script.id}
                onClick={() => onSelect(script)}
                className={`group rounded-lg p-2.5 cursor-pointer border transition-colors ${
                  isActive
                    ? "bg-[var(--bg-elevated)] border-violet-500/60"
                    : "border-transparent hover:bg-[var(--bg-elevated)]/70 hover:border-[var(--border-subtle)]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  {isEditing ? (
                    <div
                      className="flex items-center gap-1 flex-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="text"
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") commitRename(script);
                          if (e.key === "Escape") setEditingId(null);
                        }}
                        autoFocus
                        className="flex-1 px-2 py-0.5 text-xs rounded bg-[var(--bg-primary)] border border-violet-500 text-[var(--text-primary)] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={(e) => commitRename(script, e)}
                        className="p-1 text-emerald-400 hover:text-emerald-300"
                        title="Save title"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                        {script.title}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        {words} words · {formatRelativeDate(script.updatedAt)}
                      </p>
                    </div>
                  )}

                  {!isEditing && (
                    <div className="flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      {onLaunchTeleprompter && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onLaunchTeleprompter(script);
                          }}
                          title="Start Teleprompter"
                          className="p-1 rounded text-violet-400 hover:bg-violet-500/15"
                        >
                          <Play className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => startRename(script, e)}
                        title="Rename"
                        className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDuplicate(script);
                        }}
                        title="Duplicate"
                        className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDelete(script.id);
                        }}
                        title="Delete"
                        className="p-1 rounded text-[var(--text-secondary)] hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
