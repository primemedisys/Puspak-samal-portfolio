import mongoose from 'mongoose';

// draft     – saved in MongoDB only
// submitted – sent to the Python AI service, waiting for its confirmation
// synced    – the Python service confirmed it
// failed    – the Python service rejected it or could not be reached (see syncError)
export const KNOWLEDGE_STATUSES = ['draft', 'submitted', 'synced', 'failed'];

// Doctor-approved educational content for the AI agent (admin only).
const knowledgeSchema = new mongoose.Schema(
  {
    topic: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, trim: true, maxlength: 60 },
    question: { type: String, required: true, trim: true, maxlength: 300 },
    answer: { type: String, required: true, trim: true, maxlength: 5000 },
    status: { type: String, enum: KNOWLEDGE_STATUSES, default: 'draft', index: true },
    pythonRef: String,
    lastSyncedAt: Date,
    syncError: String,
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, toJSON: { versionKey: false } }
);

knowledgeSchema.index({ topic: 1 });

export default mongoose.model('KnowledgeBase', knowledgeSchema);
