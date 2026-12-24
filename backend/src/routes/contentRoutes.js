import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { makeContentController, requireConsentToPublish } from '../controllers/contentController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validate.js';
import { ApiError } from '../utils/apiResponse.js';
import { isHttpsUrl, isImageRef, isMapEmbed, isVideoRef } from '../utils/content.js';
import { CONTENT_STATUSES } from '../models/contentFields.js';
import Blog from '../models/Blog.js';
import EducationCategory from '../models/EducationCategory.js';
import EducationArticle from '../models/EducationArticle.js';
import Testimonial from '../models/Testimonial.js';
import TestimonialVideo from '../models/TestimonialVideo.js';
import Award from '../models/Award.js';
import Publication from '../models/Publication.js';
import ClinicalService, { SERVICE_GROUPS } from '../models/ClinicalService.js';
import Clinic from '../models/Clinic.js';

// ── Field rules ────────────────────────────────────────────────────────────────
// Each rule builder returns express-validator chains. `required` applies to create only;
// on update every field is optional (only sent fields change).

const MSG = {
  image: 'Use an uploaded image (Cloudinary) or one of the website images.',
  video: 'Use an uploaded video, an https .mp4/.webm link or a YouTube link.',
  url: 'Use a full https:// link.',
};

const R = {
  text: (max, { required, min = 1 } = {}) => (f, create) => {
    const chain = body(f);
    return [
      (required && create ? chain : chain.optional())
        .isString()
        .withMessage(`${f} must be text.`)
        .trim()
        .isLength({ min: required ? min : 0, max })
        .withMessage(required ? `${f} is required (up to ${max} characters).` : `${f} can be up to ${max} characters.`),
    ];
  },
  image: () => (f) => [body(f).optional().custom(isImageRef).withMessage(MSG.image)],
  video: ({ required } = {}) => (f, create) => [
    (required && create ? body(f) : body(f).optional()).custom((v) => Boolean(v) && isVideoRef(v)).withMessage(MSG.video),
  ],
  url: () => (f) => [body(f).optional().custom(isHttpsUrl).withMessage(MSG.url)],
  mapEmbed: () => (f) => [body(f).optional().custom(isMapEmbed).withMessage('Paste the Google Maps "Embed a map" link (https://www.google.com/maps/embed?...).')],
  bool: () => (f) => [body(f).optional().isBoolean().withMessage(`${f} must be true or false.`).toBoolean()],
  order: () => (f) => [body(f).optional().isInt({ min: 0, max: 10000 }).withMessage('Display order must be a number from 0 to 10000.').toInt()],
  status: () => (f) => [body(f).optional().isIn(CONTENT_STATUSES).withMessage('Status must be draft or published.')],
  enumOf: (values) => (f) => [body(f).optional().isIn(values).withMessage(`Choose one of: ${values.join(', ')}.`)],
  date: () => (f) => [
    body(f)
      .optional({ values: 'null' })
      .custom((v) => v === '' || !Number.isNaN(Date.parse(v)))
      .withMessage('Enter a valid date.')
      .customSanitizer((v) => (v === '' ? null : new Date(v))),
  ],
  rating: () => (f) => [
    body(f)
      .optional({ values: 'null' })
      .custom((v) => v === '' || (Number.isInteger(Number(v)) && v >= 1 && v <= 5))
      .withMessage('Rating must be 1 to 5.')
      .customSanitizer((v) => (v === '' ? null : Number(v))),
  ],
  ref: ({ required } = {}) => (f, create) => [
    (required && create ? body(f) : body(f).optional({ values: required ? 'undefined' : 'falsy' }))
      .isMongoId()
      .withMessage(`Choose a valid ${f}.`),
    // "" or null clears an optional reference; an absent field is left unchanged.
    ...(required ? [] : [body(f).customSanitizer((v) => (v === undefined ? undefined : v || null))]),
  ],
  list: (maxItems = 30, itemMax = 300, itemRule) => (f) => [
    body(f).optional().isArray({ max: maxItems }).withMessage(`${f}: at most ${maxItems} items.`),
    itemRule
      ? body(`${f}.*`).custom(itemRule).withMessage(MSG.image)
      : body(`${f}.*`).isString().trim().isLength({ min: 1, max: itemMax }).withMessage(`${f}: each item must be 1–${itemMax} characters.`),
  ],
  faqs: () => (f) => [
    body(f).optional().isArray({ max: 40 }).withMessage('At most 40 FAQs.'),
    body(`${f}.*.question`).isString().trim().isLength({ min: 3, max: 300 }).withMessage('Each FAQ needs a question (up to 300 characters).'),
    body(`${f}.*.answer`).isString().trim().isLength({ min: 1, max: 2000 }).withMessage('Each FAQ needs an answer (up to 2000 characters).'),
  ],
  phones: () => (f) => [
    body(f).optional().isArray({ max: 4 }).withMessage('At most 4 phone numbers.'),
    body(`${f}.*`).isString().trim().matches(/^\+?[0-9 ]{8,18}$/).withMessage('Phone numbers may contain digits, spaces and a leading +.'),
  ],
  whatsapp: () => (f) => [body(f).optional().isString().trim().matches(/^(\d{10,15})?$/).withMessage('WhatsApp number: digits only with country code, e.g. 917873366631.')],
  slug: () => (f) => [body(f).optional().isString().trim().toLowerCase().matches(/^[a-z0-9-]{0,140}$/).withMessage('Slug may contain lowercase letters, numbers and hyphens.')],
};

