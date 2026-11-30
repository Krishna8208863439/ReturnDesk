import { RequestStatus } from '@prisma/client';
import { InvalidStatusTransitionError } from '../errors/domain';

/**
 * Single source of truth for valid status transitions.
 * 
 * Valid transitions:
 * - OPEN → IN_REVIEW
 * - IN_REVIEW → APPROVED
 * - IN_REVIEW → REJECTED
 * - APPROVED → COMPLETED
 * 
 * REJECTED and COMPLETED are final states (no transitions allowed).
 */
export const VALID_TRANSITIONS: Record<RequestStatus, RequestStatus[]> = {
  OPEN: ['IN_REVIEW'],
  IN_REVIEW: ['APPROVED', 'REJECTED'],
  APPROVED: ['COMPLETED'],
  REJECTED: [],
  COMPLETED: [],
};

/**
 * Check if a status transition is valid.
 */
export function isValidTransition(from: RequestStatus, to: RequestStatus): boolean {
  return VALID_TRANSITIONS[from].includes(to);
}

/**
 * Validate a status transition. Throws if invalid.
 */
export function validateTransition(from: RequestStatus, to: RequestStatus): void {
  if (from === to) {
    throw new InvalidStatusTransitionError(`Request is already in ${to} status`);
  }

  if (!isValidTransition(from, to)) {
    const allowed = VALID_TRANSITIONS[from];
    if (allowed.length === 0) {
      throw new InvalidStatusTransitionError(
        `Cannot transition from ${from} (final state)`
      );
    }
    throw new InvalidStatusTransitionError(
      `Cannot transition from ${from} to ${to}. Allowed: ${allowed.join(', ')}`
    );
  }
}

/**
 * Check if a status is a final state (no outgoing transitions).
 */
export function isFinalStatus(status: RequestStatus): boolean {
  return VALID_TRANSITIONS[status].length === 0;
}

/**
 * Check if editing is allowed for this status.
 * Edit allowed only for OPEN and IN_REVIEW.
 */
export function isEditable(status: RequestStatus): boolean {
  return status === 'OPEN' || status === 'IN_REVIEW';
}

/**
 * Check if removal (soft delete) is allowed for this status.
 * Removal allowed only for OPEN and REJECTED.
 */
export function isRemovable(status: RequestStatus): boolean {
  return status === 'OPEN' || status === 'REJECTED';
}
