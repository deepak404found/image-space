import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import * as ctrl from '../controllers/images.controller.js';
import { requireSession } from '../middleware/session.js';
import { uploadImages } from '../middleware/upload.js';

const uploadLimiter = rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false });

// Express 5 forwards rejected async handlers to the error middleware.
export const imagesRouter = Router();

imagesRouter.get('/:id/file', ctrl.file);
imagesRouter.use(requireSession);
imagesRouter.post('/', uploadLimiter, uploadImages, ctrl.upload);
imagesRouter.get('/', ctrl.list);
imagesRouter.get('/:id', ctrl.getOne);
imagesRouter.delete('/:id', ctrl.remove);
