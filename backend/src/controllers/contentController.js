import mongoose from 'mongoose';
import { ApiError, sendSuccess } from '../utils/apiResponse.js';
import { escapeRegex, getPagination, paginationMeta } from '../utils/pagination.js';
import { uniqueSlug } from '../utils/content.js';

/**
 * Builds the handlers for one portfolio content type (blogs, awards, testimonials, ...).
 *
 * Public handlers only ever return published documents. Manage handlers (admin) see drafts too.
 *
 * config:
 *   Model            Mongoose model
 *   label            "Blog" – used in messages
 *   fields           names the dashboard may write (everything else in the body is ignored)
 *   slugFrom         field to build the slug from (omit for types without detail pages)
 *   publicSort       sort for public lists (default displayOrder, newest)
 *   publicSelect     projection for public lists (e.g. '-content')
 *   publicLimit      default page size for public lists
 *   populate         populate spec for reads
 *   publicFilter     (query) => extra filter for public lists
 *   searchFields     fields searched by ?search= in the manage list
 *   detailExtra      async (doc) => extra data for the public detail response
 *   beforeSave       async (doc, req) => throws ApiError when the document must not be saved
 *   beforeDelete     async (doc) => throws ApiError / cleans up references
 */
export function makeContentController(config) {
  const {
    Model,
    label,
    fields,
    slugFrom,
    publicSort = { displayOrder: 1, createdAt: -1 },
    publicSelect = '',
    publicLimit = 50,
    populate,
    publicFilter = () => ({}),
    searchFields = ['title'],
    detailExtra,
    beforeSave,
    beforeDelete,
  } = config;

  const notFound = () => new ApiError(404, `${label} not found.`, { code: 'NOT_FOUND' });
  const withPopulate = (q) => (populate ? q.populate(populate) : q);
  const pick = (body) => Object.fromEntries(fields.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

  async function listPublic(req, res) {
    const filter = { status: 'published', ...(await publicFilter(req.query)) };
    const pg = getPagination(req.query, { defaultLimit: publicLimit, maxLimit: 100 });
    const [items, total] = await Promise.all([
      withPopulate(Model.find(filter).sort(publicSort).skip(pg.skip).limit(pg.limit).select(publicSelect)),
      Model.countDocuments(filter),
    ]);
    res.set('Cache-Control', 'public, max-age=30');
    sendSuccess(res, { data: { items, pagination: paginationMeta(pg, total) } });
  }

  async function getPublic(req, res) {
    const key = req.params.slug;
    const byId = mongoose.isValidObjectId(key) && !slugFrom;
    const doc = await withPopulate(Model.findOne({ status: 'published', ...(byId ? { _id: key } : { slug: key }) }));
    if (!doc) throw notFound();
    const extra = detailExtra ? await detailExtra(doc) : {};
    res.set('Cache-Control', 'public, max-age=30');
    sendSuccess(res, { data: { item: doc, ...extra } });
  }

  async function listManage(req, res) {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.search) {
      const rx = new RegExp(escapeRegex(req.query.search.trim()), 'i');
      filter.$or = searchFields.map((f) => ({ [f]: rx }));
    }
    if (req.query.group) filter.group = req.query.group;
    if (req.query.category && mongoose.isValidObjectId(req.query.category)) filter.category = req.query.category;
    const pg = getPagination(req.query, { defaultLimit: 100, maxLimit: 200 });
    const [items, total, counts] = await Promise.all([
      withPopulate(Model.find(filter).sort({ displayOrder: 1, updatedAt: -1 }).skip(pg.skip).limit(pg.limit)),
      Model.countDocuments(filter),
      Model.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    ]);
    const byStatus = Object.fromEntries(counts.map((c) => [c._id, c.n]));
    res.set('Cache-Control', 'private, no-store');
    sendSuccess(res, {
      data: { items, pagination: paginationMeta(pg, total), counts: { published: byStatus.published || 0, draft: byStatus.draft || 0 } },
    });
  }

  async function getManage(req, res) {
    const doc = await withPopulate(Model.findById(req.params.id));
    if (!doc) throw notFound();
    res.set('Cache-Control', 'private, no-store');
    sendSuccess(res, { data: { item: doc } });
  }

  async function create(req, res) {
    const doc = new Model({ ...pick(req.body), createdBy: req.user._id, updatedBy: req.user._id });
    if (slugFrom) doc.slug = await uniqueSlug(Model, req.body.slug || doc[slugFrom]);
    if (beforeSave) await beforeSave(doc, req);
    await doc.save();
    const saved = await withPopulate(Model.findById(doc._id));
    sendSuccess(res, { status: 201, message: `${label} created.`, data: { item: saved } });
  }

  async function update(req, res) {
    const doc = await Model.findById(req.params.id);
    if (!doc) throw notFound();
    doc.set(pick(req.body));
    // The slug only changes when the doctor edits it explicitly, so shared links keep working.
    if (slugFrom && req.body.slug !== undefined && req.body.slug !== doc.slug) doc.slug = await uniqueSlug(Model, req.body.slug || doc[slugFrom], doc._id);
    doc.updatedBy = req.user._id;
    if (beforeSave) await beforeSave(doc, req);
    await doc.save();
    const saved = await withPopulate(Model.findById(doc._id));
    sendSuccess(res, { message: `${label} saved.`, data: { item: saved } });
  }

  async function remove(req, res) {
    const doc = await Model.findById(req.params.id);
    if (!doc) throw notFound();
    if (beforeDelete) await beforeDelete(doc);
    await doc.deleteOne();
    sendSuccess(res, { message: `${label} deleted.` });
  }

  return { listPublic, getPublic, listManage, getManage, create, update, remove };
}

/** Publishing patient material requires the doctor to confirm consent first. */
export function requireConsentToPublish(doc) {
  if (doc.status === 'published' && !doc.consent) {
    throw new ApiError(422, "Confirm the patient's consent before publishing.", {
      code: 'CONSENT_REQUIRED',
      details: [{ field: 'consent', message: 'Required before publishing.' }],
    });
  }
}
