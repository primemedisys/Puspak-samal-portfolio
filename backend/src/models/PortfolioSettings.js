import mongoose from 'mongoose';
import { mediaRef } from './contentFields.js';

// One document (key "main") with the doctor's profile and site-wide portfolio settings.
// Edited section by section from the dashboard (Portfolio → Profile & Homepage).
const str = (max) => ({ type: String, trim: true, maxlength: max, default: '' });
const list = (schema, max) => ({ type: [schema], default: [], validate: { validator: (v) => v.length <= max, message: `At most ${max} items.` } });
const sub = (def) => new mongoose.Schema(def, { _id: false });

const titleText = sub({ title: str(120), text: str(600) });

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'main', unique: true },

    profile: {
      name: str(80), // "Prof. Dr. Pushpak Samal"
      nameLead: str(40), // constant part of the hero name, e.g. "Dr. Pushpak"
      nameTyped: str(40), // typed part, e.g. "Samal"
      designation: str(140),
      title: str(80),
      highestQualification: str(80),
      degrees: list(str(40), 10),
      specializations: list(str(80), 10),
      experience: str(40),
      affiliation: str(160),
      city: str(80),
      tagline: str(160),
      intro: str(600),
      summary: str(1500),
      biography: list(str(2000), 8),
      mission: str(400),
      motto: str(160),
      photo: mediaRef,
      avatar: mediaRef,
    },

    highlights: list(sub({ value: str(20), label: str(80) }), 6),
    practiceFocus: list(titleText, 12),
    philosophy: { text: str(1500), values: list(str(160), 8) },
    whyChoose: list(titleText, 8),
    education: list(
      sub({
        year: str(10),
        title: str(140),
        institution: str(200),
        location: str(120),
        details: str(1500),
        type: { type: String, enum: ['education', 'training'], default: 'education' },
      }),
      20
    ),
    career: list(sub({ role: str(140), place: str(200), current: { type: Boolean, default: false } }), 12),

    contact: {
      phones: list(sub({ display: str(30), tel: str(20) }), 4),
      email: str(120),
      whatsapp: str(15), // digits incl. country code, e.g. 917873366631
    },
    social: { facebook: str(300), instagram: str(300), linkedin: str(300), youtube: str(300) },
    youtube: {
      channelUrl: str(300),
      videos: list(
        sub({ videoId: str(20), title: str(160), source: str(80), topic: str(80), views: str(30), uploadedAt: str(30), lang: str(5) }),
        30
      ),
    },

    hero: {
      autoplay: { type: Boolean, default: true },
      intervalSec: { type: Number, min: 4, max: 30, default: 8 },
      slides: list(
        sub({ video: str(600), poster: str(600), posterPosition: str(30), topic: str(80), caption: str(300), linkLabel: str(60), linkTo: str(300) }),
        6
      ),
    },

    seededAt: Date,
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform(_doc, ret) {
        delete ret._id;
        delete ret.key;
        delete ret.updatedBy;
        delete ret.seededAt;
        return ret;
      },
    },
  }
);

/** Top-level sections the dashboard may replace with PUT /portfolio/settings. */
export const SETTINGS_SECTIONS = [
  'profile',
  'highlights',
  'practiceFocus',
  'philosophy',
  'whyChoose',
  'education',
  'career',
  'contact',
  'social',
  'youtube',
  'hero',
];

export default mongoose.model('PortfolioSettings', settingsSchema);
