import mongoose from 'mongoose';
import { mediaRef, publishFields, schemaOptions } from './contentFields.js';

const awardSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    presentedBy: { type: String, trim: true, maxlength: 160, default: '' },
    year: { type: String, trim: true, maxlength: 10, default: '' },
    description: { type: String, trim: true, maxlength: 800, default: '' },
    image: mediaRef,
    ...publishFields,
  },
  schemaOptions
);

export default mongoose.model('Award', awardSchema);
