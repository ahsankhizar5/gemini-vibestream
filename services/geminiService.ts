import { GoogleGenAI, Type, SafetyFilterLevel, PersonGeneration } from "@google/genai";
import type { GenerateContentResponse } from "@google/genai";
import type {
  AnalysisResult,
  AspectRatio,
  ViralSegment,
  EmotionalArcPoint,
  BattleResult,
  ThumbnailVariation,
  ShowcaseData,
} from "../types";

const PLACEHOLDER_API_KEYS = new Set([
  'your_api_key_here',
  'your_gemini_api_key_here',
  'placeholder_api_key',
  'changeme',
]);

const API_DELAY_MS = 1500;
const DEFAULT_MAX_RETRY_ATTEMPTS = 3;
const DEFAULT_BASE_RETRY_DELAY_MS = 1000;
const DEFAULT_MAX_RETRY_DELAY_MS = 10000;

export interface ApiKeySources {
  viteKey?: string;
  envKey?: string;
  fallbackKey?: string;
}

export interface RetryOptions {
  maxAttempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  sleep?: (ms: number) => Promise<void>;
}

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const sanitizeApiKey = (candidate: unknown): string | null => {
  if (typeof candidate !== 'string') return null;
  const trimmed = candidate.trim();
  if (!trimmed) return null;
  if (PLACEHOLDER_API_KEYS.has(trimmed.toLowerCase())) return null;
  return trimmed;
};

let sessionRuntimeApiKey: string | null = null;

export const setSessionGeminiApiKey = (key: string | null): void => {
  sessionRuntimeApiKey = sanitizeApiKey(key);
};

/**
 * Resolves a valid Gemini API key across session BYOK, Vite (import.meta.env), and defined process.env sources,
 * rejecting empty strings and template placeholders.
 */
export const resolveGeminiApiKey = (overrides?: ApiKeySources): string | null => {
  const viteKey =
    overrides && 'viteKey' in overrides
      ? overrides.viteKey
      : (import.meta as { env?: Record<string, unknown> }).env?.VITE_GEMINI_API_KEY;

  const processEnv =
    typeof process !== 'undefined' && process.env
      ? (process.env as Record<string, unknown>)
      : undefined;

  const envKey =
    overrides && 'envKey' in overrides ? overrides.envKey : processEnv?.GEMINI_API_KEY;
  const fallbackKey =
    overrides && 'fallbackKey' in overrides ? overrides.fallbackKey : processEnv?.API_KEY;

  return (
    sanitizeApiKey(viteKey) ??
    sanitizeApiKey(envKey) ??
    sanitizeApiKey(fallbackKey) ??
    (overrides ? null : sessionRuntimeApiKey) ??
    null
  );
};

export const hasValidGeminiApiKey = (): boolean => resolveGeminiApiKey() !== null;

const getAI = (): GoogleGenAI => {
  const apiKey = resolveGeminiApiKey();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured. Add GEMINI_API_KEY or VITE_GEMINI_API_KEY to .env.local');
  }
  return new GoogleGenAI({ apiKey });
};

const getErrorStatus = (error: unknown): number | null => {
  if (!error || typeof error !== 'object') return null;
  const errObj = error as Record<string, unknown>;
  const direct = errObj.status ?? errObj.statusCode ?? errObj.code;
  if (typeof direct === 'number' && Number.isFinite(direct)) return direct;
  if (errObj.response && typeof errObj.response === 'object') {
    const resStatus = (errObj.response as Record<string, unknown>).status;
    if (typeof resStatus === 'number' && Number.isFinite(resStatus)) return resStatus;
  }
  return null;
};

