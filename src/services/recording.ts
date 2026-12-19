import { VideoQuality } from "../types";

export interface RecordingFormatInfo {
  mimeType: string;
  extension: "mp4" | "webm";
  formatLabel: "MP4" | "WebM";
}

const MP4_CANDIDATES = [
  "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
  "video/mp4;codecs=avc1,mp4a.40.2",
  "video/mp4;codecs=h264,aac",
  "video/mp4;codecs=avc1",
  "video/mp4",
];

const WEBM_CANDIDATES = [
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm;codecs=h264,opus",
  "video/webm",
];

export function detectBestRecordingFormat(): RecordingFormatInfo {
  if (typeof MediaRecorder === "undefined") {
    return { mimeType: "", extension: "webm", formatLabel: "WebM" };
  }

  for (const mimeType of MP4_CANDIDATES) {
    if (MediaRecorder.isTypeSupported(mimeType)) {
      return { mimeType, extension: "mp4", formatLabel: "MP4" };
    }
  }

  for (const mimeType of WEBM_CANDIDATES) {
    if (MediaRecorder.isTypeSupported(mimeType)) {
      return { mimeType, extension: "webm", formatLabel: "WebM" };
    }
  }

  return { mimeType: "", extension: "webm", formatLabel: "WebM" };
}

export function getVideoConstraintsForQuality(
  quality: VideoQuality
): MediaTrackConstraints {
  switch (quality) {
    case "4k":
      return {
        width: { ideal: 3840 },
        height: { ideal: 2160 },
        frameRate: { ideal: 30 },
      };
    case "1080p":
      return {
        width: { ideal: 1920 },
        height: { ideal: 1080 },
        frameRate: { ideal: 30 },
      };
    case "720p":
    default:
      return {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        frameRate: { ideal: 30 },
      };
  }
}

export function getVideoBitrateForQuality(quality: VideoQuality): number {
  switch (quality) {
    case "4k":
      return 14_000_000;
    case "1080p":
      return 6_000_000;
    case "720p":
    default:
      return 3_000_000;
  }
}
