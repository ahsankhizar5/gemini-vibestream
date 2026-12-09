import React, { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, Film, Layers, Menu, Play, Sparkles, Terminal, X } from "lucide-react";
import { SAMPLE_ANALYSIS_RESULT } from "../services/sampleData";

interface LandingPageProps {
  onLaunch: () => void;
  onLoadSample: () => void;
  onShowcase: () => void;
}

const PROOF_CARDS = [
  {
    tag: "GEMINI MULTIMODAL",
    title: "Timestamped Hook Scoring",
    body: "Analyzes vocal energy shifts, visual pacing, and emotional spikes across raw footage with exact timecode windows.",
  },
  {
    tag: "FFMPEG.WASM",
    title: "In-Browser Video Clipping",
    body: "Trims and prepares clips locally in WebAssembly so you never pay for a heavy video transcoding server.",
  },
  {
    tag: "IMAGEN 3 BATTLE",
    title: "A/B/C Thumbnail Concepts",
    body: "Generates and ranks three distinct thumbnail directions tuned for 9:16 Reels, 16:9 YouTube, or 1:1 feeds.",
  },
  {
    tag: "15 UNIT TESTS",
    title: "Hardened Validation Pipeline",
    body: "Enforces MP4/MOV MIME checks, 100 MB size caps, retry backoff, and safe timestamp math before calling APIs.",
  },
];

