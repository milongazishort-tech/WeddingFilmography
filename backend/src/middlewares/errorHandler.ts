import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';
import { logger } from '../utils/logger.js';

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'An unexpected error occurred.';
  let details = err.details || undefined;

  // 1. Zod Schema Validation Errors
  if (err instanceof ZodError) {
    statusCode = 422;
    code = 'VALIDATION_ERROR';
    message = 'The submitted payload contains validation errors.';
    details = err.issues.map((e) => ({
      field: e.path.join('.'),
      message: e.message
    }));
  }

  // 2. Mongoose Validation Error
  if (err.name === 'ValidationError' && err.errors) {
    statusCode = 422;
    code = 'VALIDATION_ERROR';
    message = 'The submitted payload contains validation errors.';
    details = Object.values(err.errors).map((e: any) => ({
      field: e.path,
      message: e.message
    }));
  }

  // 3. Mongoose Duplicate Key Error (E11000)
  if (err.name === 'MongoServerError' && err.code === 11000) {
    statusCode = 409;
    code = 'CONFLICT';
    const duplicateField = Object.keys(err.keyValue || {})[0] || 'field';
    message = `A record with this ${duplicateField} already exists.`;
    details = [{ field: duplicateField, message: `${duplicateField} must be unique.` }];
  }

  // 3. Mongoose Cast Error (Invalid ObjectId)
  if (err.name === 'CastError') {
    statusCode = 400;
    code = 'BAD_REQUEST';
    message = `Invalid format for resource identifier: ${err.value}`;
  }

  // 4. JWT Verification & Expiry Errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    code = 'UNAUTHORIZED';
    message = 'Authentication token is invalid.';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'TOKEN_EXPIRED';
    message = 'Authentication token has expired. Please re-authenticate.';
  }

  // 5. Logging
  if (statusCode >= 500) {
    logger.error('Unhandled Server Exception', {
      error: err.stack,
      path: req.originalUrl,
      method: req.method,
      ip: req.ip,
      requestId: req.headers['x-request-id']
    });
  } else {
    logger.warn('Client Operational Warning', {
      statusCode,
      code,
      message,
      path: req.originalUrl,
      method: req.method
    });
  }

  // 6. Response Envelope
  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      ...(details && { details }),
      timestamp: new Date().toISOString(),
      path: req.originalUrl,
      request_id: (req.headers['x-request-id'] as string) || undefined,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    }
  });
};
