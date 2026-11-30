import { Prisma, RequestStatus, Resolution, ReturnReason } from '@prisma/client';
import { prisma } from '../db';
import {
  DomainError,
  ValidationError,
  NotFoundError,
  DuplicateLiveRequestError,
  RequestLockedError,
  NotRemovableError,
  ConcurrencyError,
} from '../errors/domain';
import { validateTransition, isEditable, isRemovable } from './transitions';

/**
 * Generate a unique reference in format RD-YYYY-NNNN.
 * Uses ReferenceSequence table with INSERT ... ON CONFLICT to ensure uniqueness under concurrency.
 */
async function generateReference(tx: Prisma.TransactionClient): Promise<string> {
  const year = new Date().getFullYear();

  const result = await tx.$queryRaw<[{ last: number }]>`
    INSERT INTO "ReferenceSequence" (year, last, "updatedAt")
    VALUES (${year}, 1, NOW())
    ON CONFLICT (year) DO UPDATE 
    SET last = "ReferenceSequence".last + 1, "updatedAt" = NOW()
    RETURNING last
  `;

  const sequence = result[0].last;
  const paddedSequence = String(sequence).padStart(4, '0');
  return `RD-${year}-${paddedSequence}`;
}

export interface CreateRequestInput {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  orderNumber: string;
  itemName: string;
  itemSku: string;
  quantity: number;
  reason: ReturnReason;
}

export interface UpdateRequestInput {
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  orderNumber?: string;
  itemName?: string;
  itemSku?: string;
  quantity?: number;
  reason?: ReturnReason;
}

export interface TransitionRequestInput {
  status: RequestStatus;
  resolution?: Resolution;
  refundAmount?: number;
}

/**
 * Create a new return request.
 * - Generates unique reference
 * - Checks for duplicate live requests
 * - Runs in transaction
 */
export async function createRequest(input: CreateRequestInput) {
  return await prisma.$transaction(async (tx) => {
    // Check for duplicate live request
    const existing = await tx.returnRequest.findFirst({
      where: {
        orderNumber: input.orderNumber,
        itemSku: input.itemSku,
        deletedAt: null,
        status: {
          notIn: ['REJECTED', 'COMPLETED'],
        },
      },
    });

    if (existing) {
      throw new DuplicateLiveRequestError(
        `A live return request already exists for order ${input.orderNumber}, item ${input.itemSku} (${existing.reference})`
      );
    }

    // Generate reference
    const reference = await generateReference(tx);

    // Create request
    try {
      const request = await tx.returnRequest.create({
        data: {
          ...input,
          reference,
          status: 'OPEN',
        },
        include: {
          notes: {
            orderBy: { createdAt: 'asc' },
          },
        },
      });

      return request;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new DuplicateLiveRequestError(
            `A live return request already exists for this order and item`
          );
        }
      }
      throw error;
    }
  });
}

/**
 * Update a return request.
 * Only allowed for OPEN and IN_REVIEW status.
 */
