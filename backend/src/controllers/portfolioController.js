import PortfolioSettings, { SETTINGS_SECTIONS } from '../models/PortfolioSettings.js';
import Blog from '../models/Blog.js';
import EducationCategory from '../models/EducationCategory.js';
import EducationArticle from '../models/EducationArticle.js';
import Testimonial from '../models/Testimonial.js';
import TestimonialVideo from '../models/TestimonialVideo.js';
import Award from '../models/Award.js';
import Publication from '../models/Publication.js';
import ClinicalService from '../models/ClinicalService.js';
import Clinic from '../models/Clinic.js';
import Enquiry from '../models/Enquiry.js';
import { ApiError, sendSuccess } from '../utils/apiResponse.js';
import { isHttpsUrl, isImageRef, isSiteLink, isVideoRef } from '../utils/content.js';

const published = { status: 'published' };
const order = { displayOrder: 1, createdAt: -1 };

export const getSettingsDoc = async () => (await PortfolioSettings.findOne({ key: 'main' })) || new PortfolioSettings({ key: 'main' });

// GET /api/v1/portfolio – everything the public homepage needs, in one request.
export async function getPortfolio(_req, res) {
  const [settings, clinics, services, testimonials, videos, awards, publications, blogs, education] = await Promise.all([
    getSettingsDoc(),
    Clinic.find(published).sort(order),
    ClinicalService.find(published).sort(order).select('title slug group icon summary image featured'),
    Testimonial.find(published).sort({ featured: -1, ...order }).select('-consent'),
    TestimonialVideo.find(published).sort(order).select('-consent'),
    Award.find(published).sort(order),
    Publication.find(published).sort({ displayOrder: 1, year: -1 }),
    Blog.find(published).sort({ featured: -1, publishedAt: -1 }).limit(10).select('-content').populate('category', 'name slug'),
    EducationCategory.find(published).sort(order).select('name slug icon summary image'),
  ]);
  res.set('Cache-Control', 'public, max-age=30');
  sendSuccess(res, { data: { settings, clinics, services, testimonials, videos, awards, publications, blogs, education } });
}

// GET /api/v1/portfolio/settings
export async function getSettings(_req, res) {
  res.set('Cache-Control', 'public, max-age=30');
  sendSuccess(res, { data: { settings: await getSettingsDoc() } });
}

// GET /api/v1/portfolio/hero – hero slides and playback options.
export async function getHero(_req, res) {
  const settings = await getSettingsDoc();
  res.set('Cache-Control', 'public, max-age=30');
  sendSuccess(res, { data: { hero: settings.hero, profile: settings.profile } });
}

// Checks every link/media field in the submitted sections; returns [{ field, message }].
function checkLinks(body) {
  const errors = [];
  const bad = (field, ok, message) => !ok && errors.push({ field, message });
  const p = body.profile;
  if (p) {
    bad('profile.photo', isImageRef(p.photo), 'Use an uploaded image or a website image.');
    bad('profile.avatar', isImageRef(p.avatar), 'Use an uploaded image or a website image.');
  }
  if (body.social) for (const [k, v] of Object.entries(body.social)) bad(`social.${k}`, isHttpsUrl(v), 'Use a full https:// link.');
  if (body.youtube) {
    bad('youtube.channelUrl', isHttpsUrl(body.youtube.channelUrl), 'Use a full https:// link.');
    (body.youtube.videos || []).forEach((v, i) => bad(`youtube.videos.${i}.videoId`, /^[\w-]{11}$/.test(v?.videoId || ''), 'Enter the 11-character YouTube video id.'));
  }
  if (body.hero) {
    (body.hero.slides || []).forEach((s, i) => {
      bad(`hero.slides.${i}.video`, isVideoRef(s?.video) && !/youtu/i.test(s?.video || ''), 'Background videos must be a video file (/videos/... or an uploaded video).');
      bad(`hero.slides.${i}.poster`, isImageRef(s?.poster), 'Use an uploaded image or a website image.');
      bad(`hero.slides.${i}.linkTo`, isSiteLink(s?.linkTo), 'Use a website path such as /services/pain-clinic or an https:// link.');
    });
  }
  if (body.contact) {
    bad('contact.whatsapp', /^(\d{10,15})?$/.test(body.contact.whatsapp || ''), 'Digits only, with country code (e.g. 917873366631).');
    (body.contact.phones || []).forEach((ph, i) => bad(`contact.phones.${i}.tel`, /^\+?\d{8,15}$/.test(ph?.tel || ''), 'Phone link must be digits, e.g. +917873366631.'));
  }
  return errors;
}

// PUT /api/v1/portfolio/settings   { profile: {...} } – replaces the sections sent (admin).
export async function updateSettings(req, res) {
  const sections = SETTINGS_SECTIONS.filter((s) => req.body[s] !== undefined);
  if (!sections.length) throw new ApiError(422, `Send at least one of: ${SETTINGS_SECTIONS.join(', ')}.`, { code: 'VALIDATION_ERROR' });
  for (const s of sections) {
    const v = req.body[s];
    if (v === null || typeof v !== 'object') throw new ApiError(422, `${s} must be an object or a list.`, { code: 'VALIDATION_ERROR' });
  }
  const errors = checkLinks(req.body);
  if (errors.length) throw new ApiError(422, errors[0].message, { code: 'VALIDATION_ERROR', details: errors });

  const settings = await getSettingsDoc();
  for (const s of sections) settings.set(s, req.body[s]);
  settings.updatedBy = req.user._id;
  await settings.save();
  sendSuccess(res, { message: 'Website settings saved.', data: { settings } });
}

// GET /api/v1/portfolio/summary – counts for the Portfolio overview (admin).
export async function getSummary(_req, res) {
  const models = { blogs: Blog, education: EducationCategory, articles: EducationArticle, testimonials: Testimonial, videos: TestimonialVideo, awards: Award, publications: Publication, services: ClinicalService, clinics: Clinic };
  const entries = await Promise.all(
    Object.entries(models).map(async ([key, Model]) => {
      const [total, live] = await Promise.all([Model.estimatedDocumentCount(), Model.countDocuments(published)]);
      return [key, { total, published: live, draft: total - live }];
    })
  );
  const [newEnquiries, settings] = await Promise.all([Enquiry.countDocuments({ status: 'new' }), PortfolioSettings.findOne({ key: 'main' }).select('updatedAt')]);
  res.set('Cache-Control', 'private, no-store');
  sendSuccess(res, { data: { counts: Object.fromEntries(entries), enquiries: { new: newEnquiries }, settingsUpdatedAt: settings?.updatedAt || null } });
}
