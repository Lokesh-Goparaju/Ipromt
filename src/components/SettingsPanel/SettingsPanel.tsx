import React from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  X,
  RotateCcw,
} from "lucide-react";
import { AppSettings, OverlayPosition, TextAlignment } from "../../types";
import { ZoomCapabilities } from "../../hooks/useCamera";

interface SettingsPanelProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdate: (partial: Partial<AppSettings>) => void;
  zoomCapabilities: ZoomCapabilities;
  onZoomChange: (zoom: number) => void;
}

const COLOR_SWATCHES = ["#ffffff", "#f4f4f5", "#fde047", "#a78bfa", "#38bdf8"];

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  open,
  onClose,
  settings,
  onUpdate,
  zoomCapabilities,
  onZoomChange,
}) => {
  if (!open) return null;

  const minZoom = zoomCapabilities.supported ? zoomCapabilities.min : 1;
  const maxZoom = zoomCapabilities.supported ? zoomCapabilities.max : 2.5;
  const stepZoom = zoomCapabilities.supported ? zoomCapabilities.step : 0.1;

  return (
    <div className="fixed inset-y-0 right-0 z-40 w-80 max-w-full bg-zinc-950/95 backdrop-blur-xl border-l border-zinc-800 text-zinc-100 flex flex-col shadow-2xl">
      <div className="px-4 py-3.5 border-b border-zinc-800 flex items-center justify-between">
        <h3 className="text-sm font-semibold">Teleprompter Appearance</h3>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
        {/* Text Opacity */}
        <div className="space-y-1.5">
          <div className="flex justify-between">
            <span className="text-zinc-400">Text Opacity</span>
            <span className="font-mono">{Math.round(settings.textOpacity * 100)}%</span>
          </div>
          <input
            type="range"
            min={20}
            max={100}
            value={Math.round(settings.textOpacity * 100)}
            onChange={(e) => onUpdate({ textOpacity: Number(e.target.value) / 100 })}
            className="w-full accent-violet-500"
          />
        </div>

        {/* Background Opacity */}
        <div className="space-y-1.5">
          <div className="flex justify-between">
            <span className="text-zinc-400">Script Background Scrim</span>
            <span className="font-mono">
              {Math.round(settings.backgroundOpacity * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={85}
            value={Math.round(settings.backgroundOpacity * 100)}
            onChange={(e) =>
              onUpdate({ backgroundOpacity: Number(e.target.value) / 100 })
            }
            className="w-full accent-violet-500"
          />
        </div>

        {/* Font Size */}
        <div className="space-y-1.5">
          <div className="flex justify-between">
            <span className="text-zinc-400">Font Size</span>
            <span className="font-mono">{settings.defaultFontSize}px</span>
          </div>
          <input
            type="range"
            min={22}
            max={72}
            value={settings.defaultFontSize}
            onChange={(e) => onUpdate({ defaultFontSize: Number(e.target.value) })}
            className="w-full accent-violet-500"
          />
        </div>

        {/* Scroll Speed */}
        <div className="space-y-1.5">
          <div className="flex justify-between">
            <span className="text-zinc-400">Scroll Speed</span>
            <span className="font-mono">{settings.defaultScrollSpeed} px/s</span>
          </div>
          <input
            type="range"
            min={10}
            max={180}
            value={settings.defaultScrollSpeed}
            onChange={(e) =>
              onUpdate({ defaultScrollSpeed: Number(e.target.value) })
            }
            className="w-full accent-violet-500"
          />
        </div>

        {/* Text Width */}
        <div className="space-y-1.5">
          <div className="flex justify-between">
            <span className="text-zinc-400">Text Width</span>
            <span className="font-mono">{settings.textWidthPercent}%</span>
          </div>
          <input
            type="range"
            min={35}
            max={95}
            value={settings.textWidthPercent}
            onChange={(e) => onUpdate({ textWidthPercent: Number(e.target.value) })}
            className="w-full accent-violet-500"
          />
        </div>

        {/* Line Spacing */}
        <div className="space-y-1.5">
          <div className="flex justify-between">
            <span className="text-zinc-400">Line Spacing</span>
            <span className="font-mono">{settings.lineHeight.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={120}
            max={240}
            step={5}
            value={Math.round(settings.lineHeight * 100)}
            onChange={(e) => onUpdate({ lineHeight: Number(e.target.value) / 100 })}
            className="w-full accent-violet-500"
          />
        </div>

        {/* Camera Zoom */}
        <div className="space-y-1.5">
          <div className="flex justify-between">
            <span className="text-zinc-400">
              Camera Zoom {zoomCapabilities.supported ? "(Hardware)" : "(Digital)"}
            </span>
            <span className="font-mono">{settings.cameraZoom.toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min={minZoom}
            max={maxZoom}
            step={stepZoom}
            value={settings.cameraZoom}
            onChange={(e) => onZoomChange(Number(e.target.value))}
            className="w-full accent-violet-500"
          />
        </div>

        {/* Alignment & Position */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="space-y-1.5">
            <span className="text-zinc-400 block">Alignment</span>
            <div className="flex rounded-lg border border-zinc-800 p-0.5 bg-zinc-900">
              {(["left", "center", "right"] as TextAlignment[]).map((align) => (
                <button
                  key={align}
                  type="button"
                  onClick={() => onUpdate({ textAlignment: align })}
                  className={`flex-1 py-1.5 flex justify-center rounded-md transition-colors ${
                    settings.textAlignment === align
                      ? "bg-violet-600 text-white"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  {align === "left" ? (
                    <AlignLeft className="w-3.5 h-3.5" />
                  ) : align === "center" ? (
                    <AlignCenter className="w-3.5 h-3.5" />
                  ) : (
                    <AlignRight className="w-3.5 h-3.5" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-zinc-400 block">Overlay Position</span>
            <div className="flex rounded-lg border border-zinc-800 p-0.5 bg-zinc-900">
              {(["top", "center", "bottom"] as OverlayPosition[]).map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => onUpdate({ overlayPosition: pos })}
                  className={`flex-1 py-1.5 text-[11px] capitalize rounded-md transition-colors ${
                    settings.overlayPosition === pos
                      ? "bg-violet-600 text-white"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  {pos}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Text Color */}
        <div className="space-y-1.5">
          <span className="text-zinc-400 block">Text Color</span>
          <div className="flex items-center gap-2">
            {COLOR_SWATCHES.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => onUpdate({ textColor: color })}
                className={`w-6 h-6 rounded-full border-2 transition-transform ${
                  settings.textColor === color
                    ? "border-violet-500 scale-110"
                    : "border-zinc-700"
                }`}
                style={{ backgroundColor: color }}
                title={color}
              />
            ))}
          </div>
        </div>

        {/* Countdown */}
        <div className="flex items-center justify-between">
          <span className="text-zinc-400">Start Countdown</span>
          <div className="flex rounded-lg border border-zinc-800 p-0.5 bg-zinc-900">
            {[0, 3, 5].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => onUpdate({ countdownSeconds: sec })}
                className={`px-2.5 py-1 rounded-md text-[11px] ${
                  settings.countdownSeconds === sec
                    ? "bg-violet-600 text-white"
                    : "text-zinc-400"
                }`}
              >
                {sec === 0 ? "Off" : `${sec}s`}
              </button>
            ))}
          </div>
        </div>

        {/* Toggles */}
        <div className="space-y-2.5 pt-2 border-t border-zinc-800">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-zinc-300">Mirror Camera Preview</span>
            <input
              type="checkbox"
              checked={settings.mirrorCamera}
              onChange={(e) => onUpdate({ mirrorCamera: e.target.checked })}
              className="accent-violet-500 w-4 h-4"
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-zinc-300">Mirror Teleprompter Text</span>
            <input
              type="checkbox"
              checked={settings.mirrorText}
              onChange={(e) => onUpdate({ mirrorText: e.target.checked })}
              className="accent-violet-500 w-4 h-4"
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-zinc-300">Line Reading Guide</span>
            <input
              type="checkbox"
              checked={settings.lineHighlight}
              onChange={(e) => onUpdate({ lineHighlight: e.target.checked })}
              className="accent-violet-500 w-4 h-4"
            />
          </label>
        </div>

        <button
          type="button"
          onClick={() =>
            onUpdate({
              textOpacity: 0.92,
              backgroundOpacity: 0,
              defaultFontSize: 38,
              defaultScrollSpeed: 48,
              textWidthPercent: 68,
              lineHeight: 1.55,
              cameraZoom: 1,
            })
          }
          className="w-full py-2 rounded-lg border border-zinc-800 hover:border-zinc-700 text-zinc-300 inline-flex items-center justify-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Overlay Defaults
        </button>
      </div>
    </div>
  );
};
