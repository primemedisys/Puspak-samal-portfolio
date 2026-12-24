import mongoose from 'mongoose';

// Patient categories (e.g. "Knee Replacement"). Managed by the admin from the dashboard.
const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, trim: true, maxlength: 200 },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true, toJSON: { versionKey: false } }
);

export const slugify = (s) =>
  String(s)
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const DEFAULT_CATEGORIES = [
  'New OPD Patients',
  'Follow-up Patients',
  'Surgery Patients',
  'Post-operative Patients',
  'Knee Replacement',
  'Hip Replacement',
  'Spine Patients',
  'Trauma Patients',
  'Other Orthopaedic Patients',
];

/** Creates the initial categories when the collection is empty (first start). */
export async function seedCategories() {
  const Category = mongoose.model('Category');
  if (await Category.estimatedDocumentCount()) return;
  try {
    await Category.insertMany(
      DEFAULT_CATEGORIES.map((name, i) => ({ name, slug: slugify(name), order: i })),
      { ordered: false }
    );
    console.log(`Seed: created ${DEFAULT_CATEGORIES.length} patient categories.`);
  } catch (err) {
    // Another server instance seeded them at the same moment.
    if (err.code !== 11000 && !err.writeErrors?.every((w) => w.code === 11000 || w.err?.code === 11000)) throw err;
  }
}

export default mongoose.model('Category', categorySchema);
