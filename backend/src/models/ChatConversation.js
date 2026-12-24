import mongoose from 'mongoose';

// A text conversation with the Python AI assistant (its /chat endpoints): held by staff on a patient's behalf
// (source 'staff') or started by a visitor from the website chat widget (source 'website').
// Messages contain patient information – visible to logged-in staff only.
const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['patient', 'ai', 'system'], required: true },
    text: { type: String, required: true, maxlength: 4000 },
    at: { type: Date, default: Date.now },
    sentBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // staff member who typed a patient message
    // What the AI service reported with its reply.
    urgency: String,
    verified: Boolean,
    action: String,
  },
  { _id: false }
);

const chatConversationSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', index: true },
    patientName: { type: String, required: true, maxlength: 100 },
    phone: { type: String, required: true },
    pythonCallId: { type: String, required: true, index: true }, // call_id from POST /chat/start
    status: { type: String, enum: ['active', 'ended'], default: 'active', index: true },
    // Highest urgency the AI reported during the conversation.
    urgency: { type: String, enum: ['routine', 'urgent', 'emergency', null], default: null },
    needsAttention: { type: Boolean, default: false }, // AI asked to transfer to the doctor / emergency
    messages: { type: [messageSchema], default: [] },
    summary: String,
    source: { type: String, enum: ['staff', 'website'], default: 'staff', index: true },
    // Website conversations: SHA-256 of the visitor's random token (the token itself is only held by the visitor's browser).
    visitorTokenHash: { type: String, select: false },
    startedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    endedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    endedAt: Date,
    lastMessageAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true, toJSON: { versionKey: false } }
);

export default mongoose.model('ChatConversation', chatConversationSchema);
