import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

let ffmpegInstance: FFmpeg | null = null;
let ffmpegLoadPromise: Promise<FFmpeg> | null = null;
let trimJobCounter = 0;

const loadFFmpeg = async (): Promise<FFmpeg> => {
  if (ffmpegInstance) return ffmpegInstance;
  if (ffmpegLoadPromise) return ffmpegLoadPromise;

  ffmpegLoadPromise = (async () => {
    const instance = new FFmpeg();
    const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';
    await instance.load({
      coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
      wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
    });
    ffmpegInstance = instance;
    return instance;
  })();

  try {
    return await ffmpegLoadPromise;
  } catch (error) {
    ffmpegLoadPromise = null;
    throw error;
  }
};

/**
 * Parses a timestamp string (SS, M:SS, MM:SS, or H:MM:SS, with optional fractional seconds)
 * into total seconds. Throws an Error for malformed or negative timestamps.
 */
export const parseTimestamp = (timeStr: string): number => {
  if (typeof timeStr !== 'string') {
    throw new Error('Timestamp must be a string');
  }

  const trimmed = timeStr.trim();
  if (!trimmed) {
    throw new Error('Timestamp cannot be empty');
  }

  const rawParts = trimmed.split(':');
  if (rawParts.length < 1 || rawParts.length > 3) {
    throw new Error(`Invalid timestamp format: "${timeStr}"`);
  }

  const numericPattern = /^\d+(\.\d+)?$/;
  if (rawParts.some((part) => !numericPattern.test(part.trim()))) {
    throw new Error(`Invalid timestamp format: "${timeStr}"`);
  }

  const parts = rawParts.map((part) => Number(part.trim()));

  if (parts.length === 1) {
    return parts[0];
  }

  if (parts.length === 2) {
    const [minutes, seconds] = parts;
    if (!Number.isInteger(minutes) || seconds >= 60) {
      throw new Error(`Invalid timestamp range: "${timeStr}"`);
    }
    return minutes * 60 + seconds;
  }

  const [hours, minutes, seconds] = parts;
  if (!Number.isInteger(hours) || !Number.isInteger(minutes) || minutes >= 60 || seconds >= 60) {
    throw new Error(`Invalid timestamp range: "${timeStr}"`);
  }
  return hours * 3600 + minutes * 60 + seconds;
};

/**
 * Computes positive clip duration in seconds from start and end timestamps.
 */
export const computeClipDuration = (startTime: string, endTime: string): number => {
  const startSec = parseTimestamp(startTime);
  const endSec = parseTimestamp(endTime);
  const duration = endSec - startSec;

  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error(`Invalid clip range: end time (${endTime}) must be after start time (${startTime})`);
  }

  return Number(duration.toFixed(3));
};

const getSafeInputExtension = (fileName: string): string => {
  const lower = (fileName || '').toLowerCase();
  if (lower.endsWith('.mov')) return '.mov';
  return '.mp4';
};

/**
 * Trims a video file between start and end times using FFmpeg.wasm.
 * Cleans up virtual FS artifacts and progress listeners in all outcomes.
 */
export const trimVideo = async (
  videoFile: File,
  startTime: string,
  endTime: string,
  onProgress?: (progress: number) => void
): Promise<Blob> => {
  const startSec = parseTimestamp(startTime);
  const duration = computeClipDuration(startTime, endTime);

  const instance = await loadFFmpeg();

  const jobId = ++trimJobCounter;
  const inputName = `input_${jobId}${getSafeInputExtension(videoFile.name)}`;
  const outputName = `output_${jobId}.mp4`;

  const progressHandler = ({ progress }: { progress: number }) => {
    if (!onProgress) return;
    const pct = Math.max(0, Math.min(100, Math.round(progress * 100)));
    onProgress(pct);
  };

  if (onProgress) {
    instance.on('progress', progressHandler);
  }

  let wroteInput = false;
  let createdOutput = false;

  try {
    await instance.writeFile(inputName, await fetchFile(videoFile));
    wroteInput = true;

    // Fast seek (-ss before -i) and stream copy for instant trimming without re-encoding
    const exitCode = await instance.exec([
      '-ss', startSec.toString(),
      '-i', inputName,
      '-t', duration.toString(),
      '-c', 'copy',
      outputName,
    ]);

    if (exitCode !== 0) {
      throw new Error(`FFmpeg exited with status code ${exitCode}`);
    }

    const data = await instance.readFile(outputName);
    createdOutput = true;

    const bytes = typeof data === 'string'
      ? new TextEncoder().encode(data)
      : new Uint8Array(data);

    return new Blob([bytes], { type: 'video/mp4' });
  } finally {
    if (onProgress) {
      instance.off('progress', progressHandler);
    }
    if (wroteInput) {
      await instance.deleteFile(inputName).catch(() => {});
    }
    if (createdOutput) {
      await instance.deleteFile(outputName).catch(() => {});
    }
  }
};
