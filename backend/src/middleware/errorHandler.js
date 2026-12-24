import mongoose from 'mongoose';
import { ApiError } from '../utils/apiResponse.js';
import { env } from '../config/env.js';

export function notFound(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`, { code: 'NOT_FOUND' }));
}

// Central error handler. Never echoes request bodies (they may contain patient data)
// and never sends stack traces to the client.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  let error = err;

  if (err?.type === 'entity.parse.failed') {
    error = new ApiError(400, 'The request body is not valid JSON.', { code: 'BAD_JSON' });
  } else if (err?.type === 'entity.too.large') {
    error = new ApiError(413, 'The request is too large.', { code: 'TOO_LARGE' });
  } else if (err?.name === 'MulterError') {
    error = new ApiError(err.code === 'LIMIT_FILE_SIZE' ? 413 : 422, err.code === 'LIMIT_FILE_SIZE' ? `The file is too large (maximum ${req.uploadLimitLabel || '2 MB'}).` : 'Invalid upload.', { code: 'BAD_FILE' });
  } else if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    error = new ApiError(422, details[0]?.message || 'Invalid data.', { code: 'VALIDATION_ERROR', details });
  } else if (err instanceof mongoose.Error.CastError) {
    error = new ApiError(400, `Invalid ${err.path}.`, { code: 'INVALID_ID' });
  } else if (err?.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'value';
    const account = ['email', 'phone'].includes(field);
    error = new ApiError(409, account ? `An account with this ${field} already exists.` : `This ${field} is already in use.`, { code: 'DUPLICATE', details: [{ field }] });
  } else if (!(err instanceof ApiError)) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
    error = new ApiError(500, 'Something went wrong on the server. Please try again.', { code: 'SERVER_ERROR' });
  }

  if (error.status >= 500 && err instanceof ApiError) console.error(`[${req.method} ${req.originalUrl}]`, err.message);

  res.status(error.status).json({
    success: false,
    message: error.message,
    ...(error.code && { code: error.code }),
    ...(error.details && { details: error.details }),
    ...(!env.isProd && error.status >= 500 && err?.message && { debug: err.message }),
  });
}
