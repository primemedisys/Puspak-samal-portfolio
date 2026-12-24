import mongoose from 'mongoose';

export const FOLLOW_UP_TYPES = ['call', 'visit'];
export const FOLLOW_UP_STATUSES = ['pending', 'done', 'missed', 'cancelled'];

const followUpSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
    dueDate: { type: Date, required: true }, // IST midnight of the due day
    type: { type: String, enum: FOLLOW_UP_TYPES, default: 'call' },
    status: { type: String, enum: FOLLOW_UP_STATUSES, default: 'pending' },
    notes: { type: String, trim: true, maxlength: 1000 },
    completedAt: Date,
    completedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    lastCall: { type: mongoose.Schema.Types.ObjectId, ref: 'Call' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, toJSON: { versionKey: false } }
);

followUpSchema.index({ status: 1, dueDate: 1 });

export default mongoose.model('FollowUp', followUpSchema);
