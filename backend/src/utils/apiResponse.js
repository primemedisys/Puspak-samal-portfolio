// One response shape for the whole API:
//   success: { success: true, message, data }
//   failure: { success: false, message, code?, details? }

export class ApiError extends Error {
  constructor(status, message, { code, details } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const sendSuccess = (res, { status = 200, message = 'OK', data = null } = {}) =>
  res.status(status).json({ success: true, message, data });
