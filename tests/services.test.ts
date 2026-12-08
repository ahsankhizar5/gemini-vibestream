import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  resolveGeminiApiKey,
  isRetryableGeminiError,
  extractRetryAfterMs,
  withRetry,
  extractJsonPayload,
  validateAndNormalizeAnalysisResult,
  validateShowcaseData,
  classifyGeminiError,
} from '../services/geminiService.ts';
import { parseTimestamp, computeClipDuration } from '../services/videoService.ts';
import {
  validateVideoFile,
  validateVideoDuration,
  computeNormalizedX,
  clampNumber,
  MAX_VIDEO_FILE_SIZE,
} from '../services/validation.ts';

describe('Gemini API key resolution', () => {
  it('prefers VITE_GEMINI_API_KEY and falls back to GEMINI_API_KEY / API_KEY', () => {
    assert.equal(
      resolveGeminiApiKey({ viteKey: '  vite-key-123  ', envKey: 'env-key', fallbackKey: 'fallback' }),
      'vite-key-123'
    );
    assert.equal(
      resolveGeminiApiKey({ viteKey: '', envKey: 'env-key-456', fallbackKey: 'fallback' }),
      'env-key-456'
    );
    assert.equal(
      resolveGeminiApiKey({ viteKey: undefined, envKey: undefined, fallbackKey: 'fallback-789' }),
      'fallback-789'
    );
  });

  it('rejects empty and template placeholder keys including .env.example default', () => {
    assert.equal(resolveGeminiApiKey({ viteKey: '', envKey: 'your_gemini_api_key_here', fallbackKey: '' }), null);
    assert.equal(resolveGeminiApiKey({ viteKey: 'PLACEHOLDER_API_KEY', envKey: 'your_api_key_here', fallbackKey: '   ' }), null);
  });
});

describe('Gemini retry and error classification', () => {
  it('identifies transient vs non-retryable errors accurately', () => {
    assert.equal(isRetryableGeminiError({ status: 429, message: 'Too Many Requests' }), true);
    assert.equal(isRetryableGeminiError({ status: 503, message: 'Service Unavailable' }), true);
    assert.equal(isRetryableGeminiError(new Error('RESOURCE_EXHAUSTED: rate limit exceeded')), true);
    assert.equal(isRetryableGeminiError(new Error('fetch failed: ECONNRESET')), true);

    assert.equal(isRetryableGeminiError({ status: 401, message: 'Unauthorized' }), false);
    assert.equal(isRetryableGeminiError({ status: 400, message: 'INVALID_ARGUMENT' }), false);
    assert.equal(isRetryableGeminiError(new Error('Invalid API key configured')), false);
    assert.equal(isRetryableGeminiError(new Error('Content blocked by safety filters')), false);
  });

  it('extracts Retry-After durations from headers and error messages', () => {
    assert.equal(extractRetryAfterMs({ headers: { 'Retry-After': '2.5' } }), 2500);
    assert.equal(extractRetryAfterMs(new Error('Quota exceeded, retry in 4s')), 4000);
    assert.equal(extractRetryAfterMs({ headers: { 'retry-after': '120' } }), 30000);
    assert.equal(extractRetryAfterMs(new Error('Unknown error')), null);
  });

  it('retries transient failures with backoff and succeeds on recovery', async () => {
    let attempts = 0;
    const delays: number[] = [];

    const result = await withRetry(
      async () => {
        attempts += 1;
        if (attempts < 3) {
          throw Object.assign(new Error('503 Service Unavailable'), { status: 503 });
        }
        return 'ok';
      },
      {
        maxAttempts: 3,
        baseDelayMs: 100,
        sleep: async (ms) => {
          delays.push(ms);
        },
      }
    );

    assert.equal(result, 'ok');
    assert.equal(attempts, 3);
    assert.deepEqual(delays, [100, 200]);
  });

  it('fails immediately without retrying non-retryable errors', async () => {
    let attempts = 0;

    await assert.rejects(
      () =>
        withRetry(
          async () => {
            attempts += 1;
            throw Object.assign(new Error('Invalid API key'), { status: 401 });
          },
          {
            maxAttempts: 3,
            sleep: async () => {},
          }
        ),
      /Invalid API key/
    );

    assert.equal(attempts, 1);
  });

  it('formats actionable user error messages via classifyGeminiError', () => {
    assert.match(classifyGeminiError(new Error('GEMINI_API_KEY missing')), /API Key Issue/i);
    assert.match(classifyGeminiError(new Error('429 RESOURCE_EXHAUSTED')), /Quota or Rate Limit/i);
    assert.match(classifyGeminiError(new Error('network fetch failed')), /Network Error/i);
    assert.match(classifyGeminiError(new Error('Invalid JSON response')), /Invalid AI Response/i);
  });
});

