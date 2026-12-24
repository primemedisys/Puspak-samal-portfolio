import Enquiry from '../models/Enquiry.js';
import Clinic from '../models/Clinic.js';
import { ApiError, sendSuccess } from '../utils/apiResponse.js';
import { normalizePhone } from '../utils/phone.js';

const THANK_YOU = 'Thank you. Your enquiry has been sent.';

// POST /api/v1/enquiries   (public)
export async function createEnquiry(req, res) {
  // Honeypot field: real visitors never fill it. Pretend success so bots learn nothing.
  if (req.body.website) return sendSuccess(res, { status: 201, message: THANK_YOU });

  const { name, phone, email, enquiryType, preferredContact, location, message, subject, preferredDate, preferredTime } = req.body;
  let clinic = null;
  if (req.body.clinic) {
    clinic = await Clinic.findOne({ _id: req.body.clinic, status: 'published' }).select('name');
    if (!clinic) throw new ApiError(422, 'Please choose one of the listed clinics.', { code: 'VALIDATION_ERROR', details: [{ field: 'clinic', message: 'Unknown clinic.' }] });
  }
  await Enquiry.create({
    clinic: clinic?._id,
    clinicName: clinic?.name,
    subject: subject || undefined,
    preferredDate: preferredDate || undefined,
    preferredTime: preferredTime || undefined,
    name,
    phone: normalizePhone(phone),
    email: email || undefined,
    enquiryType,
    preferredContact,
    location: location || '',
    message,
    consent: true,
  });

  sendSuccess(res, { status: 201, message: THANK_YOU });
}

// PATCH /api/v1/enquiries/:id   { status: new | contacted | closed }   (staff)
export async function updateEnquiryStatus(req, res) {
  const enquiry = await Enquiry.findByIdAndUpdate(
    req.params.id,
    { status: req.body.status, handledBy: req.user._id },
    { new: true, runValidators: true }
  ).populate('handledBy', 'name');
  if (!enquiry) throw new ApiError(404, 'Enquiry not found.', { code: 'NOT_FOUND' });
  const labels = { contacted: 'Enquiry marked as contacted.', closed: 'Enquiry closed.', new: 'Enquiry reopened.' };
  sendSuccess(res, { message: labels[req.body.status], data: { enquiry } });
}

// GET /api/v1/enquiries?status=new&page=1&limit=20   (staff)
export async function listEnquiries(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const filter = req.query.status ? { status: req.query.status } : {};

  const [items, total] = await Promise.all([
    Enquiry.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('handledBy', 'name'),
    Enquiry.countDocuments(filter),
  ]);
  sendSuccess(res, { data: { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 } } });
}
