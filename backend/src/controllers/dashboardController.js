import Patient from '../models/Patient.js';
import FollowUp from '../models/FollowUp.js';
import Call, { CALL_STATUSES } from '../models/Call.js';
import Enquiry from '../models/Enquiry.js';
import User from '../models/User.js';
import ChatConversation from '../models/ChatConversation.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { addDays, istDateString, istDayRange } from '../utils/dates.js';

// Counts per IST calendar day for a date field, returned for every day in the range (zeros included).
async function dailySeries(Model, dateField, match, start, days, extraGroup = {}) {
  const rows = await Model.aggregate([
    { $match: { ...match, [dateField]: { $gte: start, $lt: addDays(start, days) } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: `$${dateField}`, timezone: '+05:30' } },
        count: { $sum: 1 },
        ...extraGroup,
      },
    },
  ]);
  const byDay = new Map(rows.map((r) => [r._id, r]));
  return Array.from({ length: days }, (_, i) => {
    const date = istDateString(addDays(start, i));
    const { _id, ...rest } = byDay.get(date) || { count: 0 };
    return { date, ...Object.fromEntries(Object.keys(extraGroup).map((k) => [k, 0])), ...rest };
  });
}
import { isConfigured } from '../services/pythonAgentService.js';

const callStats = async (match) => {
  const rows = await Call.aggregate([
    { $match: match },
    { $group: { _id: '$status', count: { $sum: 1 }, duration: { $sum: { $ifNull: ['$durationSec', 0] } } } },
  ]);
  const byStatus = Object.fromEntries(CALL_STATUSES.map((s) => [s, rows.find((r) => r._id === s)?.count || 0]));
  return {
    total: rows.reduce((a, r) => a + r.count, 0),
    ...byStatus,
    totalDurationSec: rows.reduce((a, r) => a + r.duration, 0),
  };
};

// GET /api/v1/dashboard/stats – every number comes from the database; empty database → zeros.
export async function getStats(req, res) {
  const today = istDayRange();
  const active = { archivedAt: { $exists: false } };
  const activePatientIds = await Patient.find(active).distinct('_id');
  const pendingFollowUp = { status: 'pending', patient: { $in: activePatientIds } };

  const [followUpsNext7Days, callsLast7Days] = await Promise.all([
    dailySeries(FollowUp, 'dueDate', pendingFollowUp, today.start, 7),
    dailySeries(Call, 'createdAt', {}, addDays(today.start, -6), 7, {
      completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
      failed: { $sum: { $cond: [{ $in: ['$status', ['failed', 'no_answer']] }, 1, 0] } },
    }),
  ]);

  const [totalPatients, newPatientsToday, followUpsToday, followUpsOverdue, callsToday, callsAllTime, recentPatients, recentCalls, newEnquiries, pendingStaff] =
    await Promise.all([
      Patient.countDocuments(active),
      Patient.countDocuments({ ...active, createdAt: { $gte: today.start, $lt: today.end } }),
      FollowUp.countDocuments({ ...pendingFollowUp, dueDate: { $gte: today.start, $lt: today.end } }),
      FollowUp.countDocuments({ ...pendingFollowUp, dueDate: { $lt: today.start } }),
      callStats({ createdAt: { $gte: today.start, $lt: today.end } }),
      callStats({}),
      Patient.find(active).sort({ updatedAt: -1 }).limit(6).select('name patientCode phone category lastCallStatus nextFollowUpDate updatedAt createdAt').populate('category', 'name'),
      Call.find().sort({ createdAt: -1 }).limit(6).select('patientName patientPhone status purpose durationSec createdAt'),
      Enquiry.countDocuments({ status: 'new' }),
      req.user.role === 'admin' ? User.countDocuments({ role: 'receptionist', status: 'pending' }) : null,
    ]);
  const chatAttention = await ChatConversation.countDocuments({ needsAttention: true });

  sendSuccess(res, {
    data: {
      patients: { total: totalPatients, newToday: newPatientsToday },
      followUps: { today: followUpsToday, overdue: followUpsOverdue, next7Days: followUpsNext7Days },
      calls: { today: callsToday, allTime: callsAllTime, last7Days: callsLast7Days },
      recentPatients,
      recentCalls,
      enquiries: { new: newEnquiries },
      chat: { needsAttention: chatAttention },
      ...(pendingStaff !== null && { staff: { pending: pendingStaff } }),
      aiAgent: { configured: isConfigured() },
      generatedAt: new Date(),
    },
  });
}
