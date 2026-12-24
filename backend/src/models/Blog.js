import mongoose from 'mongoose';
import { mediaRef, publishFields, schemaOptions } from './contentFields.js';

// Blog posts shown on the homepage, /blogs and /blogs/:slug.
// `content` uses a simple text format: blank line = new paragraph, "## " = heading, "- " = bullet.
const blogSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 180 },
    excerpt: { type: String, trim: true, maxlength: 400, default: '' },
    content: { type: String, trim: true, maxlength: 30000, default: '' },
    image: mediaRef,
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'EducationCategory', index: true, default: null },
    author: { type: String, trim: true, maxlength: 80, default: '' },
    publishedAt: { type: Date, default: Date.now, index: true },
    featured: { type: Boolean, default: false },
    ...publishFields,
  },
  schemaOptions
);

export default mongoose.model('Blog', blogSchema);
