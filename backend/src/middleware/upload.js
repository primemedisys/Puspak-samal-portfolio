import multer from 'multer';
import { ApiError } from '../utils/apiResponse.js';

// Spreadsheet uploads are kept in memory and parsed immediately – nothing is saved on the server.
export const spreadsheetUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter(_req, file, cb) {
    const ok = /\.(csv|xlsx)$/i.test(file.originalname);
    cb(ok ? null : new ApiError(422, 'Upload a .csv or .xlsx file.', { code: 'BAD_FILE' }), ok);
  },
}).single('file');

// Website media (dashboard → Portfolio) – held in memory and streamed straight to Cloudinary.
const MEDIA_TYPES = {
  'image/jpeg': 'image',
  'image/png': 'image',
  'image/webp': 'image',
  'image/gif': 'image',
  'application/pdf': 'pdf',
  'video/mp4': 'video',
  'video/webm': 'video',
  'video/quicktime': 'video',
};
export const MEDIA_LIMITS = { image: 8, pdf: 15, video: 60 }; // MB

export const mediaKind = (mimetype) => MEDIA_TYPES[mimetype];

const mediaMulter = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MEDIA_LIMITS.video * 1024 * 1024, files: 1 },
  fileFilter(_req, file, cb) {
    const ok = Boolean(MEDIA_TYPES[file.mimetype]);
    cb(ok ? null : new ApiError(422, 'Upload a JPG, PNG, WebP or GIF image, a PDF, or an MP4/WebM/MOV video.', { code: 'BAD_FILE' }), ok);
  },
}).single('file');

export function mediaUpload(req, res, next) {
  req.uploadLimitLabel = `${MEDIA_LIMITS.video} MB`;
  mediaMulter(req, res, next);
}