const common = { status: R.status(), displayOrder: R.order() };

const rulesFor = (spec, create) => Object.entries(spec).flatMap(([field, rule]) => rule(field, create));

// ── Hooks ──────────────────────────────────────────────────────────────────────

async function assertCategory(doc, { required } = {}) {
  if (!doc.category) {
    if (required) throw new ApiError(422, 'Choose a category.', { code: 'VALIDATION_ERROR', details: [{ field: 'category', message: 'Required.' }] });
    return;
  }
  if (!(await EducationCategory.exists({ _id: doc.category }))) {
    throw new ApiError(422, 'That category no longer exists.', { code: 'VALIDATION_ERROR', details: [{ field: 'category', message: 'Choose another category.' }] });
  }
}

const listFields = 'title slug excerpt summary image publishedAt category';

// ── Resource definitions ───────────────────────────────────────────────────────

const resources = [
  {
    path: '/blogs',
    Model: Blog,
    label: 'Blog',
    slugFrom: 'title',
    spec: {
      title: R.text(160, { required: true, min: 3 }),
      slug: R.slug(),
      excerpt: R.text(400),
      content: R.text(30000),
      image: R.image(),
      category: R.ref(),
      author: R.text(80),
      publishedAt: R.date(),
      featured: R.bool(),
      ...common,
    },
    publicSort: { featured: -1, publishedAt: -1 },
    publicSelect: '-content',
    publicLimit: 12,
    populate: { path: 'category', select: 'name slug' },
    publicFilter: async (q) => {
      if (!q.category) return {};
      const cat = await EducationCategory.findOne({ slug: String(q.category), status: 'published' }).select('_id');
      return { category: cat?._id ?? null };
    },
    searchFields: ['title', 'excerpt'],
    beforeSave: (doc) => assertCategory(doc),
    detailExtra: async (doc) => ({
      related: await Blog.find({ status: 'published', _id: { $ne: doc._id } })
        .sort({ publishedAt: -1 })
        .limit(3)
        .select('-content')
        .populate('category', 'name slug'),
    }),
  },
  {
    path: '/education/categories',
    Model: EducationCategory,
    label: 'Category',
    slugFrom: 'name',
    spec: {
      name: R.text(60, { required: true, min: 2 }),
      slug: R.slug(),
      icon: R.text(40),
      summary: R.text(300),
      intro: R.text(4000),
      image: R.image(),
      images: R.list(12, 600, isImageRef),
      conditions: R.list(),
      symptoms: R.list(),
      treatments: R.list(),
      faqs: R.faqs(),
      ...common,
    },
    publicSelect: 'name slug icon summary image displayOrder',
    searchFields: ['name'],
    detailExtra: async (doc) => {
      const [articles, blogs] = await Promise.all([
        EducationArticle.find({ status: 'published', category: doc._id }).sort({ displayOrder: 1, publishedAt: -1 }).select('title slug summary image publishedAt'),
        Blog.find({ status: 'published', category: doc._id }).sort({ publishedAt: -1 }).limit(6).select(listFields),
      ]);
      return { articles, blogs };
    },
    beforeDelete: async (doc) => {
      const articles = await EducationArticle.countDocuments({ category: doc._id });
      if (articles) throw new ApiError(409, `Move or delete the ${articles} article(s) in this category first.`, { code: 'IN_USE' });
      await Blog.updateMany({ category: doc._id }, { $set: { category: null } });
    },
  },
  {
    path: '/education/articles',
    Model: EducationArticle,
    label: 'Article',
    slugFrom: 'title',
    spec: {
      title: R.text(160, { required: true, min: 3 }),
      slug: R.slug(),
      category: R.ref({ required: true }),
      summary: R.text(400),
      content: R.text(30000),
      image: R.image(),
      publishedAt: R.date(),
      ...common,
    },
    publicSelect: '-content',
    populate: { path: 'category', select: 'name slug' },
    publicFilter: async (q) => {
      if (!q.category) return {};
      const cat = await EducationCategory.findOne({ slug: String(q.category), status: 'published' }).select('_id');
      return { category: cat?._id ?? null };
    },
    beforeSave: (doc) => assertCategory(doc, { required: true }),
    detailExtra: async (doc) => ({
      related: await EducationArticle.find({ status: 'published', category: doc.category?._id, _id: { $ne: doc._id } })
        .limit(4)
        .select('title slug summary image'),
    }),
  },
  {
    path: '/testimonials',
    Model: Testimonial,
    label: 'Testimonial',
    spec: {
      name: R.text(80, { required: true, min: 1 }),
      photo: R.image(),
      review: R.text(1200, { required: true, min: 5 }),
      rating: R.rating(),
      date: R.date(),
      consent: R.bool(),
      featured: R.bool(),
      ...common,
    },
    publicSort: { featured: -1, displayOrder: 1, createdAt: -1 },
    publicSelect: '-consent',
    searchFields: ['name', 'review'],
    beforeSave: requireConsentToPublish,
  },
  {
    path: '/testimonial-videos',
    Model: TestimonialVideo,
    label: 'Video',
    spec: {
      title: R.text(140, { required: true, min: 2 }),
      videoUrl: R.video({ required: true }),
      thumbnail: R.image(),
      description: R.text(600),
      patientLabel: R.text(80),
      consent: R.bool(),
      ...common,
    },
    publicSelect: '-consent',
    searchFields: ['title', 'patientLabel'],
    beforeSave: requireConsentToPublish,
  },
  {
    path: '/awards',
    Model: Award,
    label: 'Award',
    spec: { title: R.text(140, { required: true, min: 2 }), presentedBy: R.text(160), year: R.text(10), description: R.text(800), image: R.image(), ...common },
  },
  {
    path: '/publications',
    Model: Publication,
    label: 'Publication',
    spec: { title: R.text(300, { required: true, min: 3 }), journal: R.text(200), year: R.text(10), url: R.url(), cover: R.image(), ...common },
    publicSort: { displayOrder: 1, year: -1 },
  },
  {
    path: '/clinical-services',
    Model: ClinicalService,
    label: 'Service',
    slugFrom: 'title',
    spec: {
      title: R.text(120, { required: true, min: 2 }),
      slug: R.slug(),
      group: R.enumOf(SERVICE_GROUPS),
      icon: R.text(40),
      summary: R.text(400),
      description: R.text(6000),
      image: R.image(),
      conditions: R.list(),
      treatments: R.list(),
      benefits: R.list(),
      externalUrl: R.url(),
      featured: R.bool(),
      ...common,
    },
    publicSelect: 'title slug group icon summary image featured displayOrder',
    publicFilter: (q) => (SERVICE_GROUPS.includes(q.group) ? { group: q.group } : {}),
    detailExtra: async (doc) => ({
      related: await ClinicalService.find({ status: 'published', group: doc.group, _id: { $ne: doc._id } })
        .sort({ displayOrder: 1 })
        .limit(6)
        .select('title slug icon summary group'),
    }),
  },
  {
    path: '/clinics',
    Model: Clinic,
    label: 'Clinic',
    spec: {
      name: R.text(120, { required: true, min: 2 }),
      role: R.text(120),
      address: R.text(300),
      days: R.text(80),
      hours: R.text(80),
      fee: R.text(60),
      phones: R.phones(),
      whatsapp: R.whatsapp(),
      mapUrl: R.url(),
      mapEmbed: R.mapEmbed(),
      image: R.image(),
      acceptingAppointments: R.bool(),
      note: R.text(300),
      ...common,
    },
    searchFields: ['name', 'address'],
  },
];

