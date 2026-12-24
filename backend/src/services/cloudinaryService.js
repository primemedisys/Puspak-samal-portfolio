import path from 'node:path';
import crypto from 'node:crypto';
import cloudinary, { isCloudinaryConfigured } from '../config/cloudinary.js';
import { ApiError } from '../utils/apiResponse.js';

export const SITE_FOLDER = 'drpuspak/site';
export const VIDEO_FOLDER = 'drpuspak/testimonials';
export const PORTFOLIO_FOLDER = 'drpuspak/portfolio';

function requireConfigured() {
  if (!isCloudinaryConfigured()) {
    throw new Error('Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in backend/.env.');
  }
}

// Optimised delivery URL (automatic format and quality) for images.
const imageUrl = (publicId, version) => cloudinary.url(publicId, { resource_type: 'image', version, secure: true, fetch_format: 'auto', quality: 'auto' });

/**
 * Uploads a local file (from disk – used by the one-time media script, never for patient files).
 * Returns { publicId, version, url } where url is an optimised delivery URL (automatic format and quality).
 */
export async function uploadFile(filePath, { folder = SITE_FOLDER, resourceType = 'image' } = {}) {
  requireConfigured();
  const publicId = path.parse(filePath).name;
  const result = await cloudinary.uploader.upload(filePath, {
    folder,
    public_id: publicId,
    overwrite: true,
    resource_type: resourceType,
  });
  const url =
    resourceType === 'image'
      ? imageUrl(result.public_id, result.version)
      : cloudinary.url(result.public_id, { resource_type: resourceType, version: result.version, secure: true, quality: 'auto' });
  return { publicId: result.public_id, version: result.version, url };
}

/**
 * Uploads a file received by the dashboard (kept in memory) to Cloudinary.
 * kind: image | video | pdf. PDFs are stored as "raw" files so they download as-is.
 * Returns { url, publicId, kind, poster? } – poster is a frame of an uploaded video.
 */
export async function uploadBuffer(buffer, { kind, originalName, folder = PORTFOLIO_FOLDER }) {
  if (!isCloudinaryConfigured()) {
    throw new ApiError(503, 'Uploads are not available yet: Cloudinary is not configured on the server. Paste a link instead, or add the Cloudinary keys to backend/.env.', {
      code: 'MEDIA_NOT_CONFIGURED',
    });
  }
  const base = path
    .parse(originalName || 'file')
    .name.toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || 'file';
  const suffix = crypto.randomBytes(3).toString('hex');
  const resourceType = kind === 'pdf' ? 'raw' : kind;
  const options = {
    folder: `${folder}/${kind}s`,
    public_id: kind === 'pdf' ? `${base}-${suffix}.pdf` : `${base}-${suffix}`,
    resource_type: resourceType,
    overwrite: false,
  };

  let result;
  try {
    result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(options, (err, res) => (err ? reject(err) : resolve(res)));
      stream.end(buffer);
    });
  } catch (err) {
    throw new ApiError(502, `Cloudinary rejected the upload${err?.message ? `: ${err.message}` : '.'}`, { code: 'MEDIA_UPLOAD_FAILED' });
  }

  if (kind === 'image') return { kind, publicId: result.public_id, url: imageUrl(result.public_id, result.version) };
  if (kind === 'video') {
    const poster = cloudinary.url(result.public_id, { resource_type: 'video', version: result.version, secure: true, format: 'jpg', start_offset: '1', quality: 'auto' });
    return { kind, publicId: result.public_id, url: result.secure_url, poster };
  }
  return { kind, publicId: result.public_id, url: result.secure_url };
}
