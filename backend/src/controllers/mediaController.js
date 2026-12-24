import { isCloudinaryConfigured } from '../config/cloudinary.js';
import { MEDIA_LIMITS, mediaKind } from '../middleware/upload.js';
import { uploadBuffer } from '../services/cloudinaryService.js';
import { ApiError, sendSuccess } from '../utils/apiResponse.js';

// GET /api/v1/media/status – lets the dashboard show "upload" or "paste a link".
export function mediaStatus(_req, res) {
  sendSuccess(res, { data: { uploads: isCloudinaryConfigured(), limitsMb: MEDIA_LIMITS } });
}

// POST /api/v1/media   multipart: file (+ optional expect=image|video|pdf) – admin only.
export async function uploadMedia(req, res) {
  if (!req.file) throw new ApiError(422, 'Choose a file to upload.', { code: 'BAD_FILE' });
  const kind = mediaKind(req.file.mimetype);
  if (req.body.expect && req.body.expect !== kind) {
    throw new ApiError(422, `This field needs ${req.body.expect === 'image' ? 'an image' : `a ${req.body.expect}`} file.`, { code: 'BAD_FILE' });
  }
  if (req.file.size > MEDIA_LIMITS[kind] * 1024 * 1024) {
    throw new ApiError(413, `The ${kind} is too large (maximum ${MEDIA_LIMITS[kind]} MB).`, { code: 'BAD_FILE' });
  }
  const media = await uploadBuffer(req.file.buffer, { kind, originalName: req.file.originalname });
  sendSuccess(res, { status: 201, message: 'File uploaded.', data: { media } });
}
