import { useCallback, useEffect, useRef, useState } from "react";
import { VideoQuality } from "../types";
import { getVideoConstraintsForQuality } from "../services/recording";

export interface ZoomCapabilities {
  supported: boolean;
  min: number;
  max: number;
  step: number;
}

export interface UseCameraOptions {
  deviceId?: string;
  quality?: VideoQuality;
  enabled?: boolean;
}

function formatMediaError(err: unknown): string {
  if (err instanceof DOMException) {
    switch (err.name) {
      case "NotAllowedError":
      case "PermissionDeniedError":
        return "Camera permission was denied. Allow camera access in your browser site settings and retry.";
      case "NotFoundError":
      case "DevicesNotFoundError":
        return "No camera device was found. Connect a webcam and refresh devices.";
      case "NotReadableError":
      case "TrackStartError":
        return "Camera is currently in use by another application or browser tab.";
      case "OverconstrainedError":
        return "The selected camera does not support the requested resolution. Try 720p or another device.";
      default:
        return err.message || "Unable to access camera.";
    }
  }
  return err instanceof Error ? err.message : "Unable to access camera.";
}

export function useCamera(options: UseCameraOptions = {}) {
  const { deviceId = "", quality = "1080p", enabled = true } = options;

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [activeDeviceId, setActiveDeviceId] = useState<string>(deviceId);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [zoomCapabilities, setZoomCapabilities] = useState<ZoomCapabilities>({
    supported: false,
    min: 1,
    max: 3,
    step: 0.1,
  });

  const streamRef = useRef<MediaStream | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setStream(null);
  }, []);

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      setDevices(all.filter((d) => d.kind === "videoinput"));
    } catch {
      // Ignore enumeration errors before permission
    }
  }, []);

  const startCamera = useCallback(
    async (overrideDeviceId?: string, overrideQuality?: VideoQuality) => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Camera access is not supported in this browser or context (HTTPS required).");
        return null;
      }

      setIsLoading(true);
      setError(null);
      stopStream();

      const targetDevice = overrideDeviceId ?? activeDeviceId;
      const targetQuality = overrideQuality ?? quality;
      const baseConstraints = getVideoConstraintsForQuality(targetQuality);

      const videoConstraints: MediaTrackConstraints = {
        ...baseConstraints,
        ...(targetDevice ? { deviceId: { exact: targetDevice } } : { facingMode: "user" }),
      };

      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false,
        });

        streamRef.current = mediaStream;
        setStream(mediaStream);

        const videoTrack = mediaStream.getVideoTracks()[0];
        if (videoTrack) {
          const settings = videoTrack.getSettings();
          if (settings.deviceId) {
            setActiveDeviceId(settings.deviceId);
          }
          const caps = videoTrack.getCapabilities?.() as
            | (MediaTrackCapabilities & { zoom?: { min: number; max: number; step: number } })
            | undefined;
          if (caps?.zoom) {
            setZoomCapabilities({
              supported: true,
              min: caps.zoom.min ?? 1,
              max: caps.zoom.max ?? 3,
              step: caps.zoom.step ?? 0.1,
            });
          } else {
            setZoomCapabilities({ supported: false, min: 1, max: 3, step: 0.1 });
          }
        }

        await refreshDevices();
        return mediaStream;
      } catch (err) {
        setError(formatMediaError(err));
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [activeDeviceId, quality, refreshDevices, stopStream]
  );

  const applyHardwareZoom = useCallback(async (zoomValue: number) => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return false;
    const caps = track.getCapabilities?.() as
      | (MediaTrackCapabilities & { zoom?: { min: number; max: number } })
      | undefined;
    if (!caps?.zoom) return false;
    const clamped = Math.min(caps.zoom.max, Math.max(caps.zoom.min, zoomValue));
    try {
      await track.applyConstraints({
        advanced: [{ zoom: clamped } as MediaTrackConstraintSet],
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    if (deviceId !== undefined) {
      setActiveDeviceId(deviceId);
    }
  }, [deviceId]);

  useEffect(() => {
    if (enabled) {
      void startCamera(deviceId, quality);
    } else {
      stopStream();
    }
    return () => {
      stopStream();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, deviceId, quality]);

  useEffect(() => {
    const handler = () => void refreshDevices();
    navigator.mediaDevices?.addEventListener?.("devicechange", handler);
    return () => {
      navigator.mediaDevices?.removeEventListener?.("devicechange", handler);
    };
  }, [refreshDevices]);

  return {
    stream,
    devices,
    activeDeviceId,
    setActiveDeviceId,
    isLoading,
    error,
    zoomCapabilities,
    startCamera,
    stopStream,
    refreshDevices,
    applyHardwareZoom,
  };
}
