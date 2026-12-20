export const RejectionReason = {
  INVALID_FORMAT: 'INVALID_FORMAT',
  TOO_SMALL: 'TOO_SMALL',
  TOO_SIMILAR: 'TOO_SIMILAR',
  BLURRY: 'BLURRY',
  NO_FACE: 'NO_FACE',
  FACE_TOO_SMALL: 'FACE_TOO_SMALL',
  MULTIPLE_FACES: 'MULTIPLE_FACES',
  PROCESSING_FAILED: 'PROCESSING_FAILED',
} as const;

export type RejectionReason = (typeof RejectionReason)[keyof typeof RejectionReason];
