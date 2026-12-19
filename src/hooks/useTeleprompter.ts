import { useCallback, useEffect, useRef, useState } from "react";
import { ScrollMode } from "../types";

export interface UseTeleprompterOptions {
  scrollContainerRef: React.RefObject<HTMLDivElement>;
  initialSpeed: number;
  countdownSeconds: number;
  scrollMode: ScrollMode;
}

export function useTeleprompter({
  scrollContainerRef,
  initialSpeed,
  countdownSeconds,
  scrollMode,
}: UseTeleprompterOptions) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(initialSpeed);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);

  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);
  const floatScrollRef = useRef<number>(0);
  const countdownTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setSpeed(initialSpeed);
  }, [initialSpeed]);

  const clearCountdown = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    setCountdown(null);
  }, []);

  const updateProgress = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 0) {
      setProgress(0);
      return;
    }
    setProgress(Math.min(100, Math.max(0, (el.scrollTop / maxScroll) * 100)));
  }, [scrollContainerRef]);

  const pause = useCallback(() => {
    clearCountdown();
    setIsPlaying(false);
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    lastTimeRef.current = null;
  }, [clearCountdown]);

  const startImmediate = useCallback(() => {
    const el = scrollContainerRef.current;
    if (el) {
      floatScrollRef.current = el.scrollTop;
    }
    lastTimeRef.current = null;
    setIsPlaying(true);
  }, [scrollContainerRef]);

  const play = useCallback(() => {
    if (isPlaying || countdown !== null) return;
    if (countdownSeconds > 0 && scrollMode === "fixed") {
      let remaining = countdownSeconds;
      setCountdown(remaining);
      countdownTimerRef.current = window.setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          clearCountdown();
          startImmediate();
        } else {
          setCountdown(remaining);
        }
      }, 1000);
    } else {
      startImmediate();
    }
  }, [clearCountdown, countdown, countdownSeconds, isPlaying, scrollMode, startImmediate]);

  const toggle = useCallback(() => {
    if (isPlaying || countdown !== null) {
      pause();
    } else {
      play();
    }
  }, [countdown, isPlaying, pause, play]);

  const reset = useCallback(() => {
    pause();
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTop = 0;
      floatScrollRef.current = 0;
    }
    setProgress(0);
  }, [pause, scrollContainerRef]);

  const adjustSpeed = useCallback((delta: number) => {
    setSpeed((prev) => Math.min(200, Math.max(10, prev + delta)));
  }, []);

  useEffect(() => {
    if (!isPlaying || scrollMode !== "fixed") {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastTimeRef.current = null;
      return;
    }

    const step = (timestamp: number) => {
      const el = scrollContainerRef.current;
      if (!el) return;

      if (lastTimeRef.current === null) {
        lastTimeRef.current = timestamp;
        floatScrollRef.current = el.scrollTop;
      }

      const dt = Math.min(0.1, (timestamp - lastTimeRef.current) / 1000);
      lastTimeRef.current = timestamp;

      // If user manually scrolled significantly, sync float position
      if (Math.abs(el.scrollTop - floatScrollRef.current) > 4) {
        floatScrollRef.current = el.scrollTop;
      }

      const maxScroll = el.scrollHeight - el.clientHeight;
      if (maxScroll > 0 && floatScrollRef.current < maxScroll) {
        floatScrollRef.current = Math.min(
          maxScroll,
          floatScrollRef.current + speed * dt
        );
        el.scrollTop = floatScrollRef.current;
        setProgress((el.scrollTop / maxScroll) * 100);
      } else if (maxScroll > 0 && floatScrollRef.current >= maxScroll) {
        setProgress(100);
        setIsPlaying(false);
        return;
      }

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isPlaying, scrollContainerRef, scrollMode, speed]);

  useEffect(() => {
    return () => {
      clearCountdown();
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [clearCountdown]);

  return {
    isPlaying,
    speed,
    setSpeed,
    adjustSpeed,
    countdown,
    progress,
    updateProgress,
    play,
    pause,
    toggle,
    reset,
  };
}