export const extractRetryAfterMs = (error: unknown): number | null => {
  if (!error || typeof error !== 'object') return null;
  const errObj = error as Record<string, unknown>;
  const headers = (errObj.headers ?? (errObj.response as Record<string, unknown> | undefined)?.headers) as
    | Record<string, unknown>
    | { get?: (key: string) => string | null }
    | undefined;

  let rawHeader: unknown;
  if (headers) {
    if (typeof (headers as { get?: unknown }).get === 'function') {
      rawHeader = (headers as { get: (key: string) => string | null }).get('retry-after');
    } else {
      const record = headers as Record<string, unknown>;
      rawHeader = record['retry-after'] ?? record['Retry-After'];
    }
  }

  if (typeof rawHeader === 'number' && Number.isFinite(rawHeader) && rawHeader > 0) {
    return Math.min(rawHeader * 1000, 30000);
  }
  if (typeof rawHeader === 'string' && rawHeader.trim()) {
    const seconds = Number(rawHeader.trim());
    if (Number.isFinite(seconds) && seconds > 0) {
      return Math.min(seconds * 1000, 30000);
    }
  }

  const message = error instanceof Error ? error.message : String(error);
  const retryMatch = message.match(/retry(?:\s+after|\s+in)?\s+(\d+(?:\.\d+)?)\s*s/i);
  if (retryMatch) {
    const seconds = Number(retryMatch[1]);
    if (Number.isFinite(seconds) && seconds > 0) {
      return Math.min(Math.round(seconds * 1000), 30000);
    }
  }

  return null;
};

/**
 * Classifies whether a Gemini / Imagen error is transient and safe to retry.
 */
export const isRetryableGeminiError = (error: unknown): boolean => {
  const status = getErrorStatus(error);
  if (status !== null) {
    if ([400, 401, 403, 404, 422].includes(status)) return false;
    if ([408, 429, 500, 502, 503, 504].includes(status)) return true;
  }

  const message = (error instanceof Error ? error.message : String(error || '')).toLowerCase();

  if (
    message.includes('api key') ||
    message.includes('api_key') ||
    message.includes('permission_denied') ||
    message.includes('invalid_argument') ||
    message.includes('safety') ||
    message.includes('blocked')
  ) {
    return false;
  }

  return (
    message.includes('429') ||
    message.includes('503') ||
    message.includes('502') ||
    message.includes('504') ||
    message.includes('500') ||
    message.includes('resource_exhausted') ||
    message.includes('unavailable') ||
    message.includes('rate limit') ||
    message.includes('overloaded') ||
    message.includes('timeout') ||
    message.includes('timed out') ||
    message.includes('network') ||
    message.includes('fetch failed') ||
    message.includes('econnreset') ||
    message.includes('etimedout')
  );
};

/**
 * Retries transient API errors with exponential backoff and optional Retry-After support.
 */
export const withRetry = async <T>(
  operation: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> => {
  const maxAttempts = Math.max(1, options.maxAttempts ?? DEFAULT_MAX_RETRY_ATTEMPTS);
  const baseDelayMs = options.baseDelayMs ?? DEFAULT_BASE_RETRY_DELAY_MS;
  const maxDelayMs = options.maxDelayMs ?? DEFAULT_MAX_RETRY_DELAY_MS;
  const sleep = options.sleep ?? delay;

  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt >= maxAttempts || !isRetryableGeminiError(error)) {
        throw error;
      }

      const retryAfterMs = extractRetryAfterMs(error);
      const exponentialMs = Math.min(baseDelayMs * Math.pow(2, attempt - 1), maxDelayMs);
      const waitMs = retryAfterMs !== null ? Math.max(retryAfterMs, exponentialMs) : exponentialMs;
      await sleep(waitMs);
    }
  }

  throw lastError;
};

/**
 * Strips optional markdown code fences and parses a JSON string payload.
 */
export const extractJsonPayload = (rawText: string | undefined | null): unknown => {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    throw new Error('Empty response received from Gemini API');
  }

  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const jsonText = fencedMatch ? fencedMatch[1].trim() : trimmed;

  try {
    return JSON.parse(jsonText);
  } catch {
    throw new Error('Invalid JSON response received from Gemini API');
  }
};

const clampScore = (value: unknown, min: number, max: number, fallback: number): number => {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
};

const nonEmptyString = (value: unknown, fallback: string): string => {
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim();
  }
  return fallback;
};

/**
 * Validates and normalizes the structured Gemini video analysis payload so
 * out-of-range scores or partial fields cannot crash visualizations or cards.
 */
