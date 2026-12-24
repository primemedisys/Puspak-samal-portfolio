import mongoose from 'mongoose';
import { mediaRef, publishFields, schemaOptions } from './contentFields.js';

const publicationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 300 },
    journal: { type: String, trim: true, maxlength: 200, default: '' },
    year: { type: String, trim: true, maxlength: 10, default: '' },
    url: { type: String, trim: true, maxlength: 600, default: '' }, // PDF (Cloudinary) or external link
    cover: mediaRef,
    ...publishFields,
  },
  schemaOptions
);

export default mongoose.model('Publication', publicationSchema);
