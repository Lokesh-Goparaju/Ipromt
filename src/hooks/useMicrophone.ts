import { useCallback, useEffect, useRef, useState } from "react";

export interface UseMicrophoneOptions {
  deviceId?: string;
  enabled?: boolean;
  monitorLevel?: boolean;
}

function formatMicError(err: unknown): string {
  if (err instanceof DOMException) {
    switch (err.name) {
      case "NotAllowedError":
      case "PermissionDeniedError":
        return "Microphone permission was denied. Allow microphone access in your browser site settings.";
      case "NotFoundError":
      case "DevicesNotFoundError":
        return "No microphone was found. Connect a microphone and try again.";
      case "NotReadableError":
        return "Microphone is busy in another application.";
      default:
        return err.message || "Unable to access microphone.";
    }
  }
  return err instanceof Error ? err.message : "Unable to access microphone.";
}

export function useMicrophone(options: UseMicrophoneOptions = {}) {
  const { deviceId = "", enabled = false, monitorLevel = false } = options;

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [activeDeviceId, setActiveDeviceId] = useState<string>(deviceId);
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopMeter = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  const stopMic = useCallback(() => {
    stopMeter();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setStream(null);
  }, [stopMeter]);

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      setDevices(all.filter((d) => d.kind === "audioinput"));
    } catch {
      // Ignore
    }
  }, []);

  const startMic = useCallback(
    async (overrideDeviceId?: string) => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Microphone access is not supported in this browser.");
        return null;
      }

      stopMic();
      setError(null);
      const targetId = overrideDeviceId ?? activeDeviceId;

      try {
        const micStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            ...(targetId ? { deviceId: { exact: targetId } } : {}),
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
          video: false,
        });

        streamRef.current = micStream;
        setStream(micStream);

        const track = micStream.getAudioTracks()[0];
        if (track) {
          track.enabled = !isMuted;
          const settings = track.getSettings();
          if (settings.deviceId) {
            setActiveDeviceId(settings.deviceId);
          }
        }

        if (monitorLevel) {
          const AudioContextCtor =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          if (AudioContextCtor) {
            const ctx = new AudioContextCtor();
            audioCtxRef.current = ctx;
            const source = ctx.createMediaStreamSource(micStream);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            source.connect(analyser);
            const data = new Uint8Array(analyser.frequencyBinCount);

            const tick = () => {
              analyser.getByteFrequencyData(data);
              let sum = 0;
              for (let i = 0; i < data.length; i++) sum += data[i];
              const avg = sum / data.length / 255;
              setAudioLevel(Math.min(1, avg * 2.2));
              rafRef.current = requestAnimationFrame(tick);
            };
            rafRef.current = requestAnimationFrame(tick);
          }
        }

        await refreshDevices();
        return micStream;
      } catch (err) {
        setError(formatMicError(err));
        return null;
      }
    },
    [activeDeviceId, isMuted, monitorLevel, refreshDevices, stopMic]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      streamRef.current?.getAudioTracks().forEach((t) => {
        t.enabled = !next;
      });
      return next;
    });
  }, []);

  useEffect(() => {
    if (deviceId !== undefined) {
      setActiveDeviceId(deviceId);
    }
  }, [deviceId]);

  useEffect(() => {
    if (enabled) {
      void startMic(deviceId);
    } else {
      stopMic();
    }
    return () => {
      stopMic();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, deviceId, monitorLevel]);

  return {
    stream,
    devices,
    activeDeviceId,
    setActiveDeviceId,
    audioLevel,
    error,
    isMuted,
    toggleMute,
    startMic,
    stopMic,
    refreshDevices,
  };
}
