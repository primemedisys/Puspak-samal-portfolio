import mongoose from 'mongoose';
import { mediaRef, publishFields, schemaOptions } from './contentFields.js';

// Patient-education articles inside a category (same text format as blog content).
const educationArticleSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 180 },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'EducationCategory', required: true, index: true },
    summary: { type: String, trim: true, maxlength: 400, default: '' },
    content: { type: String, trim: true, maxlength: 30000, default: '' },
    image: mediaRef,
    publishedAt: { type: Date, default: Date.now },
    ...publishFields,
  },
  schemaOptions
);

export default mongoose.model('EducationArticle', educationArticleSchema);
