import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  Download,
  Film,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Square,
  Trash2,
  Video,
  X,
} from "lucide-react";
import {
  AppSettings,
  RecordingItem,
  RecordingLayout,
  Script,
  VideoQuality,
} from "../../types";
import { useCamera } from "../../hooks/useCamera";
import { useMicrophone } from "../../hooks/useMicrophone";
import { useTeleprompter } from "../../hooks/useTeleprompter";
import { useRecorder } from "../../hooks/useRecorder";
import { CameraPreview } from "../CameraPreview/CameraPreview";
import { TeleprompterOverlay } from "../TeleprompterOverlay/TeleprompterOverlay";
import {
  formatBytes,
  formatRelativeDate,
  formatTimerMs,
} from "../../utils/formatters";

interface RecordingStudioProps {
  scripts: Script[];
  activeScript: Script | null;
  onSelectScript: (script: Script) => void;
  recordings: RecordingItem[];
  onRecordingSaved: (item: RecordingItem) => void;
  onDeleteRecording: (id: string) => void;
  settings: AppSettings;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
}

export const RecordingStudio: React.FC<RecordingStudioProps> = ({
  scripts,
  activeScript,
  onSelectScript,
  recordings,
  onRecordingSaved,
  onDeleteRecording,
  settings,
  onUpdateSettings,
}) => {
  const [quality, setQuality] = useState<VideoQuality>("1080p");
  const [layout, setLayout] = useState<RecordingLayout>("camera-only");
  const [showScriptOnPreview, setShowScriptOnPreview] = useState(true);
  const [previewItem, setPreviewItem] = useState<RecordingItem | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const camera = useCamera({
    deviceId: settings.preferredCameraId,
    quality,
    enabled: true,
  });

  const mic = useMicrophone({
    deviceId: settings.preferredMicId,
    enabled: true,
    monitorLevel: true,
  });

  const teleprompter = useTeleprompter({
    scrollContainerRef,
    initialSpeed: settings.defaultScrollSpeed,
    countdownSeconds: 0,
    scrollMode: "fixed",
  });

  const recorder = useRecorder({
    cameraStream: camera.stream,
    micStream: mic.stream,
    videoElementRef: videoRef,
    layout,
    quality,
    countdownSeconds: settings.countdownSeconds,
    scriptId: activeScript?.id,
    scriptTitle: activeScript?.title,
    overlayConfig: {
      content: activeScript?.content ?? "",
      scrollProgress: teleprompter.progress / 100,
      fontSize: settings.defaultFontSize,
      textOpacity: settings.textOpacity,
      backgroundOpacity: settings.backgroundOpacity,
      textColor: settings.textColor,
      mirrorCamera: settings.mirrorCamera,
      mirrorText: settings.mirrorText,
    },
    onRecordingSaved,
  });

  // Manage Object URL lifecycle for playback preview
  useEffect(() => {
    if (!previewItem) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(previewItem.blob);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [previewItem]);

  const handleDownload = (item: RecordingItem) => {
    const url = URL.createObjectURL(item.blob);
    const a = document.createElement("a");
    const safeName = item.title.replace(/[^a-z0-9-_]+/gi, "_").toLowerCase();
    a.href = url;
    a.download = `${safeName || "recording"}.${item.extension}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Top Studio Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Video className="w-5 h-5 text-violet-400" />
            Recording Studio
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Output format:{" "}
            <span className="font-mono font-medium text-[var(--text-primary)]">
              {recorder.formatInfo.formatLabel}
            </span>{" "}
            · Script and controls are excluded unless you choose a script-overlay layout.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeScript?.id ?? ""}
            onChange={(e) => {
              const found = scripts.find((s) => s.id === e.target.value);
              if (found) onSelectScript(found);
            }}
            className="px-3 py-1.5 rounded-lg text-xs bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-violet-500"
          >
            {scripts.map((s) => (
              <option key={s.id} value={s.id}>
                Script: {s.title}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={showScriptOnPreview}
              onChange={(e) => setShowScriptOnPreview(e.target.checked)}
              className="accent-violet-500"
            />
            Show Script Overlay
          </label>
        </div>
      </div>

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 cols: Live Camera Preview + Transport */}
        <div className="lg:col-span-2 space-y-4">
          <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-black">
            <CameraPreview
              stream={camera.stream}
              videoRef={videoRef}
              mirror={settings.mirrorCamera}
              zoom={settings.cameraZoom}
              hardwareZoomSupported={camera.zoomCapabilities.supported}
              isLoading={camera.isLoading}
              error={camera.error}
              onRetry={() => void camera.startCamera()}
            />

            {showScriptOnPreview && activeScript && (
              <TeleprompterOverlay
                content={activeScript.content}
                scrollContainerRef={scrollContainerRef}
                settings={settings}
                visible={true}
                onScroll={teleprompter.updateProgress}
              />
            )}

            {/* Recording Status Badge */}
            {(recorder.state === "recording" || recorder.state === "paused") && (
              <div className="absolute top-3 left-3 z-20 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/75 backdrop-blur-md border border-white/15 text-xs font-mono text-white">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    recorder.state === "recording"
                      ? "bg-red-500 animate-pulse"
                      : "bg-amber-400"
                  }`}
                />
                <span>
                  {recorder.state === "paused" ? "PAUSED" : "REC"}{" "}
                  {formatTimerMs(recorder.elapsedMs)}
                </span>
              </div>
            )}

            {/* Countdown Overlay */}
            {recorder.countdown !== null && (
              <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/40">
                <div className="w-20 h-20 rounded-full bg-black/80 border border-white/20 flex items-center justify-center text-3xl font-semibold text-white">
                  {recorder.countdown}
                </div>
              </div>
            )}
          </div>

          {/* Recording & Teleprompter Controls */}
          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {recorder.state === "idle" && (
                <button
                  type="button"
                  onClick={recorder.startRecording}
                  disabled={!camera.stream}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white transition-colors"
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
                  Start Recording
                </button>
              )}

              {recorder.state === "countdown" && (
                <button
                  type="button"
                  onClick={recorder.stopRecording}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-zinc-800 text-white"
                >
                  Cancel Countdown ({recorder.countdown})
                </button>
              )}

              {(recorder.state === "recording" || recorder.state === "paused") && (
                <>
                  {recorder.state === "recording" ? (
                    <button
                      type="button"
                      onClick={recorder.pauseRecording}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                    >
                      <Pause className="w-3.5 h-3.5" />
                      Pause
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={recorder.resumeRecording}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-violet-600 text-white"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Resume
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      recorder.stopRecording();
                      teleprompter.pause();
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-red-600 hover:bg-red-500 text-white"
                  >
                    <Square className="w-3.5 h-3.5" />
                    Stop & Save
                  </button>
                </>
              )}
            </div>

            {/* Mini Script Scroll Transport */}
            {showScriptOnPreview && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={teleprompter.toggle}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                >
                  {teleprompter.isPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      Pause Script
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      Scroll Script
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={teleprompter.reset}
                  title="Reset script"
                  className="p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {(recorder.error || mic.error) && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-400">
              {recorder.error || mic.error}
            </div>
          )}
        </div>

        {/* Right Col: Device, Quality & Layout Options */}
        <div className="space-y-4">
          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-4 text-xs">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Studio Setup
            </h2>

            {/* Camera Device */}
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                <Camera className="w-3.5 h-3.5" />
                Webcam
              </label>
              <select
                value={camera.activeDeviceId}
                onChange={(e) => {
                  onUpdateSettings({ preferredCameraId: e.target.value });
                  void camera.startCamera(e.target.value, quality);
                }}
                disabled={recorder.state !== "idle"}
                className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--text-primary)] disabled:opacity-50"
              >
                {camera.devices.length === 0 && (
                  <option value="">Default Camera</option>
                )}
                {camera.devices.map((d, idx) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label || `Camera ${idx + 1}`}
                  </option>
                ))}
              </select>
            </div>

            {/* Microphone Device + Meter */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <Mic className="w-3.5 h-3.5" />
                  Microphone
                </label>
                <button
                  type="button"
                  onClick={mic.toggleMute}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] ${
                    mic.isMuted
                      ? "bg-red-500/20 text-red-400"
                      : "bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                  }`}
                >
                  {mic.isMuted ? (
                    <>
                      <MicOff className="w-3 h-3" /> Muted
                    </>
                  ) : (
                    <>
                      <Mic className="w-3 h-3" /> Live
                    </>
                  )}
                </button>
              </div>
              <select
                value={mic.activeDeviceId}
                onChange={(e) => {
                  onUpdateSettings({ preferredMicId: e.target.value });
                  void mic.startMic(e.target.value);
                }}
                disabled={recorder.state !== "idle"}
                className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--text-primary)] disabled:opacity-50"
              >
                {mic.devices.length === 0 && (
                  <option value="">Default Microphone</option>
                )}
                {mic.devices.map((d, idx) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label || `Microphone ${idx + 1}`}
                  </option>
                ))}
              </select>
              {/* Audio level bar */}
              <div className="w-full h-1.5 rounded-full bg-[var(--bg-primary)] overflow-hidden">
                <div
                  className="h-full bg-violet-500 transition-all duration-75"
                  style={{
                    width: `${mic.isMuted ? 0 : Math.round(mic.audioLevel * 100)}%`,
                  }}
                />
              </div>
            </div>

            {/* Video Quality */}
            <div className="space-y-1.5">
              <span className="text-[var(--text-secondary)] block">
                Video Quality
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(["720p", "1080p", "4k"] as VideoQuality[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={recorder.state !== "idle"}
                    onClick={() => setQuality(q)}
                    className={`py-1.5 rounded-lg border text-xs uppercase transition-colors ${
                      quality === q
                        ? "border-violet-500 bg-violet-600/20 text-[var(--text-primary)] font-medium"
                        : "border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-secondary)]"
                    } disabled:opacity-50`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Recording Layout */}
            <div className="space-y-1.5">
              <span className="text-[var(--text-secondary)] block">
                Recording Layout
              </span>
              <div className="space-y-1.5">
                {[
                  {
                    id: "camera-only" as RecordingLayout,
                    label: "Camera Only (Recommended)",
                    desc: "Clean video without script or controls",
                  },
                  {
                    id: "camera-script" as RecordingLayout,
                    label: "Camera + Script Overlay",
                    desc: "Includes transparent script text in video",
                  },
                  {
                    id: "camera-script-controls" as RecordingLayout,
                    label: "Camera + Script + Studio HUD",
                    desc: "Includes script text and REC timer",
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={recorder.state !== "idle"}
                    onClick={() => setLayout(opt.id)}
                    className={`w-full text-left p-2.5 rounded-lg border transition-colors ${
                      layout === opt.id
                        ? "border-violet-500 bg-violet-600/15"
                        : "border-[var(--border-subtle)] bg-[var(--bg-primary)]"
                    } disabled:opacity-50`}
                  >
                    <p className="font-medium text-[var(--text-primary)]">
                      {opt.label}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {opt.desc}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recording History */}
      <div className="space-y-3 pt-2">
        <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
          <Film className="w-4 h-4 text-[var(--text-secondary)]" />
          Local Recordings ({recordings.length})
        </h2>

        {recordings.length === 0 ? (
          <div className="p-8 rounded-xl border border-dashed border-[var(--border-subtle)] text-center text-xs text-[var(--text-muted)]">
            No recordings yet. Recorded videos are stored locally in your browser's IndexedDB.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {recordings.map((rec) => (
              <div
                key={rec.id}
                className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-xs font-medium text-[var(--text-primary)] truncate">
                      {rec.title}
                    </h3>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] shrink-0">
                      {rec.formatLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {formatTimerMs(rec.durationMs)} · {formatBytes(rec.sizeBytes)} ·{" "}
                    {rec.quality} · {formatRelativeDate(rec.createdAt)}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => setPreviewItem(rec)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-violet-600 hover:bg-violet-500 text-white"
                  >
                    <Play className="w-3 h-3" />
                    Preview
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleDownload(rec)}
                      title={`Download .${rec.extension}`}
                      className="p-1.5 rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRecording(rec.id)}
                      title="Delete recording"
                      className="p-1.5 rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Playback Modal */}
      {previewItem && previewUrl && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-3xl w-full bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">
            <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-white">
                  {previewItem.title}
                </h3>
                <p className="text-[11px] text-zinc-400">
                  {previewItem.formatLabel} · {previewItem.quality} ·{" "}
                  {formatBytes(previewItem.sizeBytes)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-black aspect-video">
              <video
                src={previewUrl}
                controls
                autoPlay
                className="w-full h-full"
              />
            </div>
            <div className="px-4 py-3 border-t border-zinc-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => handleDownload(previewItem)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-violet-600 hover:bg-violet-500 text-white"
              >
                <Download className="w-3.5 h-3.5" />
                Download .{previewItem.extension}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
