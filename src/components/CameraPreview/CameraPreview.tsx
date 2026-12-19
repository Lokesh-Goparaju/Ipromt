import React, { useEffect } from "react";
import { CameraOff, RefreshCw } from "lucide-react";

interface CameraPreviewProps {
  stream: MediaStream | null;
  videoRef?: React.RefObject<HTMLVideoElement>;
  mirror?: boolean;
  zoom?: number;
  hardwareZoomSupported?: boolean;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  className?: string;
}

export const CameraPreview: React.FC<CameraPreviewProps> = ({
  stream,
  videoRef,
  mirror = true,
  zoom = 1,
  hardwareZoomSupported = false,
  isLoading = false,
  error = null,
  onRetry,
  className = "",
}) => {
  const internalRef = React.useRef<HTMLVideoElement | null>(null);
  const resolvedRef = videoRef ?? internalRef;

  useEffect(() => {
    const el = resolvedRef.current;
    if (!el) return;
    if (el.srcObject !== stream) {
      el.srcObject = stream;
    }
  }, [resolvedRef, stream]);

  const cssScale = hardwareZoomSupported ? 1 : zoom;
  const transformValue = `${mirror ? "scaleX(-1) " : ""}scale(${cssScale})`;

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-black flex items-center justify-center ${className}`}
    >
      {stream && !error && (
        <video
          ref={resolvedRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover transition-transform duration-150 ease-out"
          style={{ transform: transformValue }}
        />
      )}

      {isLoading && !stream && (
        <div className="flex flex-col items-center gap-3 text-zinc-400 p-6 text-center">
          <div className="w-8 h-8 border-2 border-zinc-700 border-t-violet-500 rounded-full animate-spin" />
          <p className="text-sm">Requesting camera access…</p>
        </div>
      )}

      {error && (
        <div className="flex flex-col items-center gap-4 max-w-md p-6 text-center bg-zinc-950/90 border border-zinc-800 rounded-xl mx-4">
          <div className="w-11 h-11 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-300">
            <CameraOff className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-medium text-white">Camera Unavailable</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">{error}</p>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-violet-600 hover:bg-violet-500 text-white transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry Camera
            </button>
          )}
        </div>
      )}
    </div>
  );
};
