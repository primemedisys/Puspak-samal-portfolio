import mongoose from 'mongoose';
import { mediaRef, publishFields, schemaOptions } from './contentFields.js';

// Practice locations shown on the appointment cards and contact page.
// Empty fields (e.g. fee) are shown as "contact the clinic", never guessed.
const clinicSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    role: { type: String, trim: true, maxlength: 120, default: '' }, // e.g. "Evening clinic"
    address: { type: String, trim: true, maxlength: 300, default: '' },
    days: { type: String, trim: true, maxlength: 80, default: '' },
    hours: { type: String, trim: true, maxlength: 80, default: '' },
    fee: { type: String, trim: true, maxlength: 60, default: '' },
    phones: {
      type: [{ type: String, trim: true, maxlength: 20 }],
      default: [],
      validate: { validator: (v) => v.length <= 4, message: 'At most 4 phone numbers.' },
    },
    whatsapp: { type: String, trim: true, maxlength: 15, default: '' }, // digits with country code, e.g. 917873366631
    mapUrl: { type: String, trim: true, maxlength: 600, default: '' },
    mapEmbed: { type: String, trim: true, maxlength: 2000, default: '' },
    image: mediaRef,
    acceptingAppointments: { type: Boolean, default: true },
    note: { type: String, trim: true, maxlength: 300, default: '' },
    ...publishFields,
  },
  schemaOptions
);

export default mongoose.model('Clinic', clinicSchema);
