export interface SizeRules {
  minBytes: number;
  minDimension: number;
}

/** Reject files that are too small in byte size or too low-resolution (shortest side). */
export function isTooSmall(
  sizeBytes: number,
  width: number,
  height: number,
  rules: SizeRules,
): boolean {
  return sizeBytes < rules.minBytes || Math.min(width, height) < rules.minDimension;
}
