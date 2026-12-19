import { useCallback, useEffect, useRef, useState } from "react";
import { RecordingItem, RecordingLayout, VideoQuality } from "../types";
import {
  detectBestRecordingFormat,
  getVideoBitrateForQuality,
} from "../services/recording";
import { saveRecording } from "../services/storage";
import { formatTimerMs } from "../utils/formatters";

export type RecordingState = "idle" | "countdown" | "recording" | "paused";

export interface ScriptOverlayRenderConfig {
  content: string;
  scrollProgress: number; // 0 to 1
  fontSize: number;
  textOpacity: number;
  backgroundOpacity: number;
  textColor: string;
  mirrorCamera: boolean;
  mirrorText: boolean;
}

export interface UseRecorderOptions {
  cameraStream: MediaStream | null;
  micStream: MediaStream | null;
  videoElementRef?: React.RefObject<HTMLVideoElement>;
  layout: RecordingLayout;
  quality: VideoQuality;
  countdownSeconds: number;
  scriptId?: string;
  scriptTitle?: string;
  overlayConfig?: ScriptOverlayRenderConfig;
  onRecordingSaved?: (item: RecordingItem) => void;
}

export function useRecorder({
  cameraStream,
  micStream,
  videoElementRef,
  layout,
  quality,
  countdownSeconds,
  scriptId,
  scriptTitle,
  overlayConfig,
  onRecordingSaved,
}: UseRecorderOptions) {
  const [state, setState] = useState<RecordingState>("idle");
  const [countdown, setCountdown] = useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const formatInfo = detectBestRecordingFormat();

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const compositeRafRef = useRef<number | null>(null);
  const compositeStreamRef = useRef<MediaStream | null>(null);
  const startTimeRef = useRef<number>(0);
  const accumulatedMsRef = useRef<number>(0);
  const overlayConfigRef = useRef(overlayConfig);
  overlayConfigRef.current = overlayConfig;
  const elapsedMsRef = useRef(0);
  elapsedMsRef.current = elapsedMs;

  const cleanupTimersAndStreams = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    if (compositeRafRef.current !== null) {
      cancelAnimationFrame(compositeRafRef.current);
      compositeRafRef.current = null;
    }
    if (compositeStreamRef.current) {
      compositeStreamRef.current.getTracks().forEach((t) => t.stop());
      compositeStreamRef.current = null;
    }
  }, []);

  const buildCompositeStream = useCallback((): MediaStream => {
    const videoEl = videoElementRef?.current;
    const width = videoEl?.videoWidth || (quality === "4k" ? 3840 : quality === "1080p" ? 1920 : 1280);
    const height = videoEl?.videoHeight || (quality === "4k" ? 2160 : quality === "1080p" ? 1080 : 720);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d")!;

    const drawFrame = () => {
      const cfg = overlayConfigRef.current;
      ctx.save();
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, width, height);

      if (videoEl && videoEl.readyState >= 2) {
        if (cfg?.mirrorCamera) {
          ctx.translate(width, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(videoEl, 0, 0, width, height);
        ctx.restore();
        ctx.save();
      }

      // Draw script overlay if layout includes script
      if (
        (layout === "camera-script" || layout === "camera-script-controls") &&
        cfg?.content
      ) {
        const boxWidth = width * 0.72;
        const boxX = (width - boxWidth) / 2;
        if (cfg.backgroundOpacity > 0) {
          ctx.fillStyle = `rgba(0, 0, 0, ${cfg.backgroundOpacity})`;
          ctx.fillRect(boxX - 24, height * 0.14, boxWidth + 48, height * 0.72);
        }

        const scaleFactor = width / 1280;
        const fontPx = Math.round(cfg.fontSize * scaleFactor);
        ctx.font = `500 ${fontPx}px Inter, system-ui, sans-serif`;
        ctx.fillStyle = cfg.textColor || "#ffffff";
        ctx.globalAlpha = cfg.textOpacity;
        ctx.textAlign = "center";

        if (cfg.mirrorText) {
          ctx.translate(width, 0);
          ctx.scale(-1, 1);
        }

        // Wrap lines
        const words = cfg.content.split(/\s+/);
        const lines: string[] = [];
        let currentLine = "";
        for (const w of words) {
          const test = currentLine ? `${currentLine} ${w}` : w;
          if (ctx.measureText(test).width > boxWidth) {
            if (currentLine) lines.push(currentLine);
            currentLine = w;
          } else {
            currentLine = test;
          }
        }
        if (currentLine) lines.push(currentLine);

        const lineStep = fontPx * 1.45;
        const totalTextHeight = lines.length * lineStep;
        const offset = cfg.scrollProgress * Math.max(0, totalTextHeight - height * 0.4);
        const startY = height * 0.45 - offset;

        lines.forEach((line, idx) => {
          const y = startY + idx * lineStep;
          if (y > height * 0.1 && y < height * 0.92) {
            ctx.shadowColor = "rgba(0,0,0,0.75)";
            ctx.shadowBlur = 8;
            ctx.fillText(line, width / 2, y);
          }
        });
      }

      // Draw recording HUD if layout is camera-script-controls
      if (layout === "camera-script-controls") {
        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;
        ctx.fillStyle = "rgba(15, 15, 20, 0.72)";
        ctx.beginPath();
        ctx.roundRect(28, 24, 165, 42, 21);
        ctx.fill();

        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.arc(50, 45, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.font = "600 18px Inter, monospace";
        ctx.textAlign = "left";
        ctx.fillText(`REC ${formatTimerMs(elapsedMsRef.current)}`, 68, 51);
      }

      ctx.restore();
      compositeRafRef.current = requestAnimationFrame(drawFrame);
    };

    compositeRafRef.current = requestAnimationFrame(drawFrame);
    const canvasStream = canvas.captureStream(30);
    compositeStreamRef.current = canvasStream;
    return canvasStream;
  }, [layout, quality, videoElementRef]);

  const beginMediaRecorder = useCallback(() => {
    if (!cameraStream) {
      setError("Camera stream is not ready. Enable your camera before recording.");
      setState("idle");
      return;
    }

    if (typeof MediaRecorder === "undefined") {
      setError("MediaRecorder API is not supported in this browser.");
      setState("idle");
      return;
    }

    setError(null);
    chunksRef.current = [];

    const combined = new MediaStream();

    if (layout === "camera-only") {
      cameraStream.getVideoTracks().forEach((t) => combined.addTrack(t));
    } else {
      const compStream = buildCompositeStream();
      compStream.getVideoTracks().forEach((t) => combined.addTrack(t));
    }

    if (micStream) {
      micStream.getAudioTracks().forEach((t) => combined.addTrack(t));
    }

    try {
      const options: MediaRecorderOptions = {
        videoBitsPerSecond: getVideoBitrateForQuality(quality),
      };
      if (formatInfo.mimeType) {
        options.mimeType = formatInfo.mimeType;
      }

      const recorder = new MediaRecorder(combined, options);
      recorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        cleanupTimersAndStreams();
        const totalDuration = accumulatedMsRef.current;
        const finalMime = recorder.mimeType || formatInfo.mimeType || "video/webm";
        const isMp4 = finalMime.includes("mp4");
        const blob = new Blob(chunksRef.current, { type: finalMime });

        const item: RecordingItem = {
          id: crypto.randomUUID(),
          title: `${scriptTitle || "Studio Recording"} — ${new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}`,
          scriptId,
          scriptTitle,
          blob,
          mimeType: finalMime,
          extension: isMp4 ? "mp4" : "webm",
          formatLabel: isMp4 ? "MP4" : "WebM",
          durationMs: totalDuration,
          sizeBytes: blob.size,
          layout,
          quality,
          createdAt: Date.now(),
        };

        try {
          await saveRecording(item);
          onRecordingSaved?.(item);
        } catch (err) {
          setError(
            err instanceof Error
              ? `Recording finished but failed to save locally: ${err.message}`
              : "Failed to save recording to IndexedDB."
          );
        }

        setState("idle");
        setElapsedMs(0);
        accumulatedMsRef.current = 0;
      };

      recorder.onerror = () => {
        setError("An error occurred during recording.");
        cleanupTimersAndStreams();
        setState("idle");
      };

      accumulatedMsRef.current = 0;
      startTimeRef.current = Date.now();
      setElapsedMs(0);
      recorder.start(500);
      setState("recording");

      timerRef.current = window.setInterval(() => {
        setElapsedMs(accumulatedMsRef.current + (Date.now() - startTimeRef.current));
      }, 250);
    } catch (err) {
      cleanupTimersAndStreams();
      setError(err instanceof Error ? err.message : "Failed to start recording.");
      setState("idle");
    }
  }, [
    buildCompositeStream,
    cameraStream,
    cleanupTimersAndStreams,
    formatInfo.mimeType,
    layout,
    micStream,
    onRecordingSaved,
    quality,
    scriptId,
    scriptTitle,
  ]);

  const startRecording = useCallback(() => {
    if (state !== "idle") return;
    if (!cameraStream) {
      setError("Camera is required to start recording.");
      return;
    }
    setError(null);

    if (countdownSeconds > 0) {
      let rem = countdownSeconds;
      setState("countdown");
      setCountdown(rem);
      countdownTimerRef.current = window.setInterval(() => {
        rem -= 1;
        if (rem <= 0) {
          if (countdownTimerRef.current !== null) {
            window.clearInterval(countdownTimerRef.current);
            countdownTimerRef.current = null;
          }
          setCountdown(null);
          beginMediaRecorder();
        } else {
          setCountdown(rem);
        }
      }, 1000);
    } else {
      beginMediaRecorder();
    }
  }, [beginMediaRecorder, cameraStream, countdownSeconds, state]);

  const pauseRecording = useCallback(() => {
    const rec = recorderRef.current;
    if (!rec || rec.state !== "recording") return;
    rec.pause();
    accumulatedMsRef.current += Date.now() - startTimeRef.current;
    setElapsedMs(accumulatedMsRef.current);
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setState("paused");
  }, []);

  const resumeRecording = useCallback(() => {
    const rec = recorderRef.current;
    if (!rec || rec.state !== "paused") return;
    rec.resume();
    startTimeRef.current = Date.now();
    timerRef.current = window.setInterval(() => {
      setElapsedMs(accumulatedMsRef.current + (Date.now() - startTimeRef.current));
    }, 250);
    setState("recording");
  }, []);

  const stopRecording = useCallback(() => {
    if (state === "countdown") {
      cleanupTimersAndStreams();
      setCountdown(null);
      setState("idle");
      return;
    }
    const rec = recorderRef.current;
    if (!rec || rec.state === "inactive") return;
    if (rec.state === "recording") {
      accumulatedMsRef.current += Date.now() - startTimeRef.current;
    }
    rec.stop();
  }, [cleanupTimersAndStreams, state]);

  useEffect(() => {
    return () => {
      cleanupTimersAndStreams();
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        try {
          recorderRef.current.stop();
        } catch {
          // Ignore
        }
      }
    };
  }, [cleanupTimersAndStreams]);

  return {
    state,
    countdown,
    elapsedMs,
    error,
    formatInfo,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
  };
}
