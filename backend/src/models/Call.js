import mongoose from 'mongoose';

// queued     – accepted by Express, waiting for / accepted by the Python service
// processing – the Python service reports the call is ringing or in progress
// completed / failed / no_answer / cancelled – final states
export const CALL_STATUSES = ['queued', 'processing', 'completed', 'failed', 'no_answer', 'cancelled'];
export const ACTIVE_CALL_STATUSES = ['queued', 'processing'];
export const CALL_PURPOSES = ['follow_up', 'appointment_reminder', 'post_op_check', 'general'];

const callSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
    // Snapshot so history stays readable even if the patient record changes later.
    patientName: { type: String, required: true },
    patientPhone: { type: String, required: true },
    followUp: { type: mongoose.Schema.Types.ObjectId, ref: 'FollowUp' },
    direction: { type: String, enum: ['outbound', 'inbound'], default: 'outbound' },
    purpose: { type: String, enum: CALL_PURPOSES, default: 'follow_up' },
    status: { type: String, enum: CALL_STATUSES, default: 'queued', index: true },
    // true while queued/processing. A unique partial index on { patient, activeLock }
    // makes it impossible to queue the same patient twice at the same time.
    activeLock: { type: Boolean },
    batchId: { type: String, index: true },
    requestKey: { type: String, index: true }, // idempotency key sent by the dashboard
    initiatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    // Filled from the Python AI service (Phase 7/8). Never invented by Express.
    pythonCallId: { type: String, index: true },
    startedAt: Date,
    endedAt: Date,
    durationSec: { type: Number, min: 0 },
    urgency: String,
    outcome: String,
    summary: String,
    followUpRecommendation: String,
    transcript: [{ _id: false, role: String, text: String, at: Date }],
    recording: {
      available: { type: Boolean, default: false },
      ref: { type: String, select: false }, // private reference; served only through an authenticated endpoint
    },
    failureReason: String,
    lastSyncedAt: Date,
  },
  { timestamps: true, toJSON: { versionKey: false } }
);

callSchema.index({ patient: 1, activeLock: 1 }, { unique: true, partialFilterExpression: { activeLock: true } });
callSchema.index({ createdAt: -1 });

export default mongoose.model('Call', callSchema);
