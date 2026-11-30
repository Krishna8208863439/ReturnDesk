import {
  isValidTransition,
  validateTransition,
  validateApprovalRequirements,
  isEditable,
  isRemovable,
  isFinalStatus,
} from '../../lib/services/statusTransition';
import { RequestStatus, Resolution } from '@prisma/client';
import { InvalidTransitionError, ValidationError } from '../../lib/errors/AppError';

describe('Status Transition Service', () => {
  describe('isValidTransition', () => {
    it('should allow OPEN to IN_REVIEW', () => {
      expect(isValidTransition('OPEN', 'IN_REVIEW')).toBe(true);
    });

    it('should allow IN_REVIEW to APPROVED', () => {
      expect(isValidTransition('IN_REVIEW', 'APPROVED')).toBe(true);
    });

    it('should allow IN_REVIEW to REJECTED', () => {
      expect(isValidTransition('IN_REVIEW', 'REJECTED')).toBe(true);
    });

    it('should allow APPROVED to COMPLETED', () => {
      expect(isValidTransition('APPROVED', 'COMPLETED')).toBe(true);
    });

    it('should not allow OPEN to COMPLETED', () => {
      expect(isValidTransition('OPEN', 'COMPLETED')).toBe(false);
    });

    it('should not allow REJECTED to any status', () => {
      expect(isValidTransition('REJECTED', 'OPEN')).toBe(false);
      expect(isValidTransition('REJECTED', 'IN_REVIEW')).toBe(false);
      expect(isValidTransition('REJECTED', 'APPROVED')).toBe(false);
      expect(isValidTransition('REJECTED', 'COMPLETED')).toBe(false);
    });

    it('should not allow COMPLETED to any status', () => {
      expect(isValidTransition('COMPLETED', 'OPEN')).toBe(false);
      expect(isValidTransition('COMPLETED', 'IN_REVIEW')).toBe(false);
      expect(isValidTransition('COMPLETED', 'APPROVED')).toBe(false);
      expect(isValidTransition('COMPLETED', 'REJECTED')).toBe(false);
    });
  });

  describe('validateTransition', () => {
    it('should not throw for valid transitions', () => {
      expect(() => validateTransition('OPEN', 'IN_REVIEW')).not.toThrow();
      expect(() => validateTransition('IN_REVIEW', 'APPROVED')).not.toThrow();
      expect(() => validateTransition('IN_REVIEW', 'REJECTED')).not.toThrow();
      expect(() => validateTransition('APPROVED', 'COMPLETED')).not.toThrow();
    });

    it('should throw InvalidTransitionError for invalid transitions', () => {
      expect(() => validateTransition('OPEN', 'COMPLETED')).toThrow(InvalidTransitionError);
      expect(() => validateTransition('REJECTED', 'OPEN')).toThrow(InvalidTransitionError);
      expect(() => validateTransition('COMPLETED', 'APPROVED')).toThrow(InvalidTransitionError);
    });

    it('should throw ValidationError for same status', () => {
      expect(() => validateTransition('OPEN', 'OPEN')).toThrow(ValidationError);
      expect(() => validateTransition('APPROVED', 'APPROVED')).toThrow(ValidationError);
    });
  });

  describe('validateApprovalRequirements', () => {
    it('should require resolution', () => {
      expect(() => validateApprovalRequirements(null, null)).toThrow(ValidationError);
      expect(() => validateApprovalRequirements(undefined, null)).toThrow(ValidationError);
    });

    it('should require positive refund amount for REFUND resolution', () => {
      expect(() => validateApprovalRequirements('REFUND', null)).toThrow(ValidationError);
      expect(() => validateApprovalRequirements('REFUND', 0)).toThrow(ValidationError);
      expect(() => validateApprovalRequirements('REFUND', -10)).toThrow(ValidationError);
    });

    it('should accept positive refund amount for REFUND resolution', () => {
      expect(() => validateApprovalRequirements('REFUND', 50.00)).not.toThrow();
      expect(() => validateApprovalRequirements('REFUND', 0.01)).not.toThrow();
    });

    it('should not allow refund amount for REPLACEMENT', () => {
      expect(() => validateApprovalRequirements('REPLACEMENT', 50.00)).toThrow(ValidationError);
    });

    it('should not allow refund amount for STORE_CREDIT', () => {
      expect(() => validateApprovalRequirements('STORE_CREDIT', 50.00)).toThrow(ValidationError);
    });

    it('should accept null refund amount for REPLACEMENT', () => {
      expect(() => validateApprovalRequirements('REPLACEMENT', null)).not.toThrow();
    });

    it('should accept null refund amount for STORE_CREDIT', () => {
      expect(() => validateApprovalRequirements('STORE_CREDIT', null)).not.toThrow();
    });
  });

  describe('isEditable', () => {
    it('should return true for OPEN status', () => {
      expect(isEditable('OPEN')).toBe(true);
    });

    it('should return true for IN_REVIEW status', () => {
      expect(isEditable('IN_REVIEW')).toBe(true);
    });

    it('should return false for APPROVED status', () => {
      expect(isEditable('APPROVED')).toBe(false);
    });

    it('should return false for REJECTED status', () => {
      expect(isEditable('REJECTED')).toBe(false);
    });

    it('should return false for COMPLETED status', () => {
      expect(isEditable('COMPLETED')).toBe(false);
    });
  });

  describe('isRemovable', () => {
    it('should return true for OPEN status', () => {
      expect(isRemovable('OPEN')).toBe(true);
    });

    it('should return true for REJECTED status', () => {
      expect(isRemovable('REJECTED')).toBe(true);
    });

    it('should return false for IN_REVIEW status', () => {
      expect(isRemovable('IN_REVIEW')).toBe(false);
    });

    it('should return false for APPROVED status', () => {
      expect(isRemovable('APPROVED')).toBe(false);
    });

    it('should return false for COMPLETED status', () => {
      expect(isRemovable('COMPLETED')).toBe(false);
    });
  });

  describe('isFinalStatus', () => {
    it('should return true for REJECTED', () => {
      expect(isFinalStatus('REJECTED')).toBe(true);
    });

    it('should return true for COMPLETED', () => {
      expect(isFinalStatus('COMPLETED')).toBe(true);
    });

    it('should return false for OPEN', () => {
      expect(isFinalStatus('OPEN')).toBe(false);
    });

    it('should return false for IN_REVIEW', () => {
      expect(isFinalStatus('IN_REVIEW')).toBe(false);
    });

    it('should return false for APPROVED', () => {
      expect(isFinalStatus('APPROVED')).toBe(false);
    });
  });
});
