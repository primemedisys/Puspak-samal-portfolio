import KnowledgeBase from '../models/KnowledgeBase.js';
import { ApiError, sendSuccess } from '../utils/apiResponse.js';
import { escapeRegex, getPagination, paginationMeta } from '../utils/pagination.js';
import * as agent from '../services/pythonAgentService.js';

// AI knowledge records (admin only). Stored in MongoDB and sent to the Python AI service on request.
// An entry is "synced" only after the Python service confirms it.

// GET /api/v1/ai/knowledge?search=&category=&status=
export async function listKnowledge(req, res) {
  const { search, category, status } = req.query;
  const filter = {};
  if (category) filter.category = category;
  if (status) filter.status = status;
  if (search) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ topic: rx }, { question: rx }, { answer: rx }];
  }
  const pg = getPagination(req.query, { defaultLimit: 50 });
  const [items, total, categories, caps] = await Promise.all([
    KnowledgeBase.find(filter).sort({ topic: 1, createdAt: 1 }).skip(pg.skip).limit(pg.limit).populate('updatedBy', 'name'),
    KnowledgeBase.countDocuments(filter),
    KnowledgeBase.distinct('category'),
    agent.getCapabilities(),
  ]);
  sendSuccess(res, {
    data: {
      items,
      pagination: paginationMeta(pg, total),
      categories: categories.filter(Boolean).sort(),
      // Lets the page explain why "Send to AI" is unavailable.
      sync: { configured: agent.isConfigured(), supported: caps.known ? caps.knowledge : null },
    },
  });
}

// POST /api/v1/ai/knowledge
export async function createKnowledge(req, res) {
  const { topic, category, question, answer } = req.body;
  const item = await KnowledgeBase.create({ topic, category, question, answer, createdBy: req.user._id, updatedBy: req.user._id });
  sendSuccess(res, { status: 201, message: 'Knowledge entry saved as a draft.', data: { item } });
}

// PUT /api/v1/ai/knowledge/:id – edited content goes back to draft until it is sent again.
export async function updateKnowledge(req, res) {
  const item = await KnowledgeBase.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Knowledge entry not found.', { code: 'NOT_FOUND' });
  const fields = ['topic', 'category', 'question', 'answer'].filter((f) => req.body[f] !== undefined);
  const changed = fields.some((f) => req.body[f] !== item[f]);
  fields.forEach((f) => item.set(f, req.body[f]));
  if (changed) {
    item.status = 'draft';
    item.syncError = undefined;
  }
  item.updatedBy = req.user._id;
  await item.save();
  sendSuccess(res, { message: changed ? 'Knowledge entry updated. Send it to the AI again to apply the change.' : 'No changes.', data: { item } });
}

/** Sends one entry; records the real outcome on the entry. */
async function syncOne(item) {
  item.status = 'submitted';
  item.syncError = undefined;
  await item.save();
  try {
    const result = await agent.upsertKnowledge(item);
    item.status = result.status === 'synced' ? 'synced' : 'submitted';
    item.pythonRef = result.ref;
    item.lastSyncedAt = new Date();
  } catch (err) {
    item.status = 'failed';
    item.syncError = err.message;
  }
  await item.save();
  return item;
}

// POST /api/v1/ai/knowledge/:id/sync
export async function syncKnowledgeItem(req, res) {
  const item = await KnowledgeBase.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Knowledge entry not found.', { code: 'NOT_FOUND' });
  await syncOne(item);
  if (item.status === 'failed') throw new ApiError(502, `Not sent: ${item.syncError}`, { code: 'SYNC_FAILED', details: { item } });
  sendSuccess(res, {
    message: item.status === 'synced' ? 'Sent to the AI agent and confirmed.' : 'Sent to the AI agent; waiting for confirmation.',
    data: { item },
  });
}

// POST /api/v1/ai/knowledge/sync – sends every draft / failed entry (up to 100 per request).
export async function syncAllKnowledge(_req, res) {
  if (!agent.isConfigured()) {
    throw new ApiError(503, 'The AI service is not connected yet (PYTHON_AGENT_URL is not set). Nothing was sent.', { code: 'AI_SERVICE_NOT_CONFIGURED' });
  }
  const caps = await agent.getCapabilities();
  if (caps.known && !caps.knowledge) {
    throw new ApiError(501, 'The AI service does not support knowledge updates yet (endpoint not available). Nothing was sent.', { code: 'AI_ENDPOINT_MISSING' });
  }
  const pending = await KnowledgeBase.find({ status: { $in: ['draft', 'failed'] } }).limit(100);
  const counts = { synced: 0, submitted: 0, failed: 0 };
  for (const item of pending) {
    await syncOne(item);
    counts[item.status]++;
  }
  sendSuccess(res, {
    message: pending.length
      ? `${counts.synced + counts.submitted} of ${pending.length} entries sent${counts.failed ? `, ${counts.failed} failed` : ''}.`
      : 'Nothing to send – all entries are already with the AI agent.',
    data: { total: pending.length, ...counts },
  });
}

// DELETE /api/v1/ai/knowledge/:id?force=true
// If the entry was sent to the AI service it is removed there first; if that fails, nothing is deleted
// unless force=true (then it is removed here only, and the response says so).
export async function deleteKnowledge(req, res) {
  const item = await KnowledgeBase.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Knowledge entry not found.', { code: 'NOT_FOUND' });

  let note = '';
  if (item.pythonRef) {
    try {
      await agent.deleteKnowledge(item.pythonRef);
    } catch (err) {
      if (req.query.force !== 'true') {
        throw new ApiError(502, `This entry is in the AI agent and could not be removed there: ${err.message} Nothing was deleted.`, { code: 'AI_DELETE_FAILED' });
      }
      note = ' It may still exist in the AI agent – remove it there too.';
    }
  }
  await item.deleteOne();
  sendSuccess(res, { message: `Knowledge entry deleted.${note}` });
}
