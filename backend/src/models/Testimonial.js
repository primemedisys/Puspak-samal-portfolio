import mongoose from 'mongoose';
import { mediaRef, publishFields, schemaOptions } from './contentFields.js';

// Written patient feedback. Publish only with the patient's consent; rating and date are optional
// and are shown only when the doctor enters them (never invented).
const testimonialSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 }, // approved name or display label
    photo: mediaRef,
    review: { type: String, required: true, trim: true, maxlength: 1200 },
    rating: { type: Number, min: 1, max: 5, default: null },
    date: { type: Date, default: null },
    consent: { type: Boolean, default: false },
    featured: { type: Boolean, default: false },
    ...publishFields,
  },
  schemaOptions
);

export default mongoose.model('Testimonial', testimonialSchema);
