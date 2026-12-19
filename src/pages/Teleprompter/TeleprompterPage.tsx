import React, { useCallback, useEffect, useRef, useState } from "react";
import { Eye, ShieldAlert, X } from "lucide-react";
import {
  AppSettings,
  Script,
  ScrollMode,
  TeleprompterMode,
} from "../../types";
import { useCamera } from "../../hooks/useCamera";
import { useTeleprompter } from "../../hooks/useTeleprompter";
import { useVoiceFollow } from "../../hooks/useVoiceFollow";
import { CameraPreview } from "../../components/CameraPreview/CameraPreview";
import { TeleprompterOverlay } from "../../components/TeleprompterOverlay/TeleprompterOverlay";
import { TeleprompterControls } from "../../components/TeleprompterControls/TeleprompterControls";
import { VoiceFollowIndicator } from "../../components/VoiceFollow/VoiceFollowIndicator";
import { SettingsPanel } from "../../components/SettingsPanel/SettingsPanel";

interface TeleprompterPageProps {
  scripts: Script[];
  activeScript: Script | null;
  onSelectScript: (script: Script) => void;
  settings: AppSettings;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onExit: () => void;
}

export const TeleprompterPage: React.FC<TeleprompterPageProps> = ({
  scripts,
  activeScript,
  onSelectScript,
  settings,
  onUpdateSettings,
  onExit,
}) => {
  const [mode, setMode] = useState<TeleprompterMode>("camera-overlay");
  const [scrollMode, setScrollMode] = useState<ScrollMode>("fixed");
  const [scriptVisible, setScriptVisible] = useState(true);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [emergencyHidden, setEmergencyHidden] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const cameraNeeded = mode !== "plain";
  const camera = useCamera({
    deviceId: settings.preferredCameraId,
    quality: "1080p",
    enabled: cameraNeeded,
  });

  const teleprompter = useTeleprompter({
    scrollContainerRef,
    initialSpeed: settings.defaultScrollSpeed,
    countdownSeconds: settings.countdownSeconds,
    scrollMode,
  });

  const handleVoiceMatch = useCallback(
    (wordIndex: number, totalWords: number) => {
      const el = scrollContainerRef.current;
      if (!el || totalWords <= 0) return;

      const wordEl = el.querySelector<HTMLElement>(
        `[data-word-index="${wordIndex}"]`
      );
      if (wordEl) {
        const containerRect = el.getBoundingClientRect();
        const wordRect = wordEl.getBoundingClientRect();
        const targetOffset =
          el.scrollTop +
          (wordRect.top - containerRect.top) -
          el.clientHeight * 0.45;
        el.scrollTo({
          top: Math.max(0, targetOffset),
          behavior: "smooth",
        });
      } else {
        const maxScroll = el.scrollHeight - el.clientHeight;
        el.scrollTop = (wordIndex / totalWords) * maxScroll;
      }
      teleprompter.updateProgress();
    },
    [teleprompter]
  );

  const voiceFollow = useVoiceFollow({
    scriptContent: activeScript?.content ?? "",
    enabled: scrollMode === "voice" && !emergencyHidden && mode !== "camera-only",
    onMatchWordIndex: handleVoiceMatch,
  });

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await containerRef.current?.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen errors if blocked by browser policy
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const handleEmergencyHide = useCallback(() => {
    setEmergencyHidden((prev) => {
      const next = !prev;
      if (next) {
        teleprompter.pause();
      }
      return next;
    });
  }, [teleprompter]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }

      const keyLower = e.key.toLowerCase();
      const sc = settings.shortcuts;

      if (e.key === sc.playPause || (sc.playPause === " " && e.code === "Space")) {
        e.preventDefault();
        if (!emergencyHidden && scrollMode === "fixed") {
          teleprompter.toggle();
        }
      } else if (e.key === sc.speedUp) {
        e.preventDefault();
        teleprompter.adjustSpeed(6);
      } else if (e.key === sc.speedDown) {
        e.preventDefault();
        teleprompter.adjustSpeed(-6);
      } else if (e.key === sc.reset) {
        e.preventDefault();
        teleprompter.reset();
        voiceFollow.resetPosition();
      } else if (keyLower === sc.toggleOverlay.toLowerCase()) {
        e.preventDefault();
        setScriptVisible((v) => !v);
      } else if (keyLower === sc.emergencyHide.toLowerCase()) {
        e.preventDefault();
        handleEmergencyHide();
      } else if (e.key === sc.exitFullscreen) {
        if (emergencyHidden) {
          setEmergencyHidden(false);
        } else if (document.fullscreenElement) {
          void document.exitFullscreen();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    emergencyHidden,
    handleEmergencyHide,
    scrollMode,
    settings.shortcuts,
    teleprompter,
    voiceFollow,
  ]);

  const handleZoomChange = async (zoom: number) => {
    onUpdateSettings({ cameraZoom: zoom });
    if (camera.zoomCapabilities.supported) {
      await camera.applyHardwareZoom(zoom);
    }
  };

  const showOverlay =
    !emergencyHidden && scriptVisible && mode !== "camera-only";

  return (
    <div
      ref={containerRef}
      className="relative w-full h-screen bg-black overflow-hidden select-none"
    >
      {/* Background Layer: Live Camera or Plain Background */}
      {mode === "plain" ? (
        <div className="absolute inset-0 bg-black" />
      ) : (
        <CameraPreview
          stream={camera.stream}
          mirror={settings.mirrorCamera}
          zoom={settings.cameraZoom}
          hardwareZoomSupported={camera.zoomCapabilities.supported}
          isLoading={camera.isLoading}
          error={camera.error}
          onRetry={() => void camera.startCamera()}
        />
      )}

      {/* Transparent Script Overlay */}
      <TeleprompterOverlay
        content={activeScript?.content ?? ""}
        scrollContainerRef={scrollContainerRef}
        settings={settings}
        visible={showOverlay}
        onScroll={teleprompter.updateProgress}
        highlightedWordIndex={voiceFollow.matchedWordIndex}
        voiceFollowActive={scrollMode === "voice"}
      />

      {/* Countdown Overlay */}
      {teleprompter.countdown !== null && (
        <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
          <div className="w-24 h-24 rounded-full bg-black/70 backdrop-blur-md border border-white/20 flex items-center justify-center text-4xl font-semibold text-white">
            {teleprompter.countdown}
          </div>
        </div>
      )}

      {/* Voice Follow Status Indicator */}
      {!emergencyHidden && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20">
          <VoiceFollowIndicator
            enabled={scrollMode === "voice" && mode !== "camera-only"}
            isSupported={voiceFollow.isSupported}
            isListening={voiceFollow.isListening}
            isSpeaking={voiceFollow.isSpeaking}
            error={voiceFollow.error}
            lastTranscript={voiceFollow.lastTranscript}
          />
        </div>
      )}

      {/* Controls */}
      {!emergencyHidden && controlsVisible && (
        <TeleprompterControls
          scripts={scripts}
          activeScript={activeScript}
          onSelectScript={onSelectScript}
          mode={mode}
          onModeChange={setMode}
          scrollMode={scrollMode}
          onScrollModeChange={(m) => {
            teleprompter.pause();
            setScrollMode(m);
          }}
          isPlaying={teleprompter.isPlaying}
          onTogglePlay={teleprompter.toggle}
          onReset={() => {
            teleprompter.reset();
            voiceFollow.resetPosition();
          }}
          speed={teleprompter.speed}
          onSpeedChange={(s) => {
            teleprompter.setSpeed(s);
            onUpdateSettings({ defaultScrollSpeed: s });
          }}
          progress={teleprompter.progress}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          scriptVisible={scriptVisible}
          onToggleScriptVisible={() => setScriptVisible((v) => !v)}
          onHideControls={() => setControlsVisible(false)}
          onEmergencyHide={handleEmergencyHide}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenPrivacyInfo={() => setPrivacyModalOpen(true)}
          onBack={onExit}
        />
      )}

      {/* Restore UI pill when controls are hidden or emergency-hidden */}
      {(emergencyHidden || !controlsVisible) && (
        <div className="absolute bottom-4 right-4 z-30 flex items-center gap-2">
          {emergencyHidden && (
            <span className="px-2.5 py-1 rounded-full bg-black/60 border border-white/15 text-[11px] text-zinc-300">
              Privacy Mode Active
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              setEmergencyHidden(false);
              setControlsVisible(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-xs text-white hover:bg-black/85"
          >
            <Eye className="w-3.5 h-3.5" />
            Show Studio Controls
          </button>
        </div>
      )}

      {/* Slide-out Appearance Settings */}
      <SettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onUpdate={onUpdateSettings}
        zoomCapabilities={camera.zoomCapabilities}
        onZoomChange={handleZoomChange}
      />

      {/* Screen-Sharing Privacy Modal */}
      {privacyModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-zinc-950 border border-zinc-800 rounded-2xl p-5 space-y-4 text-zinc-100">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0" />
                <h3 className="text-sm font-semibold">
                  Screen-Sharing Privacy Notice
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPrivacyModalOpen(false)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs text-zinc-300 leading-relaxed">
              <p>
                <strong className="text-white">Important Browser Limitation:</strong>{" "}
                A standard web application cannot guarantee that its on-screen text or controls are excluded from screen sharing (Zoom, Google Meet, Microsoft Teams, or browser tab capture).
              </p>
              <p>
                To keep your script private during a call, share only a{" "}
                <strong className="text-white">different window or tab</strong>{" "}
                instead of your entire screen, or press{" "}
                <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 font-mono">
                  {settings.shortcuts.emergencyHide.toUpperCase()}
                </kbd>{" "}
                for instant{" "}
                <strong className="text-white">Panic Hide</strong> (switches immediately to clean camera-only view).
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setPrivacyModalOpen(false);
                  handleEmergencyHide();
                }}
                className="px-3.5 py-2 rounded-lg text-xs font-medium bg-red-600/20 hover:bg-red-600/35 text-red-200 border border-red-500/30"
              >
                Activate Panic Hide
              </button>
              <button
                type="button"
                onClick={() => setPrivacyModalOpen(false)}
                className="px-3.5 py-2 rounded-lg text-xs font-medium bg-violet-600 hover:bg-violet-500 text-white"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