// ── Router ─────────────────────────────────────────────────────────────────────

const router = Router();
const admin = [requireAuth, requireRole('admin')];
const idParam = param('id').isMongoId().withMessage('Invalid id.');
const manageQuery = [
  query('status').optional().isIn(CONTENT_STATUSES),
  query('search').optional().isString().isLength({ max: 80 }),
  query('group').optional().isIn(SERVICE_GROUPS),
  query('category').optional().isMongoId(),
];
const publicQuery = [
  query('page').optional().isInt({ min: 1, max: 1000 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('category').optional().isString().isLength({ max: 80 }),
  query('group').optional().isString().isLength({ max: 20 }),
];

export const contentControllers = {};

for (const resource of resources) {
  const { path, spec, ...config } = resource;
  const c = makeContentController({ ...config, fields: Object.keys(spec) });
  contentControllers[path] = c;
  const r = Router();

  // Admin routes first so "/manage" is never read as a slug.
  r.get('/manage', ...admin, validate(manageQuery), c.listManage);
  r.get('/manage/:id', ...admin, validate([idParam]), c.getManage);
  r.post('/', ...admin, validate(rulesFor(spec, true)), c.create);
  r.put('/:id', ...admin, validate([idParam, ...rulesFor(spec, false)]), c.update);
  r.delete('/:id', ...admin, validate([idParam]), c.remove);

  // Public, published content only.
  r.get('/', validate(publicQuery), c.listPublic);
  r.get('/:slug', validate([param('slug').isString().isLength({ min: 1, max: 180 })]), c.getPublic);

  router.use(path, r);
}

export default router;
