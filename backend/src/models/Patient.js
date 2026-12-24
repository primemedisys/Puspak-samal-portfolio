import mongoose from 'mongoose';

export const GENDERS = ['male', 'female', 'other'];
export const LANGUAGES = ['or', 'hi', 'en']; // Odia, Hindi, English – the languages the AI voice agent speaks
export const CALL_STATUSES = ['never', 'queued', 'processing', 'completed', 'failed', 'no_answer', 'cancelled'];

const patientSchema = new mongoose.Schema(
  {
    patientCode: { type: String, required: true, unique: true }, // e.g. PS-000123
    name: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, required: true, trim: true, index: true }, // E.164
    age: { type: Number, min: 0, max: 120 },
    dateOfBirth: Date, // the AI agent verifies callers by name + date of birth
    gender: { type: String, enum: GENDERS },
    preferredLanguage: { type: String, enum: LANGUAGES, default: 'or' },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    treatmentCategory: { type: String, trim: true, maxlength: 100 },
    surgery: {
      name: { type: String, trim: true, maxlength: 120 },
      date: Date,
      notes: { type: String, trim: true, maxlength: 500 },
    },
    appointmentDate: Date,
    // Earliest pending follow-up – kept in sync by the follow-up service.
    nextFollowUpDate: { type: Date, index: true },
    lastCallStatus: { type: String, enum: CALL_STATUSES, default: 'never' },
    lastCallAt: Date,
    notes: { type: String, trim: true, maxlength: 2000 },
    // Patient asked not to receive automated calls.
    doNotCall: { type: Boolean, default: false },
    // Records are archived, not deleted, so call history and follow-ups stay intact.
    archivedAt: { type: Date, index: true },
    archivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, toJSON: { versionKey: false } }
);

patientSchema.index({ createdAt: -1 });

export default mongoose.model('Patient', patientSchema);
