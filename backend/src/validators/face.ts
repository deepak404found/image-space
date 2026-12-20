import { createRequire } from 'node:module';
import path from 'node:path';
import type * as FaceApi from '@vladmandic/face-api';
import type { Region } from './blur.js';

const require = createRequire(import.meta.url);

type FaceApiModule = typeof FaceApi & {
  tf: { node: { decodeImage(buf: Buffer, channels: number): FaceApi.tf.Tensor3D } };
};

let faceapi: FaceApiModule | null = null;
let loading: Promise<FaceApiModule> | null = null;

/** Lazily load tfjs-node + SSD MobileNet weights once per process. */
async function load(): Promise<FaceApiModule> {
  if (faceapi) return faceapi;
  loading ??= (async () => {
    const api = require('@vladmandic/face-api/dist/face-api.node.js') as FaceApiModule;
    const modelDir = path.join(path.dirname(require.resolve('@vladmandic/face-api/package.json')), 'model');
    await api.nets.ssdMobilenetv1.loadFromDisk(modelDir);
    faceapi = api;
    return api;
  })();
  return loading;
}

export interface FaceResult {
  count: number;
  /** Largest face box area divided by image area (0 when no face). */
  largestRatio: number;
  /** Bounding box of the largest face, in image pixels. */
  largestBox?: Region;
}

export async function detectFaces(jpeg: Buffer, minConfidence: number): Promise<FaceResult> {
  const api = await load();
  const tensor = api.tf.node.decodeImage(jpeg, 3);
  try {
    const [h, w] = tensor.shape;
    const detections = await api.detectAllFaces(
      tensor as unknown as FaceApi.TNetInput,
      new api.SsdMobilenetv1Options({ minConfidence }),
    );
    if (detections.length === 0) return { count: 0, largestRatio: 0 };

    const largest = detections.reduce((a, b) => (b.box.area > a.box.area ? b : a));
    const box = largest.box;
    const left = Math.max(0, Math.floor(box.x));
    const top = Math.max(0, Math.floor(box.y));
    return {
      count: detections.length,
      largestRatio: box.area / (w * h),
      largestBox: {
        left,
        top,
        width: Math.max(1, Math.min(w - left, Math.floor(box.width))),
        height: Math.max(1, Math.min(h - top, Math.floor(box.height))),
      },
    };
  } finally {
    tensor.dispose();
  }
}

/** Warm the model at boot so the first upload isn't slow. */
export const warmupFaceModel = () => load().then(() => undefined);