describe('Gemini JSON extraction and payload validation', () => {
  it('parses raw JSON and strips markdown code fences', () => {
    assert.deepEqual(extractJsonPayload('{"a": 1}'), { a: 1 });
    assert.deepEqual(extractJsonPayload('```json\n{"a": 2}\n```'), { a: 2 });
    assert.throws(() => extractJsonPayload(''), /Empty response/);
    assert.throws(() => extractJsonPayload('{not-json'), /Invalid JSON/);
  });

  it('clamps out-of-range scores and fills missing optional strings', () => {
    const normalized = validateAndNormalizeAnalysisResult({
      viral_clips: [
        {
          start_time: '0:50',
          end_time: '1:10',
          virality_score: 14.5,
          reason: 'Huge payoff moment',
          title: 'The Twist',
          thumbnail_description: '',
          audio_reasoning: 'Sudden cheer',
          audio_intensity: 140,
        },
      ],
      emotional_arc: [
        {
          time_str: '0:00',
          seconds: -5,
          intensity_score: 12,
          dominant_emotion: 'Joy',
        },
      ],
      creator_dna: {
        archetype: 'The Storyteller',
      },
    });

    assert.equal(normalized.viral_clips[0].virality_score, 10);
    assert.equal(normalized.viral_clips[0].audio_intensity, 100);
    assert.ok(normalized.viral_clips[0].thumbnail_description.length > 0);
    assert.equal(normalized.emotional_arc[0].seconds, 0);
    assert.equal(normalized.emotional_arc[0].intensity_score, 10);
    assert.equal(normalized.creator_dna.archetype, 'The Storyteller');
    assert.ok(normalized.creator_dna.winning_formula.length > 0);
  });

  it('rejects empty viral_clips and malformed showcase responses', () => {
    assert.throws(() => validateAndNormalizeAnalysisResult({ viral_clips: [] }), /did not return any viral clips/);
    assert.throws(() => validateShowcaseData({ globalStats: {}, viralHits: [] }), /Invalid response structure/);
  });
});

describe('Timestamp parsing and clip duration math', () => {
  it('parses SS, M:SS, MM:SS, H:MM:SS, and fractional seconds', () => {
    assert.equal(parseTimestamp('45'), 45);
    assert.equal(parseTimestamp('1:05'), 65);
    assert.equal(parseTimestamp('01:30.5'), 90.5);
    assert.equal(parseTimestamp('1:02:03'), 3723);
  });

  it('computes accurate clip duration across minute boundaries', () => {
    assert.equal(computeClipDuration('0:50', '1:10'), 20);
    assert.equal(computeClipDuration('01:55', '02:15.5'), 20.5);
  });

  it('rejects malformed, out-of-range, and inverted timestamps', () => {
    assert.throws(() => parseTimestamp(''), /cannot be empty/);
    assert.throws(() => parseTimestamp('abc'), /Invalid timestamp format/);
    assert.throws(() => parseTimestamp('1:75'), /Invalid timestamp range/);
    assert.throws(() => computeClipDuration('1:20', '1:10'), /must be after start time/);
    assert.throws(() => computeClipDuration('0:30', '0:30'), /must be after start time/);
  });
});

describe('Video upload validation and SVG chart coordinate safety', () => {
  it('validates MIME types with extension fallback and enforces size/duration limits', () => {
    assert.equal(validateVideoFile({ name: 'clip.mp4', type: 'video/mp4', size: 1024 }), null);
    assert.equal(validateVideoFile({ name: 'clip.MOV', type: '', size: 1024 }), null);
    assert.match(validateVideoFile({ name: 'notes.txt', type: 'text/plain', size: 100 }) ?? '', /MP4 or MOV/);
    assert.match(
      validateVideoFile({ name: 'huge.mp4', type: 'video/mp4', size: MAX_VIDEO_FILE_SIZE + 1 }) ?? '',
      /100MB/
    );
    assert.equal(validateVideoDuration(120), null);
    assert.match(validateVideoDuration(301) ?? '', /5 minute limit/);
    assert.match(validateVideoDuration(Number.NaN) ?? '', /corrupted or invalid/);
  });

  it('avoids NaN division-by-zero when plotting a single data point', () => {
    const singleX = computeNormalizedX(0, 1, 60, 1000);
    assert.equal(Number.isFinite(singleX), true);
    assert.equal(singleX, 500);

    assert.equal(computeNormalizedX(0, 3, 60, 1000), 60);
    assert.equal(computeNormalizedX(2, 3, 60, 1000), 940);
    assert.equal(clampNumber(Number.NaN, 0, 10), 0);
    assert.equal(clampNumber(15, 0, 10), 10);
  });
});
