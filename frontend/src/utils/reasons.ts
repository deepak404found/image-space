interface ReasonCopy {
  label: string;
  detail: string;
}

export const REASONS: Record<string, ReasonCopy> = {
  UNSUPPORTED_FORMAT: { label: 'Unsupported format', detail: 'Only JPG, PNG and HEIC photos are supported.' },
  INVALID_FORMAT: { label: 'Unsupported format', detail: "This file isn't a valid JPG, PNG or HEIC image." },
  FILE_TOO_LARGE: { label: 'File too large', detail: 'Photos must be 120MB or smaller.' },
  EMPTY_FILE: { label: 'Empty file', detail: 'This file has no content.' },
  TOO_SMALL: { label: 'Image too small', detail: 'Use a higher-resolution photo (at least 512px on the shortest side).' },
  TOO_SIMILAR: {
    label: 'Too similar to another upload',
    detail: "You've already uploaded a photo similar to this one. Try different backgrounds, lighting and clothing.",
  },
  BLURRY: { label: 'Blurry face detected', detail: 'Your face looks out of focus. Use a sharper, well-lit photo.' },
  NO_FACE: { label: 'No face detected', detail: "We couldn't find a face. Make sure your face is clearly visible." },
  FACE_TOO_SMALL: { label: 'Face is too far away', detail: 'Move closer or crop the photo so your face fills more of the frame.' },
  MULTIPLE_FACES: { label: 'Multiple faces detected', detail: 'Only you should be in the photo. Crop out other people.' },
  PROCESSING_FAILED: { label: "Couldn't process image", detail: 'The file may be corrupted. Try exporting it again.' },
  UPLOAD_FAILED: { label: 'Upload failed', detail: 'Check your connection and try again.' },
};

export const reasonCopy = (code: string): ReasonCopy =>
  REASONS[code] ?? { label: 'Rejected', detail: 'This photo did not meet our guidelines.' };
