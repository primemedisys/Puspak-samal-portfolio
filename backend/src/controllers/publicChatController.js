import crypto from 'node:crypto';
import ChatConversation from '../models/ChatConversation.js';
import { ApiError, sendSuccess } from '../utils/apiResponse.js';
import { normalizePhone } from '../utils/phone.js';
import * as agent from '../services/pythonAgentService.js';

// Website chat widget → the existing Python AI assistant (/chat/start, /chat/message, /chat/end).
// Every reply comes from the AI service; nothing is generated here. The visitor holds a random token
// (only its hash is stored), so one visitor cannot read or write another visitor's conversation.
// Conversations appear in the staff Live Chat as "Website".

const URGENCY_RANK = { routine: 1, urgent: 2, emergency: 3 };
const MAX_AGE_MS = 2 * 60 * 60 * 1000; // a website chat stays open for 2 hours
const MAX_MESSAGES = 80;

const hash = (token) => crypto.createHash('sha256').update(token).digest('hex');
const asApiError = (err) => new ApiError(err.status || 502, err.message, { code: err.code || 'AI_SERVICE_ERROR' });
const UNAVAILABLE = 'The AI assistant is not available right now. Please call or WhatsApp the clinic.';

async function loadForVisitor(req) {
  const token = req.get('X-Chat-Token') || '';
  const conversation = await ChatConversation.findOne({ _id: req.params.id, source: 'website' }).select('+visitorTokenHash');
  const expected = conversation?.visitorTokenHash;
  const ok = expected && token.length >= 32 && crypto.timingSafeEqual(Buffer.from(hash(token)), Buffer.from(expected));
  // Same answer for "no such chat" and "wrong token".
  if (!ok) throw new ApiError(404, 'This chat is no longer available. Please start a new one.', { code: 'NOT_FOUND' });
  return conversation;
}

// GET /api/v1/public-chat/status
export async function chatStatus(_req, res) {
  let available = false;
  if (agent.isConfigured()) {
    const caps = await agent.getCapabilities();
    // Unknown capabilities (no /openapi.json) → try; unreachable service → not available.
    available = caps.known ? Boolean(caps.chat) : caps.reason === 'no_openapi';
  }
  res.set('Cache-Control', 'no-store');
  sendSuccess(res, { data: { available } });
}

// POST /api/v1/public-chat   { name, phone, consent }
export async function startChat(req, res) {
  if (req.body.website) throw new ApiError(422, 'Please try again.', { code: 'VALIDATION_ERROR' }); // honeypot
  const phone = normalizePhone(req.body.phone);
  let started;
  try {
    started = await agent.chatStart(phone);
  } catch (err) {
    if (err.code === 'AI_SERVICE_NOT_CONFIGURED' || err.code === 'AI_ENDPOINT_MISSING') {
      throw new ApiError(503, UNAVAILABLE, { code: 'AI_UNAVAILABLE' });
    }
    throw asApiError(err);
  }
  const token = crypto.randomBytes(32).toString('base64url');
  const conversation = await ChatConversation.create({
    patientName: req.body.name.trim(),
    phone,
    pythonCallId: started.callId,
    source: 'website',
    visitorTokenHash: hash(token),
    messages: [{ role: 'ai', text: started.reply }],
  });
  sendSuccess(res, { status: 201, data: { id: conversation.id, token, reply: started.reply } });
}

// POST /api/v1/public-chat/:id/messages   { text }   header X-Chat-Token
export async function sendChatMessage(req, res) {
  const conversation = await loadForVisitor(req);
  if (conversation.status !== 'active' || Date.now() - conversation.createdAt.getTime() > MAX_AGE_MS) {
    throw new ApiError(409, 'This chat has ended. Please start a new one.', { code: 'ENDED' });
  }
  if (conversation.messages.length >= MAX_MESSAGES) {
    throw new ApiError(409, 'This chat is very long. Please start a new one or call the clinic.', { code: 'TOO_LONG' });
  }

  const text = req.body.text.trim();
  const patientMessage = { role: 'patient', text, at: new Date() };
  let reply;
  try {
    reply = await agent.chatMessage(conversation.pythonCallId, conversation.phone, text);
  } catch (err) {
    conversation.messages.push(patientMessage, { role: 'system', text: `Not delivered – ${err.message}` });
    conversation.lastMessageAt = new Date();
    await conversation.save();
    throw asApiError(err);
  }
  conversation.messages.push(patientMessage, { role: 'ai', text: reply.reply, at: new Date(), urgency: reply.urgency, verified: reply.verified, action: reply.action });
  if (reply.urgency && (URGENCY_RANK[reply.urgency] || 0) > (URGENCY_RANK[conversation.urgency] || 0)) conversation.urgency = reply.urgency;
  if (reply.action === 'transfer' || reply.urgency === 'emergency') conversation.needsAttention = true;
  conversation.lastMessageAt = new Date();
  await conversation.save();
  sendSuccess(res, { status: 201, data: { reply: reply.reply, urgency: reply.urgency || null, action: reply.action || null } });
}

// POST /api/v1/public-chat/:id/end   header X-Chat-Token
export async function endChat(req, res) {
  const conversation = await loadForVisitor(req);
  if (conversation.status === 'ended') return sendSuccess(res, { message: 'Chat ended.' });
  let summary = null;
  try {
    summary = await agent.chatEnd(conversation.pythonCallId);
  } catch {
    // The chat still ends; staff see the note in Live Chat.
  }
  conversation.status = 'ended';
  conversation.summary = summary || undefined;
  conversation.endedAt = new Date();
  conversation.messages.push({ role: 'system', text: summary ? 'Visitor ended the chat. Summary saved by the AI service.' : 'Visitor ended the chat.' });
  await conversation.save();
  sendSuccess(res, { message: 'Chat ended.' });
}
