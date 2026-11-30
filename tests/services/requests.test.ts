import { describe, it, expect } from 'vitest';
import {
  createRequest,
  updateRequest,
  transitionRequest,
  addNote,
  softDeleteRequest,
  getRequestById,
  listRequests,
} from '../../lib/services/requests';
import {
  DuplicateLiveRequestError,
  RequestLockedError,
  InvalidStatusTransitionError,
  NotRemovableError,
  ValidationError,
  NotFoundError,
} from '../../lib/errors/domain';

describe('Request Service', () => {
  describe('createRequest', () => {
    it('creates a request with generated reference', async () => {
      const input = {
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-001',
        itemName: 'Widget',
        itemSku: 'WID-001',
        quantity: 2,
        reason: 'DEFECTIVE' as const,
      };

      const request = await createRequest(input);

      expect(request.reference).toMatch(/^RD-\d{4}-\d{4}$/);
      expect(request.status).toBe('OPEN');
      expect(request.customerName).toBe(input.customerName);
      expect(request.deletedAt).toBeNull();
    });

    it('prevents duplicate live requests', async () => {
      const input = {
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-DUP',
        itemName: 'Widget',
        itemSku: 'WID-DUP',
        quantity: 1,
        reason: 'DEFECTIVE' as const,
      };

      await createRequest(input);

      await expect(createRequest(input)).rejects.toThrow(DuplicateLiveRequestError);
    });

    it('allows new request after previous is REJECTED', async () => {
      const input = {
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-SEQ',
        itemName: 'Widget',
        itemSku: 'WID-SEQ',
        quantity: 1,
        reason: 'DEFECTIVE' as const,
      };

      const first = await createRequest(input);
      await transitionRequest(first.id, { status: 'IN_REVIEW' });
      await transitionRequest(first.id, { status: 'REJECTED' });

      const second = await createRequest(input);
      expect(second.id).not.toBe(first.id);
    });

    it('allows new request after previous is COMPLETED', async () => {
      const input = {
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-CPL',
        itemName: 'Widget',
        itemSku: 'WID-CPL',
        quantity: 1,
        reason: 'DEFECTIVE' as const,
      };

      const first = await createRequest(input);
      await transitionRequest(first.id, { status: 'IN_REVIEW' });
      await transitionRequest(first.id, { status: 'APPROVED', resolution: 'REPLACEMENT' });
      await transitionRequest(first.id, { status: 'COMPLETED' });

      const second = await createRequest(input);
      expect(second.id).not.toBe(first.id);
    });
  });

  describe('updateRequest', () => {
    it('updates OPEN request', async () => {
      const request = await createRequest({
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-UPD',
        itemName: 'Widget',
        itemSku: 'WID-UPD',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      const updated = await updateRequest(request.id, {
        customerName: 'Jane Doe',
      });

      expect(updated.customerName).toBe('Jane Doe');
    });

    it('updates IN_REVIEW request', async () => {
      const request = await createRequest({
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-REV',
        itemName: 'Widget',
        itemSku: 'WID-REV',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      await transitionRequest(request.id, { status: 'IN_REVIEW' });

      const updated = await updateRequest(request.id, {
        customerName: 'Jane Doe',
      });

      expect(updated.customerName).toBe('Jane Doe');
    });

    it('refuses to update APPROVED request', async () => {
      const request = await createRequest({
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-APR',
        itemName: 'Widget',
        itemSku: 'WID-APR',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      await transitionRequest(request.id, { status: 'IN_REVIEW' });
      await transitionRequest(request.id, { status: 'APPROVED', resolution: 'REPLACEMENT' });

      await expect(updateRequest(request.id, { customerName: 'Jane Doe' }))
        .rejects.toThrow(RequestLockedError);
    });

    it('refuses to update REJECTED request', async () => {
      const request = await createRequest({
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-REJ',
        itemName: 'Widget',
        itemSku: 'WID-REJ',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      await transitionRequest(request.id, { status: 'IN_REVIEW' });
      await transitionRequest(request.id, { status: 'REJECTED' });

      await expect(updateRequest(request.id, { customerName: 'Jane Doe' }))
        .rejects.toThrow(RequestLockedError);
    });

    it('refuses to update COMPLETED request', async () => {
      const request = await createRequest({
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-CMP',
        itemName: 'Widget',
        itemSku: 'WID-CMP',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      await transitionRequest(request.id, { status: 'IN_REVIEW' });
      await transitionRequest(request.id, { status: 'APPROVED', resolution: 'REPLACEMENT' });
      await transitionRequest(request.id, { status: 'COMPLETED' });

      await expect(updateRequest(request.id, { customerName: 'Jane Doe' }))
        .rejects.toThrow(RequestLockedError);
    });
  });

  describe('transitionRequest - Valid Transitions', () => {
    it('allows OPEN -> IN_REVIEW', async () => {
      const request = await createRequest({
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-TR1',
        itemName: 'Widget',
        itemSku: 'WID-TR1',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      const updated = await transitionRequest(request.id, { status: 'IN_REVIEW' });
      expect(updated.status).toBe('IN_REVIEW');
    });

    it('allows IN_REVIEW -> APPROVED with resolution', async () => {
      const request = await createRequest({
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-TR2',
        itemName: 'Widget',
        itemSku: 'WID-TR2',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      await transitionRequest(request.id, { status: 'IN_REVIEW' });
      const updated = await transitionRequest(request.id, {
        status: 'APPROVED',
        resolution: 'REPLACEMENT',
      });

      expect(updated.status).toBe('APPROVED');
      expect(updated.resolution).toBe('REPLACEMENT');
    });

    it('allows IN_REVIEW -> REJECTED', async () => {
      const request = await createRequest({
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-TR3',
        itemName: 'Widget',
        itemSku: 'WID-TR3',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      await transitionRequest(request.id, { status: 'IN_REVIEW' });
      const updated = await transitionRequest(request.id, { status: 'REJECTED' });

      expect(updated.status).toBe('REJECTED');
    });

    it('allows APPROVED -> COMPLETED', async () => {
      const request = await createRequest({
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-TR4',
        itemName: 'Widget',
        itemSku: 'WID-TR4',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      await transitionRequest(request.id, { status: 'IN_REVIEW' });
      await transitionRequest(request.id, { status: 'APPROVED', resolution: 'REPLACEMENT' });
      const updated = await transitionRequest(request.id, { status: 'COMPLETED' });

      expect(updated.status).toBe('COMPLETED');
    });
  });

  describe('transitionRequest - Invalid Transitions', () => {
    it('refuses OPEN -> COMPLETED', async () => {
      const request = await createRequest({
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-INV1',
        itemName: 'Widget',
        itemSku: 'WID-INV1',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      await expect(transitionRequest(request.id, { status: 'COMPLETED' }))
        .rejects.toThrow(InvalidStatusTransitionError);
    });

    it('refuses REJECTED -> anything', async () => {
      const request = await createRequest({
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-INV2',
        itemName: 'Widget',
        itemSku: 'WID-INV2',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      await transitionRequest(request.id, { status: 'IN_REVIEW' });
      await transitionRequest(request.id, { status: 'REJECTED' });

      await expect(transitionRequest(request.id, { status: 'OPEN' }))
        .rejects.toThrow(InvalidStatusTransitionError);
    });

    it('refuses COMPLETED -> anything', async () => {
      const request = await createRequest({
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-INV3',
        itemName: 'Widget',
        itemSku: 'WID-INV3',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      await transitionRequest(request.id, { status: 'IN_REVIEW' });
      await transitionRequest(request.id, { status: 'APPROVED', resolution: 'REPLACEMENT' });
      await transitionRequest(request.id, { status: 'COMPLETED' });

      await expect(transitionRequest(request.id, { status: 'OPEN' }))
        .rejects.toThrow(InvalidStatusTransitionError);
    });
  });

  describe('transitionRequest - Approval Requirements', () => {
    it('refuses approval without resolution', async () => {
      const request = await createRequest({
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-APR1',
        itemName: 'Widget',
        itemSku: 'WID-APR1',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      await transitionRequest(request.id, { status: 'IN_REVIEW' });

      await expect(transitionRequest(request.id, { status: 'APPROVED' }))
        .rejects.toThrow(ValidationError);
    });

    it('refuses REFUND without positive amount', async () => {
      const request = await createRequest({
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-APR2',
        itemName: 'Widget',
        itemSku: 'WID-APR2',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      await transitionRequest(request.id, { status: 'IN_REVIEW' });

      await expect(
        transitionRequest(request.id, {
          status: 'APPROVED',
          resolution: 'REFUND',
        })
      ).rejects.toThrow(ValidationError);
    });

    it('accepts REFUND with positive amount', async () => {
      const request = await createRequest({
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-APR3',
        itemName: 'Widget',
        itemSku: 'WID-APR3',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      await transitionRequest(request.id, { status: 'IN_REVIEW' });

      const updated = await transitionRequest(request.id, {
        status: 'APPROVED',
        resolution: 'REFUND',
        refundAmount: 99.99,
      });

      expect(updated.resolution).toBe('REFUND');
      expect(Number(updated.refundAmount)).toBe(99.99);
    });

    it('refuses refundAmount with REPLACEMENT', async () => {
      const request = await createRequest({
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-APR4',
        itemName: 'Widget',
        itemSku: 'WID-APR4',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      await transitionRequest(request.id, { status: 'IN_REVIEW' });

      await expect(
        transitionRequest(request.id, {
          status: 'APPROVED',
          resolution: 'REPLACEMENT',
          refundAmount: 50,
        })
      ).rejects.toThrow(ValidationError);
    });

    it('refuses refundAmount with STORE_CREDIT', async () => {
      const request = await createRequest({
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-APR5',
        itemName: 'Widget',
        itemSku: 'WID-APR5',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      await transitionRequest(request.id, { status: 'IN_REVIEW' });

      await expect(
        transitionRequest(request.id, {
          status: 'APPROVED',
          resolution: 'STORE_CREDIT',
          refundAmount: 50,
        })
      ).rejects.toThrow(ValidationError);
    });
  });

  describe('addNote', () => {
    it('adds note to OPEN request', async () => {
      const request = await createRequest({
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-NOTE1',
        itemName: 'Widget',
        itemSku: 'WID-NOTE1',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      const note = await addNote(request.id, 'Test note', 'Agent Smith');
      expect(note.content).toBe('Test note');
      expect(note.authorName).toBe('Agent Smith');
    });

    it('adds note to COMPLETED request', async () => {
      const request = await createRequest({
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-NOTE2',
        itemName: 'Widget',
        itemSku: 'WID-NOTE2',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      await transitionRequest(request.id, { status: 'IN_REVIEW' });
      await transitionRequest(request.id, { status: 'APPROVED', resolution: 'REPLACEMENT' });
      await transitionRequest(request.id, { status: 'COMPLETED' });

      const note = await addNote(request.id, 'Post-completion note', 'Agent Smith');
      expect(note.content).toBe('Post-completion note');
    });
  });

  describe('softDeleteRequest', () => {
    it('removes OPEN request', async () => {
      const request = await createRequest({
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-DEL1',
        itemName: 'Widget',
        itemSku: 'WID-DEL1',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      await softDeleteRequest(request.id);

      await expect(getRequestById(request.id)).rejects.toThrow(NotFoundError);
    });

    it('removes REJECTED request', async () => {
      const request = await createRequest({
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-DEL2',
        itemName: 'Widget',
        itemSku: 'WID-DEL2',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      await transitionRequest(request.id, { status: 'IN_REVIEW' });
      await transitionRequest(request.id, { status: 'REJECTED' });
      await softDeleteRequest(request.id);

      await expect(getRequestById(request.id)).rejects.toThrow(NotFoundError);
    });

    it('refuses to remove IN_REVIEW request', async () => {
      const request = await createRequest({
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-DEL3',
        itemName: 'Widget',
        itemSku: 'WID-DEL3',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      await transitionRequest(request.id, { status: 'IN_REVIEW' });

      await expect(softDeleteRequest(request.id)).rejects.toThrow(NotRemovableError);
    });

    it('refuses to remove APPROVED request', async () => {
      const request = await createRequest({
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-DEL4',
        itemName: 'Widget',
        itemSku: 'WID-DEL4',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      await transitionRequest(request.id, { status: 'IN_REVIEW' });
      await transitionRequest(request.id, { status: 'APPROVED', resolution: 'REPLACEMENT' });

      await expect(softDeleteRequest(request.id)).rejects.toThrow(NotRemovableError);
    });

    it('refuses to remove COMPLETED request', async () => {
      const request = await createRequest({
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-DEL5',
        itemName: 'Widget',
        itemSku: 'WID-DEL5',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      await transitionRequest(request.id, { status: 'IN_REVIEW' });
      await transitionRequest(request.id, { status: 'APPROVED', resolution: 'REPLACEMENT' });
      await transitionRequest(request.id, { status: 'COMPLETED' });

      await expect(softDeleteRequest(request.id)).rejects.toThrow(NotRemovableError);
    });

    it('allows new request after removal', async () => {
      const input = {
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-DEL-NEW',
        itemName: 'Widget',
        itemSku: 'WID-DEL-NEW',
        quantity: 1,
        reason: 'DEFECTIVE' as const,
      };

      const first = await createRequest(input);
      await softDeleteRequest(first.id);

      const second = await createRequest(input);
      expect(second.id).not.toBe(first.id);
    });
  });

  describe('listRequests', () => {
    it('lists requests with pagination', async () => {
      for (let i = 0; i < 15; i++) {
        await createRequest({
          customerName: `Customer ${i}`,
          customerEmail: `customer${i}@example.com`,
          customerPhone: '555-0100',
          orderNumber: `ORD-LST-${i}`,
          itemName: 'Widget',
          itemSku: `WID-LST-${i}`,
          quantity: 1,
          reason: 'DEFECTIVE',
        });
      }

      const page1 = await listRequests({ limit: 10, page: 1 });
      expect(page1.data).toHaveLength(10);
      expect(page1.pagination.total).toBe(15);
      expect(page1.pagination.totalPages).toBe(2);

      const page2 = await listRequests({ limit: 10, page: 2 });
      expect(page2.data).toHaveLength(5);
    });

    it('filters by status', async () => {
      const req1 = await createRequest({
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-FIL1',
        itemName: 'Widget',
        itemSku: 'WID-FIL1',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      await transitionRequest(req1.id, { status: 'IN_REVIEW' });

      await createRequest({
        customerName: 'Jane Doe',
        customerEmail: 'jane@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-FIL2',
        itemName: 'Widget',
        itemSku: 'WID-FIL2',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      const result = await listRequests({ status: 'IN_REVIEW' });
      expect(result.data).toHaveLength(1);
      expect(result.data[0].status).toBe('IN_REVIEW');
    });

    it('searches by customer name', async () => {
      await createRequest({
        customerName: 'Alice Smith',
        customerEmail: 'alice@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-SRC1',
        itemName: 'Widget',
        itemSku: 'WID-SRC1',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      await createRequest({
        customerName: 'Bob Jones',
        customerEmail: 'bob@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-SRC2',
        itemName: 'Widget',
        itemSku: 'WID-SRC2',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      const result = await listRequests({ q: 'Alice' });
      expect(result.data).toHaveLength(1);
      expect(result.data[0].customerName).toBe('Alice Smith');
    });

    it('excludes soft-deleted requests', async () => {
      const req1 = await createRequest({
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-EXC1',
        itemName: 'Widget',
        itemSku: 'WID-EXC1',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      const req2 = await createRequest({
        customerName: 'Jane Doe',
        customerEmail: 'jane@example.com',
        customerPhone: '555-0100',
        orderNumber: 'ORD-EXC2',
        itemName: 'Widget',
        itemSku: 'WID-EXC2',
        quantity: 1,
        reason: 'DEFECTIVE',
      });

      await softDeleteRequest(req1.id);

      const result = await listRequests({});
      expect(result.data).toHaveLength(1);
      expect(result.data[0].id).toBe(req2.id); // Should show req2, not req1
    });
  });
});
