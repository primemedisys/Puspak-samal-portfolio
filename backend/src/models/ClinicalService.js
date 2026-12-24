import mongoose from 'mongoose';
import { mediaRef, publishFields, schemaOptions, stringList } from './contentFields.js';

// Specialty clinics ("clinic" – the Clinical Expertise row) and supportive services ("care" – the
// Comprehensive Care row). Each has a public detail page at /services/:slug.
export const SERVICE_GROUPS = ['clinic', 'care'];

const clinicalServiceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 140 },
    group: { type: String, enum: SERVICE_GROUPS, default: 'clinic', index: true },
    icon: { type: String, trim: true, maxlength: 40, default: 'stethoscope' },
    summary: { type: String, trim: true, maxlength: 400, default: '' },
    description: { type: String, trim: true, maxlength: 6000, default: '' },
    image: mediaRef,
    conditions: stringList(),
    treatments: stringList(),
    benefits: stringList(),
    externalUrl: { type: String, trim: true, maxlength: 600, default: '' },
    featured: { type: Boolean, default: false },
    ...publishFields,
  },
  schemaOptions
);

export default mongoose.model('ClinicalService', clinicalServiceSchema);
