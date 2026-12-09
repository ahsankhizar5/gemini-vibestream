import type { AnalysisResult } from "../types";

export const SAMPLE_VIDEO_NAME = "founder_demo_breakdown_ep14.mp4";

export const SAMPLE_ANALYSIS_RESULT: AnalysisResult = {
  viral_clips: [
    {
      start_time: "00:42",
      end_time: "01:14",
      virality_score: 96,
      title: "The 4-Second Demo Hook",
      reason:
        "Opens with a sharp contrarian claim backed by a live metric shift. Zero filler words in the first three seconds keep vertical-feed viewers locked in.",
      thumbnail_description:
        "High-contrast editorial portrait beside bold yellow timecode marker '00:04' and clean waveform spike on matte charcoal background.",
      audio_reasoning:
        "Vocal pace increases 18% at 00:44 with clear dynamic emphasis on the core stat.",
      audio_intensity: 94,
    },
    {
      start_time: "01:58",
      end_time: "02:29",
      virality_score: 93,
      title: "Live Architecture Reveal",
      reason:
        "Bridges curiosity into concrete proof by walking through real latency benchmarks. Strong save-rate pattern for developer and founder audiences on Shorts and LinkedIn.",
      thumbnail_description:
        "Split contact-sheet frame showing before/after benchmark numbers in Kodak amber monospace over matte dark slate.",
      audio_reasoning:
        "Brief 0.6s pause before the punchline creates strong anticipation and retention recovery.",
      audio_intensity: 88,
    },
    {
      start_time: "03:10",
      end_time: "03:38",
      virality_score: 89,
      title: "Zero-Server FFmpeg Moment",
      reason:
        "Punchy engineering takeaway explaining how client-side WebAssembly eliminates transcoding server bills. Drives high comment debate.",
      thumbnail_description:
        "Minimalist terminal frame reading '0$ TRANSCODING BILL' paired with crisp yellow film-reel border.",
      audio_reasoning:
        "Steady authoritative cadence ideal for captioned autoplay viewing without sound.",
      audio_intensity: 84,
    },
  ],
  emotional_arc: [
    { time_str: "00:00", seconds: 0, intensity_score: 48, dominant_emotion: "Setup" },
    { time_str: "00:45", seconds: 45, intensity_score: 96, dominant_emotion: "Curiosity Spike" },
    { time_str: "01:20", seconds: 80, intensity_score: 64, dominant_emotion: "Context" },
    { time_str: "02:05", seconds: 125, intensity_score: 93, dominant_emotion: "Payoff" },
    { time_str: "02:45", seconds: 165, intensity_score: 58, dominant_emotion: "Transition" },
    { time_str: "03:15", seconds: 195, intensity_score: 89, dominant_emotion: "Insight" },
    { time_str: "04:00", seconds: 240, intensity_score: 72, dominant_emotion: "Close" },
  ],
  creator_dna: {
    archetype: "Technical Storyteller",
    audience_prediction:
      "Founders, AI engineers, and indie builders scrolling YouTube Shorts, Reels, and LinkedIn for concrete teardowns.",
    winning_formula:
      "Lead with a measurable failure or contrarian number inside 4 seconds, prove it visually by 00:18, and close on a reusable engineering takeaway.",
  },
};
