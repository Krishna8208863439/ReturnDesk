import { z } from 'zod';

export const requestStatusEnum = z.enum(['OPEN', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'COMPLETED']);
export const returnReasonEnum = z.enum(['DEFECTIVE', 'WRONG_ITEM', 'NOT_AS_DESCRIBED', 'NO_LONGER_NEEDED', 'SIZE_ISSUE', 'DAMAGED_IN_SHIPPING', 'OTHER']);
export const resolutionEnum = z.enum(['REFUND', 'REPLACEMENT', 'STORE_CREDIT']);
export const sortFieldEnum = z.enum(['createdAt', 'updatedAt', 'customerName', 'status']);
export const sortOrderEnum = z.enum(['asc', 'desc']);

export const createRequestSchema = z.object({
  customerName: z.string().min(1, 'Customer name is required').max(255),
  customerEmail: z.string().email('Invalid email address').max(255),
  customerPhone: z.string().min(1, 'Phone number is required').max(50),
  orderNumber: z.string().min(1, 'Order number is required').max(100),
  itemName: z.string().min(1, 'Item name is required').max(255),
  itemSku: z.string().min(1, 'Item SKU is required').max(100),
  quantity: z.number().int().min(1, 'Quantity must be at least 1'),
  reason: returnReasonEnum,
});

export const updateRequestSchema = z.object({
  customerName: z.string().min(1).max(255).optional(),
  customerEmail: z.string().email().max(255).optional(),
  customerPhone: z.string().min(1).max(50).optional(),
  orderNumber: z.string().min(1).max(100).optional(),
  itemName: z.string().min(1).max(255).optional(),
  itemSku: z.string().min(1).max(100).optional(),
  quantity: z.number().int().min(1).optional(),
  reason: returnReasonEnum.optional(),
});

// Transition schema with refund validation matching database constraints
export const transitionRequestSchema = z.object({
  status: requestStatusEnum,
  resolution: resolutionEnum.optional(),
  refundAmount: z.number().positive('Refund amount must be greater than zero').optional(),
}).refine(
  (data) => {
    // If status is APPROVED, resolution is required
    if (data.status === 'APPROVED' && !data.resolution) {
      return false;
    }
    return true;
  },
  { message: 'Resolution is required when approving a request' }
).refine(
  (data) => {
    // REFUND requires positive refundAmount
    if (data.resolution === 'REFUND' && (!data.refundAmount || data.refundAmount <= 0)) {
      return false;
    }
    return true;
  },
  { message: 'Refund amount must be greater than zero for refund resolution' }
).refine(
  (data) => {
    // REPLACEMENT and STORE_CREDIT must not have refundAmount
    if ((data.resolution === 'REPLACEMENT' || data.resolution === 'STORE_CREDIT') && data.refundAmount) {
      return false;
    }
    return true;
  },
  { message: 'Refund amount must not be set for replacement or store credit resolution' }
);

export const addNoteSchema = z.object({
  content: z.string().min(1, 'Note content is required').max(5000),
  authorName: z.string().min(1, 'Author name is required').max(255),
});

export const listRequestsSchema = z.object({
  q: z.string().optional(),
  status: requestStatusEnum.optional(),
  reason: returnReasonEnum.optional(),
  sort: sortFieldEnum.default('createdAt'),
  order: sortOrderEnum.default('desc'),
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(10),
});

export type CreateRequestInput = z.infer<typeof createRequestSchema>;
export type UpdateRequestInput = z.infer<typeof updateRequestSchema>;
export type TransitionRequestInput = z.infer<typeof transitionRequestSchema>;
export type AddNoteInput = z.infer<typeof addNoteSchema>;
export type ListRequestsInput = z.infer<typeof listRequestsSchema>;