export const validateAndNormalizeAnalysisResult = (raw: unknown): AnalysisResult => {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid analysis response structure from Gemini API');
  }

  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.viral_clips) || obj.viral_clips.length === 0) {
    throw new Error('Gemini analysis did not return any viral clips');
  }

  const viral_clips: ViralSegment[] = obj.viral_clips.map((item, idx) => {
    const clip = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const start_time = nonEmptyString(clip.start_time, '0:00');
    const end_time = nonEmptyString(clip.end_time, '0:15');
    return {
      start_time,
      end_time,
      virality_score: Number(clampScore(clip.virality_score, 0, 10, 7).toFixed(1)),
      reason: nonEmptyString(clip.reason, 'High-engagement highlight moment detected by AI.'),
      title: nonEmptyString(clip.title, `Viral Highlight #${idx + 1}`),
      thumbnail_description: nonEmptyString(
        clip.thumbnail_description,
        `High-contrast expressive thumbnail for ${nonEmptyString(clip.title, `Highlight ${idx + 1}`)}`
      ),
      audio_reasoning: nonEmptyString(clip.audio_reasoning, 'Notable vocal energy and pacing shift.'),
      audio_intensity: Math.round(clampScore(clip.audio_intensity, 0, 100, 75)),
    };
  });

  const rawArc = Array.isArray(obj.emotional_arc) ? obj.emotional_arc : [];
  const emotional_arc: EmotionalArcPoint[] = rawArc
    .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object'))
    .map((point, idx) => ({
      time_str: nonEmptyString(point.time_str, `0:${String(idx * 5).padStart(2, '0')}`),
      seconds: Math.max(0, clampScore(point.seconds, 0, 86400, idx * 5)),
      intensity_score: Number(clampScore(point.intensity_score, 0, 10, 5).toFixed(1)),
      dominant_emotion: nonEmptyString(point.dominant_emotion, 'Neutral'),
    }));

  const rawDna = (obj.creator_dna && typeof obj.creator_dna === 'object'
    ? obj.creator_dna
    : {}) as Record<string, unknown>;

  const creator_dna = {
    archetype: nonEmptyString(rawDna.archetype, 'Dynamic Storyteller'),
    audience_prediction: nonEmptyString(
      rawDna.audience_prediction,
      'Strong hook retention with shareable emotional beats.'
    ),
    winning_formula: nonEmptyString(
      rawDna.winning_formula,
      'Lead with the highest-energy visual hook within the first 3 seconds.'
    ),
  };

  return {
    viral_clips,
    emotional_arc,
    creator_dna,
  };
};

export const validateShowcaseData = (raw: unknown): ShowcaseData => {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid response structure from API');
  }

  const data = raw as Record<string, unknown>;
  if (!data.globalStats || typeof data.globalStats !== 'object' || !Array.isArray(data.viralHits) || data.viralHits.length === 0) {
    throw new Error('Invalid response structure from API');
  }

  const stats = data.globalStats as Record<string, unknown>;

  return {
    globalStats: {
      totalVideosAnalyzed: Math.max(0, Math.round(clampScore(stats.totalVideosAnalyzed, 0, 1e9, 75000))),
      totalViralMomentsFound: Math.max(0, Math.round(clampScore(stats.totalViralMomentsFound, 0, 1e9, 30000))),
      averageViralScore: Number(clampScore(stats.averageViralScore, 0, 10, 8.2).toFixed(1)),
      topPerformingCategory: nonEmptyString(stats.topPerformingCategory, 'Tech Reviews'),
      totalPlatformsOptimized: Math.max(1, Math.round(clampScore(stats.totalPlatformsOptimized, 1, 20, 3))),
    },
    viralHits: data.viralHits
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((hit, idx) => ({
        title: nonEmptyString(hit.title, `Featured Viral Hit #${idx + 1}`),
        creator: nonEmptyString(hit.creator, 'Creator'),
        viralScore: Number(clampScore(hit.viralScore, 0, 10, 8.5).toFixed(1)),
        views: nonEmptyString(hit.views, '1.0M'),
        engagementRate: nonEmptyString(hit.engagementRate, '12.0%'),
        platform: nonEmptyString(hit.platform, 'YouTube'),
        peakMoment: nonEmptyString(hit.peakMoment, '0:10-0:25'),
        insight: nonEmptyString(hit.insight, 'High retention driven by an immediate visual hook.'),
        category: nonEmptyString(hit.category, 'Entertainment'),
      })),
  };
};