const PIPELINE_STEPS = [
  {
    num: "01",
    title: "Client-Side Validation & Ingest",
    detail:
      "Drop an MP4 or MOV file up to 100 MB (max 5 minutes). VibeStream checks container metadata and duration locally before touching API quota.",
  },
  {
    num: "02",
    title: "Multimodal Hook & Emotional Arc Scoring",
    detail:
      "Gemini scans audio-visual pacing across the full timeline, pinpointing exact start and end timecodes, retention spikes, and platform angles.",
  },
  {
    num: "03",
    title: "Browser Clipping, Thumbnail Battle & Export",
    detail:
      "Inspect A/B/C thumbnail concepts, review your Creator DNA formula, trim clips with FFmpeg.wasm, or export the structured report as JSON.",
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onLaunch,
  onLoadSample,
  onShowcase,
}) => {
  const [selectedClipIdx, setSelectedClipIdx] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  const clips = SAMPLE_ANALYSIS_RESULT.viral_clips;
  const activeClip = clips[selectedClipIdx] || clips[0];

  return (
    <div className="min-h-screen bg-slateRoom text-filmInk">
      <header className="sticky top-0 z-40 border-b border-slateRoom-border bg-slateRoom/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="font-display text-lg font-extrabold tracking-[0.06em] text-kodak transition-opacity hover:opacity-85"
          >
            VIBESTREAM
          </button>

          <nav className="hidden items-center gap-7 text-sm text-filmInk-muted md:flex" aria-label="Main navigation">
            <a href="#cutroom" className="transition-colors hover:text-filmInk">
              Cutroom
            </a>
            <a href="#pipeline" className="transition-colors hover:text-filmInk">
              Pipeline
            </a>
            <button
              type="button"
              onClick={onShowcase}
              className="transition-colors hover:text-filmInk"
            >
              Creator DNA
            </button>
            <a
              href="https://github.com/ahsankhizar5/gemini-vibestream"
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-filmInk"
            >
              GitHub
            </a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <button
              type="button"
              onClick={onLaunch}
              className="rounded-md bg-kodak px-5 py-2 text-xs font-bold text-slateRoom transition-colors hover:bg-kodak-hover active:scale-[0.98]"
            >
              Launch Desk
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-slateRoom-border bg-slateRoom-card text-filmInk md:hidden"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-slateRoom-border bg-slateRoom-card px-4 pb-5 pt-3 md:hidden">
            <div className="flex flex-col gap-3 text-sm">
              <a href="#cutroom" onClick={() => setMobileOpen(false)} className="py-1.5 text-filmInk">
                Cutroom
              </a>
              <a href="#pipeline" onClick={() => setMobileOpen(false)} className="py-1.5 text-filmInk">
                Pipeline
              </a>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onShowcase();
                }}
                className="py-1.5 text-left text-filmInk"
              >
                Creator DNA
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onLaunch();
                }}
                className="mt-2 rounded-md bg-kodak px-4 py-2.5 text-center text-xs font-bold text-slateRoom"
              >
                Launch Desk
              </button>
            </div>
          </div>
        )}
      </header>

      <main>
        <section id="cutroom" className="film-grain pb-20 pt-16 sm:pb-24 sm:pt-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto max-w-4xl text-center"
            >
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-kodak">
                REEL 01 &middot; GEMINI MULTIMODAL CUTROOM &middot; FFMPEG.WASM
              </p>

              <h1 className="mt-5 font-display text-4xl font-bold leading-[1.04] tracking-tight text-filmInk sm:text-6xl lg:text-[64px]">
                Find the 30-second clip hiding inside your raw footage.
              </h1>

              <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-filmInk-muted sm:text-lg">
                A browser-native editing desk powered by Gemini multimodal analysis and FFmpeg WebAssembly. Drop in an MP4 or load our sample reel to inspect timestamped viral clips, emotional retention curves, and A/B/C thumbnail directions.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
                <button
                  type="button"
                  onClick={onLaunch}
                  className="inline-flex items-center gap-2 rounded-md bg-kodak px-6 py-3.5 text-sm font-bold text-slateRoom transition-colors hover:bg-kodak-hover active:scale-[0.98]"
                >
                  Open Studio Workbench
                  <ArrowRight size={16} />
                </button>
                <button
                  type="button"
                  onClick={onLoadSample}
                  className="inline-flex items-center gap-2 rounded-md border border-slateRoom-borderStrong bg-slateRoom-card px-6 py-3.5 text-sm font-semibold text-filmInk transition-colors hover:border-kodak hover:text-kodak active:scale-[0.98]"
                >
                  <Play size={15} />
                  Load Sample Reel
                </button>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.52, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3"
            >
              {clips.map((clip, idx) => {
                const active = idx === selectedClipIdx;
                return (
                  <button
                    key={clip.title}
                    type="button"
                    onClick={() => setSelectedClipIdx(idx)}
                    className={`rounded-xl border p-5 text-left transition-colors ${
                      active
                        ? "border-kodak bg-slateRoom-elevated"
                        : "border-slateRoom-border bg-slateRoom-card hover:border-slateRoom-borderStrong"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                      <span className="text-kodak">
                        TC {clip.start_time} - {clip.end_time}
                      </span>
                      <span className="rounded bg-kodak-soft px-2 py-0.5 text-kodak">
                        {clip.virality_score}/100
                      </span>
                    </div>
                    <h2 className="mt-3 font-display text-lg font-bold text-filmInk">
                      {clip.title}
                    </h2>
                    <p className="mt-2 text-xs leading-relaxed text-filmInk-muted">
                      {clip.reason}
                    </p>
                  </button>
                );
              })}
            </motion.div>

            <div className="mt-5 rounded-xl border border-slateRoom-border bg-slateRoom-card p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-wider text-kodak">
                    Active Contact Sheet &middot; Audio Intensity {activeClip.audio_intensity}/100
                  </span>
                  <p className="mt-1 text-sm text-filmInk">
                    <strong>Audio Cue:</strong> {activeClip.audio_reasoning}
                  </p>
                  <p className="mt-1 text-xs text-filmInk-muted">
                    <strong>Thumbnail Direction:</strong> {activeClip.thumbnail_description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onLoadSample}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-kodak/50 bg-kodak-soft px-4 py-2 font-mono text-xs font-semibold text-kodak transition-colors hover:bg-kodak hover:text-slateRoom"
                >
                  Inspect Full Report
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-slateRoom-border bg-slateRoom-card/40 py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {PROOF_CARDS.map((card) => (
                <div key={card.tag} className="cinema-card cinema-card-hover p-5">
                  <span className="font-mono text-[11px] font-semibold tracking-wider text-kodak">
                    {card.tag}
                  </span>
                  <h2 className="mt-2.5 font-display text-lg font-bold text-filmInk">
                    {card.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-filmInk-muted">
                    {card.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="pipeline" className="border-t border-slateRoom-border py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-widest text-kodak">
                Editing Pipeline
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold text-filmInk sm:text-4xl">
                Three steps from raw MP4 to ranked vertical clips.
              </h2>
              <p className="mt-3 text-base text-filmInk-muted">
                Every stage runs cleanly inside the browser with zero server-side video storage.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
              {PIPELINE_STEPS.map((step) => (
                <div key={step.num} className="cinema-card p-6">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-kodak-soft font-mono text-xs font-bold text-kodak">
                    {step.num}
                  </span>
                  <h3 className="mt-4 font-display text-xl font-bold text-filmInk">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-filmInk-muted">
                    {step.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-slateRoom-border bg-slateRoom-card/40 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-widest text-kodak">
                Open-Source Access
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold text-filmInk sm:text-4xl">
                Test with sample footage or plug in your Gemini key.
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="cinema-card flex flex-col justify-between border-kodak/60 p-6">
                <div>
                  <span className="font-mono text-[11px] font-semibold text-kodak">
                    INSTANT DEMO
                  </span>
                  <h3 className="mt-2 font-display text-2xl font-bold text-filmInk">
                    Interactive Sample Reel
                  </h3>
                  <p className="mt-2.5 text-sm text-filmInk-muted">
                    Inspect real viral clip cards, emotional arc telemetry, Creator DNA, and JSON export right away with zero API setup.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onLoadSample}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-md bg-kodak px-4 py-2.5 text-xs font-bold text-slateRoom transition-colors hover:bg-kodak-hover"
                >
                  <Film size={14} />
                  Load Sample Reel
                </button>
              </div>

              <div className="cinema-card flex flex-col justify-between p-6">
                <div>
                  <span className="font-mono text-[11px] font-semibold text-filmInk-muted">
                    LIVE FOOTAGE
                  </span>
                  <h3 className="mt-2 font-display text-2xl font-bold text-filmInk">
                    Bring Your Own Gemini Key
                  </h3>
                  <p className="mt-2.5 text-sm text-filmInk-muted">
                    Enter your Google AI Studio key directly in the Workbench session memory to analyze your own MP4 or MOV files.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onLaunch}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-md border border-slateRoom-borderStrong bg-slateRoom px-4 py-2.5 text-xs font-semibold text-filmInk transition-colors hover:border-kodak hover:text-kodak"
                >
                  <Sparkles size={14} />
                  Open Workbench
                </button>
              </div>

              <div className="cinema-card flex flex-col justify-between p-6">
                <div>
                  <span className="font-mono text-[11px] font-semibold text-filmInk-muted">
                    MIT LICENSE
                  </span>
                  <h3 className="mt-2 font-display text-2xl font-bold text-filmInk">
                    Self-Hosted Vite + React 19
                  </h3>
                  <p className="mt-2.5 text-sm text-filmInk-muted">
                    Clone the repo, run all 15 Node unit tests, and deploy a static production build to Vercel in under a minute.
                  </p>
                </div>
                <a
                  href="https://github.com/ahsankhizar5/gemini-vibestream"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-md border border-slateRoom-borderStrong bg-slateRoom px-4 py-2.5 text-xs font-semibold text-filmInk transition-colors hover:border-kodak hover:text-kodak"
                >
                  <Terminal size={14} />
                  Inspect Source on GitHub
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slateRoom-border bg-slateRoom py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <span className="font-display text-base font-extrabold tracking-[0.06em] text-kodak">
                VIBESTREAM
              </span>
              <p className="mt-3 text-xs leading-relaxed text-filmInk-muted">
                Open-source browser video intelligence workbench built with React 19, TypeScript, Gemini multimodal API, and FFmpeg.wasm.
              </p>
            </div>
            <div>
              <h4 className="font-mono text-[11px] uppercase tracking-wider text-filmInk-subtle">
                Studio
              </h4>
              <ul className="mt-3 space-y-2 text-xs text-filmInk-muted">
                <li>
                  <button type="button" onClick={onLaunch} className="hover:text-kodak">
                    Open Workbench
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onLoadSample} className="hover:text-kodak">
                    Sample Creator Reel
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onShowcase} className="hover:text-kodak">
                    Creator DNA Showcase
                  </button>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-mono text-[11px] uppercase tracking-wider text-filmInk-subtle">
                Engineering
              </h4>
              <ul className="mt-3 space-y-2 text-xs text-filmInk-muted">
                <li>
                  <a
                    href="https://github.com/ahsankhizar5/gemini-vibestream"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-kodak"
                  >
                    GitHub Repository
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/ahsankhizar5/gemini-vibestream/blob/main/DOCUMENTATION.md"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-kodak"
                  >
                    Technical Docs
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/ahsankhizar5/gemini-vibestream/issues"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-kodak"
                  >
                    Report an Issue
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-mono text-[11px] uppercase tracking-wider text-filmInk-subtle">
                Author &amp; License
              </h4>
              <ul className="mt-3 space-y-2 text-xs text-filmInk-muted">
                <li>
                  <a
                    href="https://ahsankhizar.me"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-kodak"
                  >
                    ahsankhizar.me
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.linkedin.com/in/ahsankhizar5/"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-kodak"
                  >
                    LinkedIn
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/ahsankhizar5/gemini-vibestream/blob/main/LICENSE"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-kodak"
                  >
                    MIT License
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slateRoom-border pt-6 text-xs text-filmInk-subtle">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 size={13} className="text-kodak" />
              Built by Ahsan Khizar. Zero server-side footage storage.
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono">
              <Layers size={13} />
              React 19 &middot; Vite 6 &middot; FFmpeg.wasm
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};
