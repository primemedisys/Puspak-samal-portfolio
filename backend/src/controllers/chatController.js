import ChatConversation from '../models/ChatConversation.js';
import Patient from '../models/Patient.js';
import { ApiError, sendSuccess } from '../utils/apiResponse.js';
import { escapeRegex, getPagination, paginationMeta } from '../utils/pagination.js';
import { normalizePhone } from '../utils/phone.js';
import * as agent from '../services/pythonAgentService.js';

// Conversations with the Python AI assistant through its existing /chat endpoints.
// Staff type the patient's messages; every AI reply shown here really came from the AI service.

const URGENCY_RANK = { routine: 1, urgent: 2, emergency: 3 };

const asAgentApiError = (err) => new ApiError(err.status || 502, err.message, { code: err.code || 'AI_SERVICE_ERROR' });

// GET /api/v1/chat/conversations?status=&search=&page=
export async function listConversations(req, res) {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    const digits = req.query.search.replace(/\D/g, '');
    filter.$or = [{ patientName: rx }, ...(digits.length >= 3 ? [{ phone: new RegExp(digits) }] : [])];
  }
  const pg = getPagination(req.query, { defaultLimit: 30 });
  const [items, total, caps] = await Promise.all([
    ChatConversation.find(filter)
      .sort({ needsAttention: -1, lastMessageAt: -1 })
      .skip(pg.skip)
      .limit(pg.limit)
      .select({ messages: { $slice: -1 }, patientName: 1, phone: 1, patient: 1, status: 1, source: 1, urgency: 1, needsAttention: 1, lastMessageAt: 1, createdAt: 1 }),
    ChatConversation.countDocuments(filter),
    agent.getCapabilities(),
  ]);
  sendSuccess(res, {
    data: {
      items,
      pagination: paginationMeta(pg, total),
      service: { configured: agent.isConfigured(), chatSupported: caps.known ? caps.chat : null },
    },
  });
}

// GET /api/v1/chat/conversations/:id
export async function getConversation(req, res) {
  const conversation = await ChatConversation.findById(req.params.id)
    .populate('patient', 'name patientCode phone category treatmentCategory')
    .populate('startedBy endedBy messages.sentBy', 'name');
  if (!conversation) throw new ApiError(404, 'Conversation not found.', { code: 'NOT_FOUND' });
  sendSuccess(res, { data: { conversation } });
}

// POST /api/v1/chat/conversations   { patientId } or { name, phone }
export async function startConversation(req, res) {
  let patient = null;
  let name = req.body.name?.trim();
  let phone = normalizePhone(req.body.phone);

  if (req.body.patientId) {
    patient = await Patient.findById(req.body.patientId).select('name phone archivedAt');
    if (!patient || patient.archivedAt) throw new ApiError(404, 'Patient not found.', { code: 'NOT_FOUND' });
    name = patient.name;
    phone = patient.phone;
  }
  if (!phone) throw new ApiError(422, 'Choose a patient or enter a valid phone number.', { code: 'VALIDATION_ERROR' });

  let started;
  try {
    started = await agent.chatStart(phone);
  } catch (err) {
    throw asAgentApiError(err);
  }

  const conversation = await ChatConversation.create({
    patient: patient?._id,
    patientName: name || phone,
    phone,
    pythonCallId: started.callId,
    startedBy: req.user._id,
    messages: [{ role: 'ai', text: started.reply }],
  });
  sendSuccess(res, { status: 201, message: 'Conversation started.', data: { conversation } });
}

// POST /api/v1/chat/conversations/:id/messages   { text }
export async function sendMessage(req, res) {
  const conversation = await ChatConversation.findById(req.params.id);
  if (!conversation) throw new ApiError(404, 'Conversation not found.', { code: 'NOT_FOUND' });
  if (conversation.status !== 'active') throw new ApiError(409, 'This conversation has ended. Start a new one.', { code: 'ENDED' });
  if (conversation.source === 'website') {
    throw new ApiError(409, 'This conversation belongs to a website visitor. Staff can read it but not type into it.', { code: 'WEBSITE_CONVERSATION' });
  }

  const text = req.body.text.trim();
  const patientMessage = { role: 'patient', text, sentBy: req.user._id, at: new Date() };

  let reply;
  try {
    reply = await agent.chatMessage(conversation.pythonCallId, conversation.phone, text);
  } catch (err) {
    // Keep what staff typed, note that it was not delivered, and report the real error.
    conversation.messages.push(patientMessage, { role: 'system', text: `Not delivered – ${err.message}` });
    conversation.lastMessageAt = new Date();
    await conversation.save();
    throw asAgentApiError(err);
  }

  const aiMessage = { role: 'ai', text: reply.reply, at: new Date(), urgency: reply.urgency, verified: reply.verified, action: reply.action };
  conversation.messages.push(patientMessage, aiMessage);
  if (reply.urgency && (URGENCY_RANK[reply.urgency] || 0) > (URGENCY_RANK[conversation.urgency] || 0)) conversation.urgency = reply.urgency;
  if (reply.action === 'transfer' || reply.urgency === 'emergency') conversation.needsAttention = true;
  conversation.lastMessageAt = new Date();
  await conversation.save();

  sendSuccess(res, { status: 201, data: { messages: [patientMessage, aiMessage], urgency: conversation.urgency, needsAttention: conversation.needsAttention } });
}

// POST /api/v1/chat/conversations/:id/end – the AI service saves its summary (and alerts the doctor if needed).
export async function endConversation(req, res) {
  const conversation = await ChatConversation.findById(req.params.id);
  if (!conversation) throw new ApiError(404, 'Conversation not found.', { code: 'NOT_FOUND' });
  if (conversation.status === 'ended') return sendSuccess(res, { message: 'Already ended.', data: { conversation } });

  let summary = null;
  let note = '';
  try {
    summary = await agent.chatEnd(conversation.pythonCallId);
  } catch (err) {
    note = ` The AI service could not save a summary: ${err.message}`;
  }
  conversation.status = 'ended';
  conversation.summary = summary || undefined;
  conversation.endedAt = new Date();
  conversation.endedBy = req.user._id;
  conversation.messages.push({ role: 'system', text: summary ? 'Conversation ended. Summary saved by the AI service.' : `Conversation ended.${note}` });
  await conversation.save();
  sendSuccess(res, { message: `Conversation ended.${note}`, data: { conversation } });
}

// PATCH /api/v1/chat/conversations/:id/attention   { needsAttention: false } – staff acknowledge an alert.
export async function acknowledgeAttention(req, res) {
  const conversation = await ChatConversation.findByIdAndUpdate(req.params.id, { needsAttention: Boolean(req.body.needsAttention) }, { new: true }).select('needsAttention');
  if (!conversation) throw new ApiError(404, 'Conversation not found.', { code: 'NOT_FOUND' });
  sendSuccess(res, { message: conversation.needsAttention ? 'Marked for attention.' : 'Alert acknowledged.', data: { conversation } });
}