export async function updateRequest(id: string, input: UpdateRequestInput) {
  // Get current request
  const current = await prisma.returnRequest.findFirst({
    where: { id, deletedAt: null },
  });

  if (!current) {
    throw new NotFoundError('Request not found');
  }

  // Check if editable
  if (!isEditable(current.status)) {
    throw new RequestLockedError(
      `Cannot edit request in ${current.status} status. Only OPEN and IN_REVIEW requests can be edited.`
    );
  }

  // Update with concurrency control
  const result = await prisma.returnRequest.updateMany({
    where: {
      id,
      status: current.status, // Ensure status hasn't changed
      deletedAt: null,
    },
    data: {
      ...input,
      updatedAt: new Date(),
    },
  });

  if (result.count === 0) {
    throw new ConcurrencyError();
  }

  // Fetch and return updated request
  const updated = await prisma.returnRequest.findUniqueOrThrow({
    where: { id },
    include: {
      notes: {
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  return updated;
}

/**
 * Transition request to a new status.
 * - Validates transition
 * - Enforces approval requirements
 * - Uses concurrency control
 */
export async function transitionRequest(id: string, input: TransitionRequestInput) {
  // Get current request
  const current = await prisma.returnRequest.findFirst({
    where: { id, deletedAt: null },
  });

  if (!current) {
    throw new NotFoundError('Request not found');
  }

  // Validate transition
  validateTransition(current.status, input.status);

  // Validate approval requirements
  if (input.status === 'APPROVED') {
    if (!input.resolution) {
      throw new ValidationError('Resolution is required when approving a request');
    }

    if (input.resolution === 'REFUND') {
      if (!input.refundAmount || input.refundAmount <= 0) {
        throw new ValidationError('Refund amount must be greater than zero for refund resolution');
      }
    } else {
      if (input.refundAmount) {
        throw new ValidationError(
          `Refund amount must not be set for ${input.resolution} resolution`
        );
      }
    }
  }

  // Prepare update data
  const updateData: Prisma.ReturnRequestUpdateInput = {
    status: input.status,
    updatedAt: new Date(),
  };

  if (input.status === 'APPROVED') {
    updateData.resolution = input.resolution;
    updateData.refundAmount = input.refundAmount || null;
  }

  // Update with concurrency control
  const result = await prisma.returnRequest.updateMany({
    where: {
      id,
      status: current.status, // Ensure status hasn't changed
      deletedAt: null,
    },
    data: updateData,
  });

  if (result.count === 0) {
    throw new ConcurrencyError();
  }

  // Fetch and return updated request
  const updated = await prisma.returnRequest.findUniqueOrThrow({
    where: { id },
    include: {
      notes: {
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  return updated;
}

/**
 * Add a note to a request.
 * Allowed in every status.
 */
export async function addNote(requestId: string, content: string, authorName: string) {
  // Verify request exists (even if deleted, for audit)
  const request = await prisma.returnRequest.findUnique({
    where: { id: requestId },
  });

  if (!request) {
    throw new NotFoundError('Request not found');
  }

  const note = await prisma.returnNote.create({
    data: {
      requestId,
      content,
      authorName,
    },
  });

  return note;
}

/**
 * Soft delete a request.
 * Only allowed for OPEN or REJECTED status.
 */
export async function softDeleteRequest(id: string) {
  // Get current request
  const current = await prisma.returnRequest.findFirst({
    where: { id, deletedAt: null },
  });

  if (!current) {
    throw new NotFoundError('Request not found');
  }

  // Check if removable
  if (!isRemovable(current.status)) {
    throw new NotRemovableError(
      `Cannot remove request in ${current.status} status. Only OPEN and REJECTED requests can be removed.`
    );
  }

  // Soft delete with concurrency control
  const result = await prisma.returnRequest.updateMany({
    where: {
      id,
      status: current.status, // Ensure status hasn't changed
      deletedAt: null,
    },
    data: {
      deletedAt: new Date(),
      updatedAt: new Date(),
    },
  });

  if (result.count === 0) {
    throw new ConcurrencyError();
  }

  return { success: true };
}

/**
 * Get a single request by ID.
 * Excludes soft-deleted requests.
 */
export async function getRequestById(id: string) {
  const request = await prisma.returnRequest.findFirst({
    where: { id, deletedAt: null },
    include: {
      notes: {
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!request) {
    throw new NotFoundError('Request not found');
  }

  return request;
}

export interface ListRequestsOptions {
  q?: string;
  status?: RequestStatus;
  reason?: ReturnReason;
  sort?: 'createdAt' | 'updatedAt' | 'customerName' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

/**
 * List requests with filtering, sorting, and pagination.
 * - Excludes soft-deleted requests
 * - Uses id as tiebreaker for stable pagination
 */
export async function listRequests(options: ListRequestsOptions) {
  const {
    q,
    status,
    reason,
    sort = 'createdAt',
    order = 'desc',
    page = 1,
    limit = 10,
  } = options;

  const where: Prisma.ReturnRequestWhereInput = {
    deletedAt: null,
  };

  if (status) {
    where.status = status;
  }

  if (reason) {
    where.reason = reason;
  }

  if (q) {
    where.OR = [
      { customerName: { contains: q, mode: 'insensitive' } },
      { customerEmail: { contains: q, mode: 'insensitive' } },
      { orderNumber: { contains: q, mode: 'insensitive' } },
      { reference: { contains: q, mode: 'insensitive' } },
    ];
  }

  const skip = (page - 1) * limit;

  // Build orderBy with id as tiebreaker
  const orderBy: Prisma.ReturnRequestOrderByWithRelationInput[] = [
    { [sort]: order },
    { id: 'asc' }, // Tiebreaker for stable pagination
  ];

  const [data, total] = await Promise.all([
    prisma.returnRequest.findMany({
      where,
      orderBy,
      skip,
      take: limit,
      include: {
        notes: {
          take: 1,
          orderBy: { createdAt: 'desc' },
        },
      },
    }),
    prisma.returnRequest.count({ where }),
  ]);

  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}
