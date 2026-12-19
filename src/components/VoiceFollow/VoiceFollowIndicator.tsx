import React from "react";
import { Mic, MicOff, AlertCircle } from "lucide-react";

interface VoiceFollowIndicatorProps {
  enabled: boolean;
  isSupported: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  error: string | null;
  lastTranscript: string;
}

export const VoiceFollowIndicator: React.FC<VoiceFollowIndicatorProps> = ({
  enabled,
  isSupported,
  isListening,
  isSpeaking,
  error,
  lastTranscript,
}) => {
  if (!enabled) return null;

  if (!isSupported) {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>Speech recognition unsupported in this browser. Switch to Fixed Speed.</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-500/15 border border-red-500/30 text-red-300 text-xs max-w-sm truncate">
        <MicOff className="w-3.5 h-3.5 shrink-0" />
        <span className="truncate">{error}</span>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-xs text-white">
      <span
        className={`w-2 h-2 rounded-full ${
          isSpeaking
            ? "bg-emerald-400 animate-pulse"
            : isListening
            ? "bg-violet-400"
            : "bg-zinc-500"
        }`}
      />
      <Mic className="w-3.5 h-3.5 text-zinc-300" />
      <span className="font-medium">
        {isSpeaking
          ? "Voice Following"
          : isListening
          ? "Listening (Paused)"
          : "Starting Mic…"}
      </span>
      {lastTranscript && (
        <span className="hidden sm:inline text-zinc-400 max-w-[180px] truncate border-l border-white/15 pl-2">
          “{lastTranscript.split(/\s+/).slice(-4).join(" ")}”
        </span>
      )}
    </div>
  );
};
