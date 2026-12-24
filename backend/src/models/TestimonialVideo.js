import mongoose from 'mongoose';
import { mediaRef, publishFields, schemaOptions } from './contentFields.js';

// Patient video testimonials (Cloudinary/https video file or a YouTube link).
const testimonialVideoSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    videoUrl: { type: String, required: true, trim: true, maxlength: 600 },
    thumbnail: mediaRef,
    description: { type: String, trim: true, maxlength: 600, default: '' },
    patientLabel: { type: String, trim: true, maxlength: 80, default: '' },
    consent: { type: Boolean, default: false },
    ...publishFields,
  },
  schemaOptions
);

export default mongoose.model('TestimonialVideo', testimonialVideoSchema);
