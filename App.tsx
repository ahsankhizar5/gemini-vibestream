import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowLeft,
  Download,
  Film,
  KeyRound,
  Play,
  RotateCcw,
  Sparkles,
  TrendingUp,
  Video,
} from "lucide-react";
import VideoUploader from "./components/VideoUploader";
import ResultCard from "./components/ResultCard";
import SkeletonCard from "./components/SkeletonCard";
import EmotionalArcMap from "./components/EmotionalArcMap";
import EngagementGraph from "./components/EngagementGraph";
import VibeMatchReport from "./components/VibeMatchReport";
import { LandingPage } from "./components/LandingPage";
import { VibeDNAShowcase } from "./components/VibeDNAShowcase";
import { AnalysisResult, AspectRatio, EngagementPoint, VideoFile } from "./types";
import {
  analyzeVideo,
  classifyGeminiError,
  hasValidGeminiApiKey,
  setSessionGeminiApiKey,
} from "./services/geminiService";
import { SAMPLE_ANALYSIS_RESULT, SAMPLE_VIDEO_NAME } from "./services/sampleData";

const ASPECT_RATIOS: AspectRatio[] = ["16:9", "9:16", "1:1", "4:3", "3:4"];

const App: React.FC = () => {
  const [viewMode, setViewMode] = useState<"LANDING" | "APP" | "VIBE_DNA">("LANDING");
  const [selectedVideo, setSelectedVideo] = useState<VideoFile | null>(null);
  const [stylePrefs, setStylePrefs] = useState<string>("");
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("16:9");
  const [sessionKey, setSessionKey] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<AnalysisResult | null>(null);
  const [isSampleMode, setIsSampleMode] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleVideoSelect = (video: VideoFile | null) => {
    setSelectedVideo((prev) => {
      if (prev?.previewUrl && prev.previewUrl !== video?.previewUrl) {
        URL.revokeObjectURL(prev.previewUrl);
      }
      return video;
    });
    if (video) {
      setIsSampleMode(false);
    }
  };

  const handleSessionKeyChange = (value: string) => {
    setSessionKey(value);
    setSessionGeminiApiKey(value);
  };

  const handleResetAnalysis = () => {
    setResults(null);
    setIsSampleMode(false);
    setError(null);
    handleVideoSelect(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleLoadSample = () => {
    setError(null);
    setLoading(false);
    setIsSampleMode(true);
    setResults(SAMPLE_ANALYSIS_RESULT);
    setViewMode("APP");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAnalyze = async () => {
    if (!selectedVideo) return;

    if (!hasValidGeminiApiKey()) {
      setError(
        "Enter your Google Gemini API key in the Session Key box above (or click Load Sample Reel to inspect a full demo analysis)."
      );
      return;
    }

    setLoading(true);
    setError(null);
    setIsSampleMode(false);
    setResults(null);
    try {
      const mimeType = selectedVideo.file.type || "video/mp4";
      const response = await analyzeVideo(selectedVideo.base64, mimeType);
      setResults(response);
    } catch (err: unknown) {
      setError(classifyGeminiError(err, "Analysis Failed"));
    } finally {
      setLoading(false);
    }
  };

  const exportToJson = () => {
    if (!results) return;
    const reportData = {
      app: "VibeStream AI",
      mode: isSampleMode ? "sample_reel" : "live_gemini",
      timestamp: new Date().toISOString(),
      video: {
        name: isSampleMode ? SAMPLE_VIDEO_NAME : selectedVideo?.file.name,
        metadata: selectedVideo?.metadata,
      },
      ...results,
    };
    const blob = new Blob([JSON.stringify(reportData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `VibeStream_Report_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const engagementPoints: EngagementPoint[] = useMemo(() => {
    if (!results) return [];
    return results.emotional_arc.map((point) => ({
      engagement_score: point.intensity_score,
      emotion_label: point.dominant_emotion,
      timestamp_str: point.time_str,
    }));
  }, [results]);

  if (viewMode === "LANDING") {
    return (
      <LandingPage
        onLaunch={() => {
          setViewMode("APP");
          window.scrollTo(0, 0);
        }}
        onLoadSample={handleLoadSample}
        onShowcase={() => {
          setViewMode("VIBE_DNA");
          window.scrollTo(0, 0);
        }}
      />
    );
  }

  if (viewMode === "VIBE_DNA") {
    return (
      <VibeDNAShowcase
        onBack={() => {
          setViewMode("LANDING");
          window.scrollTo(0, 0);
        }}
        onLaunchStudio={() => {
          setViewMode("APP");
          window.scrollTo(0, 0);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slateRoom text-filmInk">
      <header className="sticky top-0 z-40 border-b border-slateRoom-border bg-slateRoom/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setViewMode("LANDING")}
              className="inline-flex items-center gap-1.5 rounded-md border border-slateRoom-border bg-slateRoom-card px-3 py-1.5 text-xs font-medium text-filmInk-muted transition-colors hover:border-kodak hover:text-filmInk"
            >
              <ArrowLeft size={14} />
              Home
            </button>
            <span className="font-display text-base font-extrabold tracking-[0.06em] text-kodak">
              VIBESTREAM DESK
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center gap-1.5 rounded-md border border-kodak/50 bg-kodak-soft px-3.5 py-1.5 font-mono text-xs font-semibold text-kodak transition-colors hover:bg-kodak hover:text-slateRoom"
            >
              <Play size={13} />
              Load Sample Reel
            </button>
            {results && (
              <>
                <button
                  type="button"
                  onClick={exportToJson}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slateRoom-border bg-slateRoom-card px-3.5 py-1.5 text-xs font-medium text-filmInk transition-colors hover:border-kodak"
                >
                  <Download size={13} />
                  JSON
                </button>
                <button
                  type="button"
                  onClick={handleResetAnalysis}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slateRoom-border bg-slateRoom-card px-3 py-1.5 text-xs font-medium text-filmInk-muted transition-colors hover:text-filmInk"
                >
                  <RotateCcw size={13} />
                  Reset
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        <section className="cinema-card p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-kodak">
                Cinema Cutroom Workbench
              </p>
              <h1 className="mt-2 font-display text-3xl font-bold text-filmInk sm:text-4xl">
                Upload raw footage or inspect a sample analysis.
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-filmInk-muted">
                MP4 and MOV clips up to 100 MB (5 minutes) are validated locally before Gemini multimodal extraction.
              </p>
            </div>

            <div className="w-full max-w-sm">
              <label
                htmlFor="session-key"
                className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-filmInk-muted"
              >
                <KeyRound size={12} className="text-kodak" />
                Session Gemini API Key (BYOK, memory only)
              </label>
              <input
                id="session-key"
                type="password"
                value={sessionKey}
                onChange={(e) => handleSessionKeyChange(e.target.value)}
                placeholder="AIza... (optional for live upload)"
                className="mt-1.5 w-full rounded-md border border-slateRoom-border bg-slateRoom px-3.5 py-2 font-mono text-xs text-filmInk outline-none focus:border-kodak"
              />
            </div>
          </div>

          {error && (
            <div className="mt-5 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
              {error}
            </div>
          )}

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <VideoUploader
                selectedVideo={selectedVideo}
                onVideoSelect={handleVideoSelect}
                disabled={loading}
              />
            </div>

            <div className="flex flex-col justify-between space-y-5 rounded-xl border border-slateRoom-border bg-slateRoom p-5 lg:col-span-5">
              <div className="space-y-4">
                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-filmInk-muted">
                    Target Aspect Ratio
                  </label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {ASPECT_RATIOS.map((ratio) => (
                      <button
                        key={ratio}
                        type="button"
                        onClick={() => setAspectRatio(ratio)}
                        className={`rounded-md border px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                          aspectRatio === ratio
                            ? "border-kodak bg-kodak text-slateRoom"
                            : "border-slateRoom-border bg-slateRoom-card text-filmInk-muted hover:text-filmInk"
                        }`}
                      >
                        {ratio}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="style-prefs"
                    className="block font-mono text-[11px] uppercase tracking-wider text-filmInk-muted"
                  >
                    Thumbnail &amp; Cut Direction (Optional)
                  </label>
                  <input
                    id="style-prefs"
                    value={stylePrefs}
                    onChange={(e) => setStylePrefs(e.target.value)}
                    placeholder="e.g. High-contrast tech teardown, punchy hooks"
                    className="mt-2 w-full rounded-md border border-slateRoom-border bg-slateRoom-card px-3.5 py-2.5 text-sm text-filmInk outline-none focus:border-kodak"
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleAnalyze}
                  disabled={!selectedVideo || loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-kodak px-5 py-3 text-sm font-bold text-slateRoom transition-colors hover:bg-kodak-hover disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Sparkles size={16} />
                  {loading ? "Analyzing Footage with Gemini..." : "Analyze Uploaded Footage"}
                </button>
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-slateRoom-borderStrong bg-slateRoom-card px-4 py-2.5 text-xs font-semibold text-filmInk transition-colors hover:border-kodak hover:text-kodak"
                >
                  <Film size={14} />
                  Or Load Sample Creator Reel (No Key Needed)
                </button>
              </div>
            </div>
          </div>
        </section>

        {loading && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        )}

        {results && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="space-y-8"
          >
            {isSampleMode && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-kodak/40 bg-kodak-soft px-5 py-3.5 text-xs text-filmInk">
                <span className="font-mono">
                  SAMPLE SESSION ACTIVE &middot; {SAMPLE_VIDEO_NAME} (3 viral clips, 7 emotional arc markers)
                </span>
                <button
                  type="button"
                  onClick={exportToJson}
                  className="font-mono font-semibold text-kodak underline"
                >
                  Download JSON Report
                </button>
              </div>
            )}

            <section className="space-y-4">
              <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-kodak">
                <Video size={14} />
                Extracted Viral Clips ({results.viral_clips.length})
              </div>
              <div className="grid grid-cols-1 gap-6">
                {results.viral_clips.map((segment, idx) => (
                  <ResultCard
                    key={`${idx}-${segment.title}`}
                    segment={segment}
                    index={idx}
                    videoFile={selectedVideo?.file}
                    videoUrl={selectedVideo?.previewUrl}
                    aspectRatio={aspectRatio}
                    stylePreferences={stylePrefs}
                  />
                ))}
              </div>
            </section>

            <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="cinema-card p-6">
                <div className="mb-4 flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-kodak">
                  <Activity size={14} />
                  Emotional Arc Telemetry
                </div>
                <EmotionalArcMap data={results.emotional_arc} />
              </div>

              <div className="cinema-card p-6">
                <div className="mb-4 flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-kodak">
                  <TrendingUp size={14} />
                  Retention Velocity
                </div>
                <EngagementGraph data={engagementPoints} />
              </div>
            </section>

            <section className="cinema-card p-6">
              <VibeMatchReport dna={results.creator_dna} />
            </section>
          </motion.div>
        )}
      </main>
    </div>
  );
};

export default App;
