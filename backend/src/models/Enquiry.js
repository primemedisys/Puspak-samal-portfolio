import mongoose from 'mongoose';

export const ENQUIRY_TYPES = ['appointment', 'opd-timings', 'general', 'other'];
export const CONTACT_METHODS = ['phone', 'whatsapp', 'email'];
export const LOCATIONS = ['', 'kims', 'orthospine'];
export const ENQUIRY_STATUSES = ['new', 'contacted', 'closed'];

// Public enquiries: contact form and appointment requests (the booking modal also opens WhatsApp).
const enquirySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, maxlength: 120 },
    enquiryType: { type: String, enum: ENQUIRY_TYPES, default: 'appointment' },
    preferredContact: { type: String, enum: CONTACT_METHODS, default: 'phone' },
    location: { type: String, enum: LOCATIONS, default: '' }, // legacy (before clinics were editable)
    clinic: { type: mongoose.Schema.Types.ObjectId, ref: 'Clinic' },
    clinicName: { type: String, trim: true, maxlength: 120 }, // snapshot, in case the clinic is renamed later
    subject: { type: String, trim: true, maxlength: 120 },
    preferredDate: Date,
    preferredTime: { type: String, trim: true, maxlength: 40 },
    message: { type: String, required: true, trim: true, maxlength: 600 },
    consent: { type: Boolean, required: true },
    status: { type: String, enum: ENQUIRY_STATUSES, default: 'new', index: true },
    handledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, toJSON: { versionKey: false } }
);

export default mongoose.model('Enquiry', enquirySchema);