/**
 * Formats Gemini/Imagen errors into consistent, user-friendly guidance.
 */
export const classifyGeminiError = (error: unknown, fallbackPrefix = 'Analysis Failed'): string => {
  const message = error instanceof Error ? error.message : String(error || 'Unknown error');
  const lower = message.toLowerCase();

  if (lower.includes('api key') || lower.includes('api_key') || lower.includes('gemini_api_key')) {
    return 'API Key Issue: Please check your GEMINI_API_KEY or VITE_GEMINI_API_KEY configuration in .env.local.';
  }
  if (lower.includes('429') || lower.includes('quota') || lower.includes('rate limit') || lower.includes('resource_exhausted')) {
    return 'Quota or Rate Limit Reached: Gemini API usage limit hit. Please wait a moment and try again.';
  }
  if (lower.includes('network') || lower.includes('fetch') || lower.includes('timeout') || lower.includes('econnreset')) {
    return 'Network Error: Unable to reach the Gemini API. Please check your internet connection and retry.';
  }
  if (lower.includes('invalid json') || lower.includes('invalid response') || lower.includes('invalid analysis')) {
    return 'Invalid AI Response: Received malformed structured data from Gemini. Please retry.';
  }
  return `${fallbackPrefix}: ${message}`;
};

export const analyzeVideo = async (videoBase64: string, mimeType: string): Promise<AnalysisResult> => {
  if (!videoBase64 || !mimeType) {
    throw new Error('Video payload and MIME type are required for analysis');
  }

  const ai = getAI();
  try {
    const response: GenerateContentResponse = await withRetry(() =>
      ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          {
            parts: [
              { inlineData: { mimeType, data: videoBase64 } },
              {
                text: "You are an expert viral content strategist. Analyze the video for emotional spikes, humor, and engagement. Listen specifically to the audio track (tonality, silence, laughter, music sync, pacing). Also, analyze the creator's overall identity (Pacing, Tone, Visual Style) to extract a 'Vibe Signature'. Output three things in JSON format: 1. viral_clips: List of top 3 moments (virality_score on 0-10 scale, audio_intensity on 0-100 scale, timestamps as M:SS). 2. emotional_arc: Flow every 3-5 seconds (intensity_score on 0-10 scale). 3. creator_dna: Object with 'archetype' (e.g. 'The Chaotic Educator'), 'audience_prediction' (insight about engagement), and 'winning_formula' (1-sentence strategic advice).",
              },
            ],
          },
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              viral_clips: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    start_time: { type: Type.STRING },
                    end_time: { type: Type.STRING },
                    virality_score: { type: Type.NUMBER },
                    reason: { type: Type.STRING },
                    title: { type: Type.STRING },
                    thumbnail_description: { type: Type.STRING },
                    audio_reasoning: { type: Type.STRING },
                    audio_intensity: { type: Type.NUMBER },
                  },
                  required: [
                    "start_time",
                    "end_time",
                    "virality_score",
                    "reason",
                    "title",
                    "thumbnail_description",
                    "audio_reasoning",
                    "audio_intensity",
                  ],
                },
              },
              emotional_arc: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    time_str: { type: Type.STRING },
                    seconds: { type: Type.NUMBER },
                    intensity_score: { type: Type.NUMBER },
                    dominant_emotion: { type: Type.STRING },
                  },
                  required: ["time_str", "seconds", "intensity_score", "dominant_emotion"],
                },
              },
              creator_dna: {
                type: Type.OBJECT,
                properties: {
                  archetype: { type: Type.STRING },
                  audience_prediction: { type: Type.STRING },
                  winning_formula: { type: Type.STRING },
                },
                required: ["archetype", "audience_prediction", "winning_formula"],
              },
            },
            required: ["viral_clips", "emotional_arc", "creator_dna"],
          },
        },
      })
    );

    const parsed = extractJsonPayload(response.text);
    return validateAndNormalizeAnalysisResult(parsed);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Analysis failed: ${message}`);
  }
};

export const generateThumbnail = async (
  prompt: string,
  stylePrefs: string = "",
  aspectRatio: AspectRatio = "16:9"
): Promise<string> => {
  if (!prompt || !prompt.trim()) {
    throw new Error('Thumbnail prompt cannot be empty');
  }

  const ai = getAI();
  try {
    const enhancedPrompt = `High-impact YouTube thumbnail: ${prompt.trim()}. Style: ${
      stylePrefs.trim() || "Cinematic, bold colors, high contrast, professional, eye-catching"
    }. Make it visually striking with bold text overlay, dramatic lighting, and attention-grabbing composition.`;

    const response = await withRetry(() =>
      ai.models.generateImages({
        model: 'imagen-3.0-generate-001',
        prompt: enhancedPrompt,
        config: {
          numberOfImages: 1,
          aspectRatio,
          safetyFilterLevel: SafetyFilterLevel.BLOCK_MEDIUM_AND_ABOVE,
          personGeneration: PersonGeneration.ALLOW_ADULT,
        },
      })
    );

    if (response.generatedImages && response.generatedImages.length > 0) {
      const generatedImage = response.generatedImages[0];

      if (generatedImage.image?.imageBytes) {
        return `data:image/png;base64,${generatedImage.image.imageBytes}`;
      }

      if (generatedImage.image?.gcsUri) {
        return generatedImage.image.gcsUri;
      }
    }

    throw new Error('No image data returned from Imagen');
  } catch (error: unknown) {
    console.error('Thumbnail generation error:', error);
    const message = error instanceof Error ? error.message : JSON.stringify(error);
    throw new Error(`Imagen generation error: ${message}`);
  }
};

export const runThumbnailBattle = async (
  segment: ViralSegment,
  stylePrefs: string,
  aspectRatio: AspectRatio
): Promise<BattleResult> => {
  const ai = getAI();

  try {
    if (!segment || !segment.title) {
      throw new Error('Invalid segment data provided');
    }

    const conceptResponse = await withRetry(() =>
      ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          {
            text: `Act as a viral designer. For this viral clip: "${segment.title}", create 3 distinct thumbnail prompts: A (High Emotion), B (Curiosity Hook/Text), C (Action/Context). Return JSON with string keys A, B, C.`,
          },
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              A: { type: Type.STRING },
              B: { type: Type.STRING },
              C: { type: Type.STRING },
            },
            required: ["A", "B", "C"],
          },
        },
      })
    );

    const concepts = extractJsonPayload(conceptResponse.text) as Record<string, unknown>;
    if (
      typeof concepts.A !== 'string' ||
      typeof concepts.B !== 'string' ||
      typeof concepts.C !== 'string' ||
      !concepts.A.trim() ||
      !concepts.B.trim() ||
      !concepts.C.trim()
    ) {
      throw new Error('Invalid concept response structure');
    }

    const variations: ThumbnailVariation[] = [
      { id: 'A', label: 'High Emotion', concept: concepts.A.trim() },
      { id: 'B', label: 'Curiosity Hook', concept: concepts.B.trim() },
      { id: 'C', label: 'Action/Context', concept: concepts.C.trim() },
    ];

    const variationWithImages: ThumbnailVariation[] = [];
    let generatedCount = 0;

    for (let i = 0; i < variations.length; i++) {
      const v = variations[i];
      try {
        const imageData = await generateThumbnail(v.concept, stylePrefs, aspectRatio);
        variationWithImages.push({ ...v, imageData });
        generatedCount += 1;
      } catch (thumbError: unknown) {
        const message = thumbError instanceof Error ? thumbError.message : 'Thumbnail generation failed';
        console.error(`Failed to generate thumbnail for ${v.id}:`, thumbError);
        variationWithImages.push({ ...v, error: message });
      }

      if (i < variations.length - 1) {
        await delay(API_DELAY_MS);
      }
    }

    if (generatedCount === 0) {
      throw new Error('All thumbnail variations failed to generate');
    }

    const predictionResponse = await withRetry(() =>
      ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          {
            text: `Act as a YouTube algorithm expert. Analyze these 3 thumbnail concepts and predict which will get the highest CTR:

