import { useCallback, useEffect, useMemo, useRef, useState } from "react";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionLike extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function normalizeWord(w: string): string {
  return w.toLowerCase().replace(/[^a-z0-9']/g, "");
}

export interface UseVoiceFollowOptions {
  scriptContent: string;
  enabled: boolean;
  onMatchWordIndex: (wordIndex: number, totalWords: number) => void;
}

export function useVoiceFollow({
  scriptContent,
  enabled,
  onMatchWordIndex,
}: UseVoiceFollowOptions) {
  const isSupported = useMemo(() => getSpeechRecognitionCtor() !== null, []);

  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [matchedWordIndex, setMatchedWordIndex] = useState(0);
  const [lastTranscript, setLastTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const activeRef = useRef(false);
  const currentIndexRef = useRef(0);
  const silenceTimerRef = useRef<number | null>(null);
  const onMatchRef = useRef(onMatchWordIndex);
  onMatchRef.current = onMatchWordIndex;

  const scriptWords = useMemo(() => {
    return scriptContent
      .split(/\s+/)
      .map((raw) => normalizeWord(raw))
      .filter(Boolean);
  }, [scriptContent]);

  const resetPosition = useCallback(() => {
    currentIndexRef.current = 0;
    setMatchedWordIndex(0);
    setLastTranscript("");
  }, []);

  const stopListening = useCallback(() => {
    activeRef.current = false;
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
    setIsSpeaking(false);
  }, []);

  const findBestMatchIndex = useCallback(
    (spokenText: string) => {
      const spokenTokens = spokenText
        .split(/\s+/)
        .map(normalizeWord)
        .filter(Boolean);
      if (spokenTokens.length === 0 || scriptWords.length === 0) return null;

      // Take the last 4 spoken words as the anchor phrase
      const tail = spokenTokens.slice(-4);
      const cur = currentIndexRef.current;
      const searchStart = Math.max(0, cur - 5);
      const searchEnd = Math.min(scriptWords.length - 1, cur + 28);

      let bestScore = 0;
      let bestEndIdx = cur;

      for (let i = searchStart; i <= searchEnd; i++) {
        // Check how many tokens of `tail` match ending around `i`
        let score = 0;
        for (let k = 0; k < tail.length; k++) {
          const scriptIdx = i - (tail.length - 1 - k);
          if (scriptIdx >= 0 && scriptIdx < scriptWords.length) {
            if (scriptWords[scriptIdx] === tail[k]) {
              score += 2;
            } else if (
              scriptWords[scriptIdx].startsWith(tail[k].slice(0, 3)) &&
              tail[k].length >= 3
            ) {
              score += 1;
            }
          }
        }

        // Slight preference for forward progress over large backward jumps
        const forwardBonus = i >= cur ? 0.25 : 0;
        const total = score + forwardBonus;
        if (score >= 2 && total > bestScore) {
          bestScore = total;
          bestEndIdx = i;
        }
      }

      if (bestScore >= 2) {
        return bestEndIdx;
      }

      // Single last word fallback near current cursor
      const lastWord = tail[tail.length - 1];
      if (lastWord && lastWord.length >= 3) {
        for (let i = cur; i <= Math.min(scriptWords.length - 1, cur + 8); i++) {
          if (scriptWords[i] === lastWord) {
            return i;
          }
        }
      }

      return null;
    },
    [scriptWords]
  );

  useEffect(() => {
    if (!enabled) {
      stopListening();
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setError(
        "Voice-follow speech recognition is not supported in this browser. Try Chrome or Edge, or use Fixed-Speed mode."
      );
      return;
    }

    setError(null);
    activeRef.current = true;

    const startInstance = () => {
      if (!activeRef.current) return;
      const rec = new Ctor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = navigator.language || "en-US";
      recognitionRef.current = rec;

      rec.onstart = () => {
        if (!activeRef.current) return;
        setIsListening(true);
        setError(null);
      };

      rec.onresult = (event) => {
        if (!activeRef.current) return;
        setIsSpeaking(true);
        if (silenceTimerRef.current !== null) {
          window.clearTimeout(silenceTimerRef.current);
        }
        silenceTimerRef.current = window.setTimeout(() => {
          setIsSpeaking(false);
        }, 1600);

        let transcriptChunk = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcriptChunk += " " + event.results[i][0].transcript;
        }
        const cleaned = transcriptChunk.trim();
        if (!cleaned) return;
        setLastTranscript(cleaned);

        const matched = findBestMatchIndex(cleaned);
        if (matched !== null) {
          currentIndexRef.current = matched;
          setMatchedWordIndex(matched);
          onMatchRef.current(matched, scriptWords.length);
        }
      };

      rec.onerror = (event) => {
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setError(
            "Microphone permission denied for speech recognition. Allow microphone access in your browser."
          );
          activeRef.current = false;
          setIsListening(false);
        } else if (event.error === "no-speech") {
          setIsSpeaking(false);
        } else if (event.error !== "aborted") {
          setError(`Speech recognition error: ${event.error}`);
        }
      };

      rec.onend = () => {
        if (activeRef.current) {
          // Auto-restart continuous session when browser ends it after silence
          try {
            startInstance();
          } catch {
            setIsListening(false);
          }
        } else {
          setIsListening(false);
        }
      };

      try {
        rec.start();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not start speech recognition.");
      }
    };

    startInstance();

    return () => {
      stopListening();
    };
  }, [enabled, findBestMatchIndex, scriptWords.length, stopListening]);

  return {
    isSupported,
    isListening,
    isSpeaking,
    matchedWordIndex,
    totalWords: scriptWords.length,
    lastTranscript,
    error,
    resetPosition,
    stopListening,
  };
}
