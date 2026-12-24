import mongoose from 'mongoose';
import { mediaRef, publishFields, schemaOptions, stringList } from './contentFields.js';

// Patient-education categories (Spine, Knee, Hip, ...). Also used as blog categories.
// Not to be confused with `Category`, which groups patients in the AI dashboard.
const faqSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true, maxlength: 300 },
    answer: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { _id: false }
);

const educationCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 80 },
    icon: { type: String, trim: true, maxlength: 40, default: 'bone' },
    summary: { type: String, trim: true, maxlength: 300, default: '' },
    intro: { type: String, trim: true, maxlength: 4000, default: '' },
    image: mediaRef,
    images: stringList(12, 600),
    conditions: stringList(),
    symptoms: stringList(),
    treatments: stringList(),
    faqs: {
      type: [faqSchema],
      default: [],
      validate: { validator: (v) => v.length <= 40, message: 'At most 40 FAQs.' },
    },
    ...publishFields,
  },
  schemaOptions
);

export default mongoose.model('EducationCategory', educationCategorySchema);