A (High Emotion): ${concepts.A}
B (Curiosity Hook): ${concepts.B}
C (Action/Context): ${concepts.C}

Consider: emotional appeal, curiosity gap, clarity, text readability, color psychology, and pattern interruption.
Return JSON with 'winner' (A, B, or C) and 'analysis' (detailed explanation).`,
          },
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              winner: { type: Type.STRING, enum: ['A', 'B', 'C'] },
              analysis: { type: Type.STRING },
            },
            required: ["winner", "analysis"],
          },
        },
      })
    );

    const prediction = extractJsonPayload(predictionResponse.text) as Record<string, unknown>;
    const winner = prediction.winner;
    const analysis = prediction.analysis;

    if (
      (winner !== 'A' && winner !== 'B' && winner !== 'C') ||
      typeof analysis !== 'string' ||
      !analysis.trim()
    ) {
      throw new Error('Invalid prediction response structure');
    }

    return { winner, analysis: analysis.trim(), variations: variationWithImages };
  } catch (error: unknown) {
    console.error('Thumbnail battle error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Thumbnail battle failed: ${message}`);
  }
};

export const fetchShowcaseData = async (): Promise<ShowcaseData> => {
  const ai = getAI();

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [
        {
          parts: [
            {
              text: `You are a viral content analytics system. Generate realistic showcase data for a "Vibe DNA" page that demonstrates the AI's viral detection capabilities.

Create:
1. globalStats:
   - totalVideosAnalyzed (realistic number 50000-100000)
   - totalViralMomentsFound (20000-40000)
   - averageViralScore (7.5-8.5)
   - topPerformingCategory (e.g., "Tech Reviews", "Comedy Sketches", "Educational")
   - totalPlatformsOptimized (always 3)

2. viralHits: Array of 6 diverse viral video examples with:
   - title: catchy video title
   - creator: creator name
   - viralScore: 7.5-9.8
   - views: "1.2M", "850K", "3.4M" format
   - engagementRate: "12.5%", "18.3%" format
   - platform: "TikTok" or "YouTube" or "Instagram"
   - peakMoment: timestamp like "0:23-0:31"
   - insight: one-sentence viral insight
   - category: "Entertainment", "Education", "Lifestyle", "Tech", "Business", "Gaming"

Return valid JSON matching this structure.`,
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            globalStats: {
              type: Type.OBJECT,
              properties: {
                totalVideosAnalyzed: { type: Type.NUMBER },
                totalViralMomentsFound: { type: Type.NUMBER },
                averageViralScore: { type: Type.NUMBER },
                topPerformingCategory: { type: Type.STRING },
                totalPlatformsOptimized: { type: Type.NUMBER },
              },
              required: [
                "totalVideosAnalyzed",
                "totalViralMomentsFound",
                "averageViralScore",
                "topPerformingCategory",
                "totalPlatformsOptimized",
              ],
            },
            viralHits: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  creator: { type: Type.STRING },
                  viralScore: { type: Type.NUMBER },
                  views: { type: Type.STRING },
                  engagementRate: { type: Type.STRING },
                  platform: { type: Type.STRING },
                  peakMoment: { type: Type.STRING },
                  insight: { type: Type.STRING },
                  category: { type: Type.STRING },
                },
                required: [
                  "title",
                  "creator",
                  "viralScore",
                  "views",
                  "engagementRate",
                  "platform",
                  "peakMoment",
                  "insight",
                  "category",
                ],
              },
            },
          },
          required: ["globalStats", "viralHits"],
        },
      },
    })
  );

  const parsed = extractJsonPayload(response.text);
  return validateShowcaseData(parsed);
};
