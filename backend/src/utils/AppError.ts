export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly isOperational: boolean;
  public readonly details?: Array<{ field?: string; message: string }>;

  constructor(
    message: string,
    statusCode: number,
    code: string,
    details?: Array<{ field?: string; message: string }>
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(details: Array<{ field?: string; message: string }>) {
    super('The submitted payload contains validation errors.', 422, 'VALIDATION_ERROR', details);
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(`${resource} was not found.`, 404, 'NOT_FOUND');
  }
}

export class RoomLockedError extends AppError {
  constructor() {
    super('This photo room is locked. Further selections or changes are disabled.', 403, 'ROOM_LOCKED');
  }
}

export class RoomExpiredError extends AppError {
  constructor() {
    super('This photo room has expired. Please contact studio support for reactivation.', 410, 'ROOM_EXPIRED');
  }
}

export class SelectionLimitExceededError extends AppError {
  constructor(limit: number) {
    super(`You have already reached your selection limit of ${limit} photos.`, 400, 'SELECTION_LIMIT_EXCEEDED');
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required.') {
    super(message, 401, 'UNAUTHORIZED');
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Access forbidden.') {
    super(message, 403, 'FORBIDDEN');
  }
}

export class BadRequestError extends AppError {
  constructor(message = 'Invalid request.') {
    super(message, 400, 'BAD_REQUEST');
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409, 'CONFLICT');
  }
}
