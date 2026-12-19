import React from "react";
import {
  Camera,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Mic,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  ArrowLeft,
  Gauge,
} from "lucide-react";
import { Script, ScrollMode, TeleprompterMode } from "../../types";

interface TeleprompterControlsProps {
  scripts: Script[];
  activeScript: Script | null;
  onSelectScript: (script: Script) => void;
  mode: TeleprompterMode;
  onModeChange: (mode: TeleprompterMode) => void;
  scrollMode: ScrollMode;
  onScrollModeChange: (mode: ScrollMode) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onReset: () => void;
  speed: number;
  onSpeedChange: (speed: number) => void;
  progress: number;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  scriptVisible: boolean;
  onToggleScriptVisible: () => void;
  onHideControls: () => void;
  onEmergencyHide: () => void;
  onOpenSettings: () => void;
  onOpenPrivacyInfo: () => void;
  onBack: () => void;
}

export const TeleprompterControls: React.FC<TeleprompterControlsProps> = ({
  scripts,
  activeScript,
  onSelectScript,
  mode,
  onModeChange,
  scrollMode,
  onScrollModeChange,
  isPlaying,
  onTogglePlay,
  onReset,
  speed,
  onSpeedChange,
  progress,
  isFullscreen,
  onToggleFullscreen,
  scriptVisible,
  onToggleScriptVisible,
  onHideControls,
  onEmergencyHide,
  onOpenSettings,
  onOpenPrivacyInfo,
  onBack,
}) => {
  return (
    <>
      {/* Top Floating Bar */}
      <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-xs text-white hover:bg-black/80 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Exit</span>
          </button>

          <select
            value={activeScript?.id ?? ""}
            onChange={(e) => {
              const found = scripts.find((s) => s.id === e.target.value);
              if (found) onSelectScript(found);
            }}
            className="max-w-[180px] sm:max-w-[240px] px-3 py-1.5 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-xs text-white focus:outline-none focus:border-violet-500"
          >
            {scripts.map((s) => (
              <option key={s.id} value={s.id} className="bg-zinc-900 text-white">
                {s.title}
              </option>
            ))}
          </select>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <div className="inline-flex items-center rounded-full bg-black/65 backdrop-blur-md border border-white/15 p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => onModeChange("camera-overlay")}
              title="Camera background + transparent script"
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full transition-colors ${
                mode === "camera-overlay"
                  ? "bg-violet-600 text-white"
                  : "text-zinc-300 hover:text-white"
              }`}
            >
              <Camera className="w-3 h-3" />
              <span className="hidden md:inline">Camera + Script</span>
            </button>
            <button
              type="button"
              onClick={() => onModeChange("plain")}
              title="Plain teleprompter background"
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full transition-colors ${
                mode === "plain"
                  ? "bg-violet-600 text-white"
                  : "text-zinc-300 hover:text-white"
              }`}
            >
              <Monitor className="w-3 h-3" />
              <span className="hidden md:inline">Plain</span>
            </button>
            <button
              type="button"
              onClick={() => onModeChange("camera-only")}
              title="Camera-only preview"
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full transition-colors ${
                mode === "camera-only"
                  ? "bg-violet-600 text-white"
                  : "text-zinc-300 hover:text-white"
              }`}
            >
              <EyeOff className="w-3 h-3" />
              <span className="hidden md:inline">Camera Only</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenPrivacyInfo}
            title="Screen-sharing privacy & emergency hide"
            className="p-2 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-zinc-300 hover:text-white"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            title="Appearance settings"
            className="p-2 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-zinc-300 hover:text-white"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Bottom Floating Control Dock */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[calc(100%-1.5rem)] max-w-3xl pointer-events-auto">
        <div className="px-3 sm:px-4 py-2.5 rounded-2xl bg-black/70 backdrop-blur-xl border border-white/15 shadow-2xl space-y-2">
          {/* Thin progress bar */}
          <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-violet-500 transition-all duration-100"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Transport controls */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onTogglePlay}
                disabled={scrollMode === "voice" || mode === "camera-only"}
                title="Play / Pause (Space)"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white transition-colors"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Start</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onReset}
                title="Reset to beginning (Home)"
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              {/* Scroll mode toggle */}
              <div className="inline-flex rounded-full bg-white/10 p-0.5 text-[11px] ml-1">
                <button
                  type="button"
                  onClick={() => onScrollModeChange("fixed")}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full transition-colors ${
                    scrollMode === "fixed"
                      ? "bg-white text-black font-medium"
                      : "text-zinc-300"
                  }`}
                >
                  <Gauge className="w-3 h-3" />
                  <span className="hidden sm:inline">Fixed</span>
                </button>
                <button
                  type="button"
                  onClick={() => onScrollModeChange("voice")}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full transition-colors ${
                    scrollMode === "voice"
                      ? "bg-violet-600 text-white font-medium"
                      : "text-zinc-300"
                  }`}
                >
                  <Mic className="w-3 h-3" />
                  <span className="hidden sm:inline">Voice Follow</span>
                </button>
              </div>
            </div>

            {/* Speed slider */}
            {scrollMode === "fixed" && (
              <div className="flex items-center gap-2 text-xs text-zinc-300">
                <span className="hidden sm:inline text-zinc-400">Speed</span>
                <input
                  type="range"
                  min={10}
                  max={180}
                  value={speed}
                  onChange={(e) => onSpeedChange(Number(e.target.value))}
                  className="w-20 sm:w-28 accent-violet-500"
                />
                <span className="font-mono text-[11px] w-12 text-right">
                  {speed}px/s
                </span>
              </div>
            )}

            {/* Visibility & Fullscreen */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onToggleScriptVisible}
                title="Hide/Show script (H)"
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-zinc-200 transition-colors"
              >
                {scriptVisible ? (
                  <Eye className="w-3.5 h-3.5" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={onHideControls}
                title="Hide control panel while reading"
                className="px-2.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[11px] text-zinc-200 transition-colors hidden sm:inline-flex"
              >
                Hide UI
              </button>

              <button
                type="button"
                onClick={onEmergencyHide}
                title="Emergency Privacy Hide (P)"
                className="px-2.5 py-1.5 rounded-full bg-red-500/20 hover:bg-red-500/35 text-[11px] text-red-200 transition-colors"
              >
                Panic Hide
              </button>

              <button
                type="button"
                onClick={onToggleFullscreen}
                title="Toggle Fullscreen"
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-zinc-200 transition-colors"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
