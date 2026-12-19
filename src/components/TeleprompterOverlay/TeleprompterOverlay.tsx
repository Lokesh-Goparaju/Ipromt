import React from "react";
import { AppSettings } from "../../types";

interface TeleprompterOverlayProps {
  content: string;
  scrollContainerRef: React.RefObject<HTMLDivElement>;
  settings: AppSettings;
  visible: boolean;
  onScroll?: () => void;
  highlightedWordIndex?: number;
  voiceFollowActive?: boolean;
}

export const TeleprompterOverlay: React.FC<TeleprompterOverlayProps> = ({
  content,
  scrollContainerRef,
  settings,
  visible,
  onScroll,
  highlightedWordIndex = -1,
  voiceFollowActive = false,
}) => {
  if (!visible) return null;

  const positionClasses =
    settings.overlayPosition === "top"
      ? "items-start pt-14"
      : settings.overlayPosition === "bottom"
      ? "items-end pb-24"
      : "items-center";

  const alignClass =
    settings.textAlignment === "left"
      ? "text-left"
      : settings.textAlignment === "right"
      ? "text-right"
      : "text-center";

  const paragraphs = content.split(/\n/);
  let runningWordCounter = 0;

  return (
    <div
      className={`absolute inset-0 z-10 flex justify-center pointer-events-none px-4 ${positionClasses}`}
    >
      <div
        className="relative pointer-events-auto transition-all duration-200 rounded-2xl"
        style={{
          width: `${settings.textWidthPercent}%`,
          maxWidth: "100%",
          height: "62vh",
          backgroundColor:
            settings.backgroundOpacity > 0
              ? `rgba(0, 0, 0, ${settings.backgroundOpacity})`
              : "transparent",
        }}
      >
        {/* Subtle center reading guide line when lineHighlight is enabled */}
        {settings.lineHighlight && (
          <div
            className="pointer-events-none absolute left-0 right-0 top-1/2 -translate-y-1/2 h-14 border-y border-white/20 bg-white/[0.04] rounded-lg"
            aria-hidden="true"
          />
        )}

        <div
          ref={scrollContainerRef}
          onScroll={onScroll}
          className="w-full h-full overflow-y-auto no-scrollbar px-4 sm:px-6"
          style={{
            transform: settings.mirrorText ? "scaleX(-1)" : undefined,
            maskImage:
              "linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)",
          }}
        >
          {/* Top spacer so first line starts near center guide */}
          <div className="h-[26vh]" />

          <div
            className={`font-medium select-none ${alignClass}`}
            style={{
              fontSize: `${settings.defaultFontSize}px`,
              lineHeight: settings.lineHeight,
              color: settings.textColor,
              opacity: settings.textOpacity,
              textShadow:
                "0 2px 10px rgba(0, 0, 0, 0.85), 0 1px 3px rgba(0, 0, 0, 0.9)",
            }}
          >
            {content.trim().length === 0 ? (
              <p className="text-lg text-zinc-300/80 italic">
                This script is empty. Add text in the Script Editor.
              </p>
            ) : (
              paragraphs.map((para, pIdx) => {
                if (!para.trim()) {
                  return <div key={pIdx} className="h-5" />;
                }
                const words = para.trim().split(/\s+/);
                return (
                  <p key={pIdx} className="mb-4">
                    {words.map((word, wIdx) => {
                      const globalIdx = runningWordCounter++;
                      const isCurrent =
                        voiceFollowActive && globalIdx === highlightedWordIndex;
                      const isPast =
                        voiceFollowActive &&
                        highlightedWordIndex >= 0 &&
                        globalIdx < highlightedWordIndex;

                      return (
                        <span
                          key={`${pIdx}-${wIdx}`}
                          data-word-index={globalIdx}
                          className={`inline-block mr-[0.28em] transition-opacity duration-150 ${
                            isCurrent
                              ? "underline decoration-violet-400 decoration-2 underline-offset-4"
                              : isPast
                              ? "opacity-55"
                              : ""
                          }`}
                        >
                          {word}
                        </span>
                      );
                    })}
                  </p>
                );
              })
            )}
          </div>

          {/* Bottom spacer so last line can scroll to center */}
          <div className="h-[32vh]" />
        </div>
      </div>
    </div>
  );
};
