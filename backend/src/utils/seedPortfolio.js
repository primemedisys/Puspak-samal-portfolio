import PortfolioSettings from '../models/PortfolioSettings.js';
import Blog from '../models/Blog.js';
import EducationCategory from '../models/EducationCategory.js';
import Testimonial from '../models/Testimonial.js';
import Award from '../models/Award.js';
import ClinicalService from '../models/ClinicalService.js';
import Clinic from '../models/Clinic.js';
import seed from './portfolioSeedData.js';

const isDuplicate = (err) => err?.code === 11000 || err?.writeErrors?.every((w) => (w.code ?? w.err?.code) === 11000);

async function insertIfEmpty(Model, docs) {
  if (!docs.length || (await Model.estimatedDocumentCount())) return 0;
  try {
    await Model.insertMany(docs, { ordered: false });
    return docs.length;
  } catch (err) {
    if (isDuplicate(err)) return 0; // another server instance seeded at the same moment
    throw err;
  }
}

/**
 * Inserts the website's existing (verified) content the first time the API starts.
 * Runs once: afterwards PortfolioSettings.seededAt is set and the doctor manages everything
 * from the dashboard – deleted items are never re-created.
 */
export async function seedPortfolio({ force = false } = {}) {
  const existing = await PortfolioSettings.findOne({ key: 'main' }).select('seededAt');
  if (existing?.seededAt && !force) return;

  if (!existing) {
    try {
      await PortfolioSettings.create({ key: 'main', ...seed.settings });
    } catch (err) {
      if (!isDuplicate(err)) throw err;
    }
  }

  const counts = {
    clinics: await insertIfEmpty(Clinic, seed.clinics),
    services: await insertIfEmpty(ClinicalService, seed.services),
    education: await insertIfEmpty(EducationCategory, seed.education),
    testimonials: await insertIfEmpty(Testimonial, seed.testimonials),
    awards: await insertIfEmpty(Award, seed.awards),
  };
  const categories = Object.fromEntries((await EducationCategory.find().select('slug')).map((c) => [c.slug, c._id]));
  counts.blogs = await insertIfEmpty(
    Blog,
    seed.blogs.map(({ categorySlug, ...b }) => ({ ...b, category: categories[categorySlug] || null }))
  );

  await PortfolioSettings.updateOne({ key: 'main' }, { $set: { seededAt: new Date() } });
  const added = Object.entries(counts).filter(([, n]) => n);
  if (added.length) console.log(`Seed: website content created (${added.map(([k, n]) => `${n} ${k}`).join(', ')}).`);
}
