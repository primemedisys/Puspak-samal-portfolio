import Category, { slugify } from '../models/Category.js';
import Patient from '../models/Patient.js';
import { ApiError, sendSuccess } from '../utils/apiResponse.js';

// GET /api/v1/categories?includeInactive=true   – with the number of active patients in each.
export async function listCategories(req, res) {
  const filter = req.query.includeInactive === 'true' ? {} : { isActive: true };
  const [categories, counts] = await Promise.all([
    Category.find(filter).sort({ order: 1, name: 1 }).lean(),
    Patient.aggregate([{ $match: { archivedAt: { $exists: false } } }, { $group: { _id: '$category', count: { $sum: 1 } } }]),
  ]);
  const byId = new Map(counts.map((c) => [String(c._id), c.count]));
  sendSuccess(res, { data: { items: categories.map((c) => ({ ...c, patientCount: byId.get(String(c._id)) || 0 })) } });
}

// POST /api/v1/categories   (admin)
export async function createCategory(req, res) {
  const { name, description } = req.body;
  const slug = slugify(name);
  if (await Category.exists({ slug })) throw new ApiError(409, 'A category with this name already exists.', { code: 'DUPLICATE' });
  const last = await Category.findOne().sort({ order: -1 }).select('order').lean();
  const category = await Category.create({ name, slug, description, order: (last?.order ?? -1) + 1 });
  sendSuccess(res, { status: 201, message: 'Category added.', data: { category } });
}

// PUT /api/v1/categories/:id   (admin) – rename, describe, reorder, activate/deactivate.
export async function updateCategory(req, res) {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found.', { code: 'NOT_FOUND' });

  const { name, description, isActive, order } = req.body;
  if (name && name !== category.name) {
    const slug = slugify(name);
    if (await Category.exists({ slug, _id: { $ne: category._id } })) {
      throw new ApiError(409, 'A category with this name already exists.', { code: 'DUPLICATE' });
    }
    category.set({ name, slug });
  }
  if (description !== undefined) category.description = description || undefined;
  if (isActive !== undefined) category.isActive = isActive;
  if (order !== undefined) category.order = order;
  await category.save();
  sendSuccess(res, { message: 'Category updated.', data: { category } });
}

// DELETE /api/v1/categories/:id   (admin) – only when no patient uses it; otherwise deactivate instead.
export async function deleteCategory(req, res) {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found.', { code: 'NOT_FOUND' });
  const used = await Patient.countDocuments({ category: category._id });
  if (used) {
    throw new ApiError(409, `${used} patient record(s) use this category. Deactivate it instead of deleting.`, { code: 'IN_USE' });
  }
  await category.deleteOne();
  sendSuccess(res, { message: 'Category deleted.' });
}
