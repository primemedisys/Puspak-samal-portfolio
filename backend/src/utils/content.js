// Helpers for portfolio content: slugs and the URL/media rules shared by validators.
import { slugify } from '../models/Category.js';

export { slugify };

// "site:<file>" = image bundled with the website (src/assets/images); otherwise a Cloudinary URL.
const SITE_REF = /^site:[a-z0-9._-]+\.(png|jpe?g|webp|gif|svg)$/i;
const CLOUDINARY = /^https:\/\/res\.cloudinary\.com\/[^\s"'<>\\]+$/i;
const HTTPS = /^https:\/\/[^\s"'<>\\]+$/i;
const YOUTUBE = /^https:\/\/(www\.)?(youtube\.com\/(watch\?v=|shorts\/|embed\/)|youtu\.be\/)[\w-]{11}/i;
const VIDEO_FILE = /^https:\/\/[^\s"'<>\\]+\.(mp4|webm|mov)(\?[^\s"'<>\\]*)?$/i;
const LOCAL_VIDEO = /^\/videos\/[a-z0-9._-]+\.(mp4|webm)$/i;
const INTERNAL_PATH = /^\/[a-z0-9/_#?=&.-]*$/i;

const blank = (v) => v === undefined || v === null || v === '';

/** Images: bundled site image or a Cloudinary URL (the website's CSP only allows these hosts). */
export const isImageRef = (v) => blank(v) || (typeof v === 'string' && (SITE_REF.test(v) || CLOUDINARY.test(v)));

/** Videos: file in public/videos, a Cloudinary video, any https .mp4/.webm file, or a YouTube link. */
export const isVideoRef = (v) =>
  blank(v) || (typeof v === 'string' && (LOCAL_VIDEO.test(v) || CLOUDINARY.test(v) || VIDEO_FILE.test(v) || YOUTUBE.test(v)));

/** External links (PDFs, social profiles, maps): https only. */
export const isHttpsUrl = (v) => blank(v) || (typeof v === 'string' && HTTPS.test(v));

/** Links that may point inside the website ("/services/pain-clinic") or to an https page. */
export const isSiteLink = (v) => blank(v) || (typeof v === 'string' && (INTERNAL_PATH.test(v) || HTTPS.test(v)));

/** Google Maps embed URLs only (rendered in an iframe). */
export const isMapEmbed = (v) => blank(v) || (typeof v === 'string' && /^https:\/\/www\.google\.com\/maps\/embed\?[^\s"'<>\\]+$/i.test(v));

export const youtubeId = (url) => {
  const m = String(url || '').match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
  return m ? m[1] : null;
};

/** Returns a slug that no other document of `Model` uses (appends -2, -3, ...). */
export async function uniqueSlug(Model, base, excludeId) {
  const root = slugify(base).slice(0, 120) || 'item';
  let candidate = root;
  for (let n = 2; n < 500; n += 1) {
    const clash = await Model.exists({ slug: candidate, ...(excludeId && { _id: { $ne: excludeId } }) });
    if (!clash) return candidate;
    candidate = `${root}-${n}`;
  }
  return `${root}-${Date.now()}`;
}
