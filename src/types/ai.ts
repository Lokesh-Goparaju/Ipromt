/**
 * Modular AI post-processing & analysis interfaces.
 * Designed so future AI capabilities (eye-contact correction, speech coaching,
 * and automatic subtitles) can be plugged in without refactoring core UI/recording flows.
 */

export interface GazeCorrectionConfig {
  enabled: boolean;
  strength: number; // 0 to 1
  targetLensOffsetY: number;
}

export interface GazeCorrectionResult {
  processedBlob: Blob;
  framesProcessed: number;
  averageDeviationDeg: number;
}

export interface SpeechAnalysisMetrics {
  wordsPerMinute: number;
  fillerWordCount: number;
  fillerWordsFound: Array<{ word: string; timestampMs: number }>;
  pauseCount: number;
  clarityScore: number; // 0 to 100
}

export interface SubtitleSegment {
  id: string;
  startMs: number;
  endMs: number;
  text: string;
}

export interface PresentationFeedback {
  summary: string;
  pacingAssessment: "too-slow" | "balanced" | "too-fast";
  suggestions: string[];
  metrics: SpeechAnalysisMetrics;
}

export interface PostProcessingPipeline {
  correctGaze?(
    recordingBlob: Blob,
    config: GazeCorrectionConfig
  ): Promise<GazeCorrectionResult>;
  analyzeSpeech?(
    audioBlob: Blob,
    referenceScript?: string
  ): Promise<PresentationFeedback>;
  generateSubtitles?(audioBlob: Blob): Promise<SubtitleSegment[]>;
}
