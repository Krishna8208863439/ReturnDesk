export class DomainError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly statusCode: number
  ) {
    super(message);
    this.name = 'DomainError';
  }
}

export class ValidationError extends DomainError {
  constructor(message: string) {
    super('VALIDATION_ERROR', message, 400);
  }
}

export class NotFoundError extends DomainError {
  constructor(message: string = 'Resource not found') {
    super('NOT_FOUND', message, 404);
  }
}

export class DuplicateLiveRequestError extends DomainError {
  constructor(message: string) {
    super('DUPLICATE_LIVE_REQUEST', message, 409);
  }
}

export class RequestLockedError extends DomainError {
  constructor(message: string) {
    super('REQUEST_LOCKED', message, 409);
  }
}

export class InvalidStatusTransitionError extends DomainError {
  constructor(message: string) {
    super('INVALID_STATUS_TRANSITION', message, 400);
  }
}

export class NotRemovableError extends DomainError {
  constructor(message: string) {
    super('NOT_REMOVABLE', message, 409);
  }
}

export class ConcurrencyError extends DomainError {
  constructor(message: string = 'The request was modified by another user') {
    super('CONCURRENCY_ERROR', message, 409);
  }
}
