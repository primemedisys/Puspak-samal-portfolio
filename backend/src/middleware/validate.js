import { validationResult } from 'express-validator';
import { ApiError } from '../utils/apiResponse.js';

/** Runs express-validator chains and rejects the request with 422 and per-field messages. */
export const validate = (chains) => [
  ...chains,
  (req, _res, next) => {
    const result = validationResult(req);
    if (result.isEmpty()) return next();
    const details = result.array({ onlyFirstError: true }).map((e) => ({ field: e.path, message: e.msg }));
    throw new ApiError(422, details[0].message, { code: 'VALIDATION_ERROR', details });
  },
];
