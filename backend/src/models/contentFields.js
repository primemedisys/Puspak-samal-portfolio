import mongoose from 'mongoose';

// Fields and options shared by every portfolio content model (blogs, awards, testimonials, ...).

export const CONTENT_STATUSES = ['draft', 'published'];

export const publishFields = {
  status: { type: String, enum: CONTENT_STATUSES, default: 'draft', index: true },
  displayOrder: { type: Number, default: 0, min: 0, max: 10000 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
};

// Image / media reference: "site:<file>" (bundled website image) or an https URL (Cloudinary upload).
export const mediaRef = { type: String, trim: true, maxlength: 600, default: '' };

export const stringList = (max = 30, itemMax = 300) => ({
  type: [{ type: String, trim: true, maxlength: itemMax }],
  default: [],
  validate: { validator: (v) => v.length <= max, message: `At most ${max} items.` },
});

export const schemaOptions = {
  timestamps: true,
  toJSON: {
    versionKey: false,
    transform(_doc, ret) {
      delete ret.createdBy;
      delete ret.updatedBy;
      return ret;
    },
  },
};
