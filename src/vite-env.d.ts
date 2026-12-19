/// <reference types="vite/client" />
interface Window {
  desktopBridge?: {
    isDesktop: boolean;
    openOverlay: () => Promise<boolean>;
    closeOverlay: () => Promise<boolean>;
    setCaptureProtection: (enabled: boolean) => Promise<boolean>;
    minimize: () => Promise<void>;
  };
}
