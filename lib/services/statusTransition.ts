import { RequestStatus, Resolution } from '@prisma/client';
import { InvalidTransitionError, ValidationError } from '@/lib/errors/AppError';

/**
 * Status transition rules
 * Valid transitions:
 * - OPEN -> IN_REVIEW
 * - IN_REVIEW -> APPROVED
 * - IN_REVIEW -> REJECTED
 * - APPROVED -> COMPLETED
 */
const VALID_TRANSITIONS: Record<RequestStatus, RequestStatus[]> = {
  OPEN: ['IN_REVIEW'],
  IN_REVIEW: ['APPROVED', 'REJECTED'],
  APPROVED: ['COMPLETED'],
  REJECTED: [],
  COMPLETED: [],
};

/**
 * Check if a status transition is valid
 */
export function isValidTransition(
  currentStatus: RequestStatus,
  newStatus: RequestStatus
): boolean {
  return VALID_TRANSITIONS[currentStatus].includes(newStatus);
}

/**
 * Validate a status transition and throw if invalid
 */
export function validateTransition(
  currentStatus: RequestStatus,
  newStatus: RequestStatus
): void {
  if (currentStatus === newStatus) {
    throw new ValidationError('Request is already in this status');
  }

  if (!isValidTransition(currentStatus, newStatus)) {
    throw new InvalidTransitionError(
      `Cannot transition from ${currentStatus} to ${newStatus}. Valid transitions from ${currentStatus}: ${VALID_TRANSITIONS[currentStatus].join(', ') || 'none (final state)'}`
    );
  }
}

/**
 * Validate approval requirements
 * - Must have a resolution
 * - If resolution is REFUND, must have a positive refund amount
 * - If resolution is REPLACEMENT or STORE_CREDIT, must not have a refund amount
 */
export function validateApprovalRequirements(
  resolution?: Resolution | null,
  refundAmount?: number | null
): void {
  if (!resolution) {
    throw new ValidationError('Resolution is required when approving a request');
  }

  if (resolution === 'REFUND') {
    if (!refundAmount || refundAmount <= 0) {
      throw new ValidationError('Refund amount must be greater than zero for refund resolution');
    }
  } else {
    // REPLACEMENT or STORE_CREDIT
    if (refundAmount) {
      throw new ValidationError(`Refund amount must not be set for ${resolution} resolution`);
    }
  }
}

/**
 * Get editable statuses
 */
export function getEditableStatuses(): RequestStatus[] {
  return ['OPEN', 'IN_REVIEW'];
}

/**
 * Check if a request is editable based on its status
 */
export function isEditable(status: RequestStatus): boolean {
  return getEditableStatuses().includes(status);
}

/**
 * Get removable statuses
 */
export function getRemovableStatuses(): RequestStatus[] {
  return ['OPEN', 'REJECTED'];
}

/**
 * Check if a request can be removed based on its status
 */
export function isRemovable(status: RequestStatus): boolean {
  return getRemovableStatuses().includes(status);
}

/**
 * Check if a status is final (cannot be transitioned from)
 */
export function isFinalStatus(status: RequestStatus): boolean {
  return VALID_TRANSITIONS[status].length === 0;
}
