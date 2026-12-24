import FollowUp from '../models/FollowUp.js';
import Patient from '../models/Patient.js';

/** Keeps Patient.nextFollowUpDate equal to the earliest pending follow-up (used for filtering and sorting). */
export async function syncNextFollowUp(patientId) {
  const next = await FollowUp.findOne({ patient: patientId, status: 'pending' }).sort({ dueDate: 1 }).select('dueDate').lean();
  await Patient.updateOne(
    { _id: patientId },
    next ? { $set: { nextFollowUpDate: next.dueDate } } : { $unset: { nextFollowUpDate: 1 } }
  );
}

/**
 * Sets a patient's next follow-up date from the patient form:
 * moves the earliest pending follow-up to the new date, or creates one.
 */
export async function setNextFollowUp(patientId, dueDate, userId) {
  const pending = await FollowUp.findOne({ patient: patientId, status: 'pending' }).sort({ dueDate: 1 });
  if (pending) {
    pending.dueDate = dueDate;
    await pending.save();
  } else {
    await FollowUp.create({ patient: patientId, dueDate, type: 'call', createdBy: userId });
  }
  await syncNextFollowUp(patientId);
}
