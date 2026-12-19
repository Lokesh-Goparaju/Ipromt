export type PageRoute =
  | "dashboard"
  | "editor"
  | "teleprompter"
  | "recording"
  | "settings";

export type ThemeMode = "dark" | "light";

export type TeleprompterMode = "camera-overlay" | "plain" | "camera-only";

export type ScrollMode = "fixed" | "voice";

export type TextAlignment = "left" | "center" | "right";

export type OverlayPosition = "top" | "center" | "bottom";

export type RecordingLayout =
  | "camera-only"
  | "camera-script"
  | "camera-script-controls";

export type VideoQuality = "720p" | "1080p" | "4k";

export interface Script {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
  lastOpenedAt: number;
}

export interface RecordingItem {
  id: string;
  title: string;
  scriptId?: string;
  scriptTitle?: string;
  blob: Blob;
  mimeType: string;
  extension: "mp4" | "webm";
  formatLabel: "MP4" | "WebM";
  durationMs: number;
  sizeBytes: number;
  layout: RecordingLayout;
  quality: VideoQuality;
  createdAt: number;
}

export interface KeyboardShortcuts {
  playPause: string;
  speedUp: string;
  speedDown: string;
  exitFullscreen: string;
  reset: string;
  toggleOverlay: string;
  emergencyHide: string;
}

export interface AppSettings {
  theme: ThemeMode;
  preferredCameraId: string;
  preferredMicId: string;
  defaultFontSize: number; // px, e.g. 24-72
  defaultScrollSpeed: number; // px/sec, e.g. 10-180
  textOpacity: number; // 0.2 - 1.0
  backgroundOpacity: number; // 0 - 0.85 (scrim behind text; 0 = completely transparent)
  lineHeight: number; // 1.2 - 2.4
  textWidthPercent: number; // 35 - 95
  textAlignment: TextAlignment;
  textColor: string;
  overlayPosition: OverlayPosition;
  mirrorCamera: boolean;
  mirrorText: boolean;
  lineHighlight: boolean;
  countdownSeconds: number; // 0, 3, 5
  cameraZoom: number; // 1.0 - 3.0
  shortcuts: KeyboardShortcuts;
}

export const DEFAULT_SHORTCUTS: KeyboardShortcuts = {
  playPause: " ",
  speedUp: "ArrowUp",
  speedDown: "ArrowDown",
  exitFullscreen: "Escape",
  reset: "Home",
  toggleOverlay: "h",
  emergencyHide: "p",
};

export const DEFAULT_SETTINGS: AppSettings = {
  theme: "dark",
  preferredCameraId: "",
  preferredMicId: "",
  defaultFontSize: 38,
  defaultScrollSpeed: 48,
  textOpacity: 0.92,
  backgroundOpacity: 0.0,
  lineHeight: 1.55,
  textWidthPercent: 68,
  textAlignment: "center",
  textColor: "#ffffff",
  overlayPosition: "center",
  mirrorCamera: true,
  mirrorText: false,
  lineHighlight: true,
  countdownSeconds: 3,
  cameraZoom: 1,
  shortcuts: DEFAULT_SHORTCUTS,
};
