import User from '../models/User.js';
import { ApiError, sendSuccess } from '../utils/apiResponse.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/v1/users?status=pending&search=&page=1&limit=20   (admin only)
// Lists receptionist accounts and returns a count per status (for the "pending approvals" badge).
export async function listStaff(req, res) {
  const { status, search } = req.query;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));

  const filter = { role: 'receptionist' };
  if (status) filter.status = status;
  if (search) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }

  const [items, total, counts] = await Promise.all([
    User.find(filter).sort({ status: 1, createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('approvedBy', 'name'),
    User.countDocuments(filter),
    User.aggregate([{ $match: { role: 'receptionist' } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);

  sendSuccess(res, {
    data: {
      items,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
      counts: Object.fromEntries(counts.map((c) => [c._id, c.count])),
    },
  });
}

// PATCH /api/v1/users/:id/status   { status: active | rejected | disabled, reason? }   (admin only)
export async function updateStaffStatus(req, res) {
  const { status, reason } = req.body;
  const user = await User.findById(req.params.id);

  if (!user) throw new ApiError(404, 'Staff account not found.', { code: 'NOT_FOUND' });
  if (user.role !== 'receptionist') {
    throw new ApiError(403, 'Only receptionist accounts can be approved or disabled here.', { code: 'FORBIDDEN' });
  }
  if (user.status === status) {
    return sendSuccess(res, { message: 'No change.', data: { user } });
  }

  user.status = status;
  user.statusReason = reason || undefined;
  if (status === 'active') {
    user.approvedBy = req.user._id;
    user.approvedAt = new Date();
  } else {
    user.tokenVersion += 1; // signs the receptionist out everywhere
  }
  await user.save();

  const messages = {
    active: `${user.name} can now access the reception dashboard.`,
    rejected: `${user.name}'s registration was rejected.`,
    disabled: `${user.name}'s access has been disabled.`,
  };
  sendSuccess(res, { message: messages[status], data: { user: await user.populate('approvedBy', 'name') } });
}
