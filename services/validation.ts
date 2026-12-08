export const MAX_VIDEO_FILE_SIZE = 100 * 1024 * 1024; // 100MB
export const MAX_VIDEO_DURATION_SECONDS = 300; // 5 minutes
export const ALLOWED_VIDEO_MIME_TYPES = ['video/mp4', 'video/quicktime'] as const;
export const ALLOWED_VIDEO_EXTENSIONS = ['.mp4', '.mov'] as const;

export interface VideoFileLike {
  name: string;
  type: string;
  size: number;
}

/**
 * Validates file type (with extension fallback for browsers reporting empty MIME)
 * and file size before reading the video into memory.
 */
export const validateVideoFile = (file: VideoFileLike): string | null => {
  const lowerName = (file.name || '').toLowerCase().trim();
  const hasAllowedMime = (ALLOWED_VIDEO_MIME_TYPES as readonly string[]).includes(file.type);
  const hasAllowedExt = ALLOWED_VIDEO_EXTENSIONS.some((ext) => lowerName.endsWith(ext));

  if (!hasAllowedMime && !(file.type === '' && hasAllowedExt)) {
    return 'Please upload MP4 or MOV video files only';
  }

  if (file.size <= 0) {
    return 'Selected video file is empty';
  }

  if (file.size > MAX_VIDEO_FILE_SIZE) {
    return `File size exceeds 100MB limit (${Math.round(file.size / 1024 / 1024)}MB)`;
  }

  return null;
};

/**
 * Validates loaded video duration in seconds.
 */
export const validateVideoDuration = (duration: number): string | null => {
  if (!Number.isFinite(duration) || duration <= 0) {
    return 'Unable to determine video duration. File may be corrupted or invalid.';
  }

  if (duration > MAX_VIDEO_DURATION_SECONDS) {
    return `Video exceeds ${MAX_VIDEO_DURATION_SECONDS / 60} minute limit (${Math.round(duration / 60)} minutes)`;
  }

  return null;
};

/**
 * Computes an SVG X coordinate without dividing by zero when a chart has 1 point.
 */
export const computeNormalizedX = (
  index: number,
  totalPoints: number,
  paddingX: number,
  width: number
): number => {
  const xMax = Math.max(0, width - paddingX * 2);
  if (totalPoints <= 1) {
    return paddingX + xMax / 2;
  }
  const clampedIndex = Math.max(0, Math.min(index, totalPoints - 1));
  return paddingX + (clampedIndex / (totalPoints - 1)) * xMax;
};

/**
 * Clamps a numeric value to [min, max], returning min if non-finite.
 */
export const clampNumber = (value: number, min: number, max: number): number => {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
};
