# VibeStream

**Live Studio:** [gemini-vibestream.vercel.app](https://gemini-vibestream.vercel.app)

![VibeStream Cinema Slate & Amber Studio](docs/vibestream-hero.png)

I've built VibeStream as a browser-native video intelligence desk powered by **Google Gemini** multimodal analysis and **FFmpeg WebAssembly**. Drop in an MP4 or MOV file (up to `100 MB` and `5 minutes`), or click **Load Sample Reel** in the live app, and you'll get timestamped viral clips, an emotional retention curve, Creator DNA insights, and A/B/C thumbnail directions so you won't need a backend transcoding server.

## Why I Built This

Editing raw talking-head or podcast footage down to 30-second vertical clips takes hours of scrubbing timelines by hand. Most cloud clipping tools also upload your full video to remote servers and lock exports behind paywalls.

VibeStream keeps validation and clipping right inside your browser. You don't need a database or transcoding cluster, and you can test the entire studio flow immediately using the built-in sample reel before adding your own Gemini API key.

## Core Capabilities

- **Multimodal Clip Extraction (`services/geminiService.ts`):** Uses Gemini (`gemini-3-flash-preview`) with automatic exponential retry backoff and `Retry-After` handling to return timestamped clip windows (`start_time`, `end_time`), hook reasoning, and `0-100` virality scores.
- **In-Browser FFmpeg Clipping (`services/videoService.ts`):** Runs `@ffmpeg/ffmpeg` (`0.12.10`) in WebAssembly with strict timestamp validation (`SS`, `M:SS`, `MM:SS`, `H:MM:SS`) so you can trim clips locally.
- **Emotional Arc & Retention Telemetry:** Plots intensity shifts and dominant emotional cues across your video timeline, with NaN-safe SVG coordinate math.
- **Interactive Sample Mode & Session BYOK:** Click **Load Sample Reel** and you're exploring the full workbench right away, or paste your own Google AI Studio key into session memory (`setSessionGeminiApiKey`) so it's never sent to a third-party backend.
- **Automated Unit Tests (`tests/services.test.ts`):** `15` Node tests verifying API key sanitization, transient error retries, JSON fence stripping, timestamp math, and file validation. It doesn't let bad inputs waste API quota.

## Tech Stack

- **Frontend:** React 19, TypeScript 5.8, Vite 6.2, Tailwind CSS, Framer Motion 12, Lucide Icons
- **AI Models:** Google `@google/genai` (Gemini multimodal video analysis + Imagen thumbnail direction)
- **Video Processing:** `@ffmpeg/ffmpeg` + `@ffmpeg/util` (client-side WebAssembly)
- **Testing:** Node built-in test runner (`node --test tests/*.test.ts`)

## Local Development

```bash
git clone https://github.com/ahsankhizar5/gemini-vibestream.git
cd gemini-vibestream
npm install
```

Add your Gemini key in `.env.local` (never commit real keys):

```env
VITE_GEMINI_API_KEY=your_google_ai_studio_key
```

Run tests, typecheck, and start the dev server:

```bash
npm run typecheck
npm test
npm run dev
```

You're ready to open `http://localhost:5173`, test the sample reel, or analyze local MP4/MOV clips.

## Repository Structure

```text
gemini-vibestream/
  App.tsx                     Studio Workbench, Sample Reel mode, BYOK key state
  components/
    LandingPage.tsx           Cinema Slate & Amber landing page & contact sheet
    VideoUploader.tsx         Client-side MP4/MOV size & duration validator
    ResultCard.tsx            Clip score, audio cues, FFmpeg trim & thumbnail battle
    EmotionalArcMap.tsx       Emotional intensity timeline chart
    EngagementGraph.tsx       Retention velocity curve
    VibeMatchReport.tsx       Creator DNA summary card
    VibeDNAShowcase.tsx       High-retention creator reference patterns
  services/
    geminiService.ts          Gemini + Imagen client with retry backoff
    videoService.ts           FFmpeg.wasm trimming & timestamp math
    validation.ts             Strict payload & upload validation
    sampleData.ts             Built-in interactive sample creator reel
  tests/
    services.test.ts          15 automated Node unit tests
```

## Author & License

Built by **Ahsan Khizar** ([ahsankhizar.me](https://ahsankhizar.me) | [GitHub](https://github.com/ahsankhizar5) | [LinkedIn](https://www.linkedin.com/in/ahsankhizar5/)). Released under the MIT License.
