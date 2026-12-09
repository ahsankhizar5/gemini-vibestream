import React from "react";
import { ArrowLeft, ArrowRight, Film, TrendingUp } from "lucide-react";

interface VibeDNAShowcaseProps {
  onBack: () => void;
  onLaunchStudio: () => void;
}

const REFERENCE_STUDIES = [
  {
    platform: "YouTube Shorts · 9:16",
    score: "96/100",
    title: "4-Second Contrarian Engineering Hook",
    peak: "00:04 - 00:34",
    insight:
      "Opens with a single verifiable metric instead of a greeting. Keeps first-3-second swipe-away below 18%.",
  },
  {
    platform: "LinkedIn Native Video · 1:1",
    score: "93/100",
    title: "Before/After Live Architecture Breakdown",
    peak: "00:18 - 00:52",
    insight:
      "Pairs visual architecture proof with clean burned-in captions so muted autoplay viewers follow the entire arc.",
  },
  {
    platform: "Instagram Reels · 9:16",
    score: "91/100",
    title: "Fast-Cut Build Log & Latency Reveal",
    peak: "00:11 - 00:41",
    insight:
      "A 0.5-second silence beat right before the final benchmark creates a measurable retention spike on replay.",
  },
];

export const VibeDNAShowcase: React.FC<VibeDNAShowcaseProps> = ({
  onBack,
  onLaunchStudio,
}) => {
  return (
    <div className="min-h-screen bg-slateRoom text-filmInk">
      <header className="sticky top-0 z-40 border-b border-slateRoom-border bg-slateRoom/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-md border border-slateRoom-border bg-slateRoom-card px-3 py-1.5 text-xs font-medium text-filmInk-muted transition-colors hover:border-kodak hover:text-filmInk"
          >
            <ArrowLeft size={14} />
            Back to Cutroom
          </button>
          <button
            type="button"
            onClick={onLaunchStudio}
            className="inline-flex items-center gap-1.5 rounded-md bg-kodak px-4 py-2 text-xs font-bold text-slateRoom transition-colors hover:bg-kodak-hover"
          >
            Open Workbench
            <ArrowRight size={14} />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
        <section className="max-w-3xl">
          <p className="font-mono text-xs uppercase tracking-widest text-kodak">
            Creator DNA Reference Library
          </p>
          <h1 className="mt-2 font-display text-4xl font-bold text-filmInk sm:text-5xl">
            Structural patterns behind high-retention clips.
          </h1>
          <p className="mt-3 text-base text-filmInk-muted">
            Curated pacing archetypes used by VibeStream when scoring uploaded footage across Shorts, Reels, and LinkedIn video.
          </p>
        </section>

        <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {REFERENCE_STUDIES.map((study) => (
            <article key={study.title} className="cinema-card cinema-card-hover p-6">
              <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                <span className="text-filmInk-muted">{study.platform}</span>
                <span className="rounded bg-kodak-soft px-2 py-0.5 font-semibold text-kodak">
                  {study.score}
                </span>
              </div>
              <h2 className="mt-4 font-display text-xl font-bold text-filmInk">
                {study.title}
              </h2>
              <p className="mt-2 font-mono text-xs text-kodak">Peak window: {study.peak}</p>
              <p className="mt-3 text-sm leading-relaxed text-filmInk-muted">{study.insight}</p>
            </article>
          ))}
        </section>

        <section className="cinema-card flex flex-col items-start justify-between gap-5 p-7 sm:flex-row sm:items-center">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-xs uppercase text-kodak">
              <TrendingUp size={14} />
              Ready to test your own pacing?
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-filmInk">
              Launch the Studio Workbench and run the sample reel or your own MP4.
            </h2>
          </div>
          <button
            type="button"
            onClick={onLaunchStudio}
            className="inline-flex shrink-0 items-center gap-2 rounded-md bg-kodak px-5 py-3 text-xs font-bold text-slateRoom transition-colors hover:bg-kodak-hover"
          >
            <Film size={15} />
            Open Studio Workbench
          </button>
        </section>
      </main>
    </div>
  );
};
