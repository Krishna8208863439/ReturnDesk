import { Prisma, RequestStatus } from '@prisma/client';
import { prisma } from '@/lib/db';
import { generateReference } from '@/lib/utils/reference';
import {
  CreateRequestInput,
  UpdateRequestInput,
  TransitionRequestInput,
  ListRequestsInput,
} from '@/lib/validations/request';
import {
  NotFoundError,
  DuplicateRequestError,
  ForbiddenError,
  ValidationError,
} from '@/lib/errors/AppError';
import {
  validateTransition,
  validateApprovalRequirements,
  isEditable,
  isRemovable,
} from './statusTransition';

export class RequestService {
  /**
   * Create a new return request
   */
  async createRequest(data: CreateRequestInput) {
    // Check for duplicate live request (same order + item with non-final status)
    const existingRequest = await prisma.returnRequest.findFirst({
      where: {
        orderNumber: data.orderNumber,
        itemSku: data.itemSku,
        status: {
          notIn: ['REJECTED', 'COMPLETED'],
        },
        deletedAt: null,
      },
    });

    if (existingRequest) {
      throw new DuplicateRequestError(
        `A live return request already exists for order ${data.orderNumber} and item ${data.itemSku} (Reference: ${existingRequest.reference})`
      );
    }

    // Generate unique reference
    const reference = await generateReference();

    // Create the request
    try {
      const request = await prisma.returnRequest.create({
        data: {
          ...data,
          reference,
          status: 'OPEN',
        },
        include: {
          notes: {
            orderBy: {
              createdAt: 'asc',
            },
          },
        },
      });

      return request;
    } catch (error) {
      // Handle Prisma unique constraint error
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new DuplicateRequestError(
            `A live return request already exists for this order and item`
          );
        }
      }
      throw error;
    }
  }

  /**
   * Get a request by ID
   */
  async getRequestById(id: string) {
    const request = await prisma.returnRequest.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      include: {
        notes: {
          orderBy: {
            createdAt: 'asc',
          },
        },
      },
    });

    if (!request) {
      throw new NotFoundError('Request not found');
    }

    return request;
  }

  /**
   * List requests with search, filtering, sorting, and pagination
   */
  async listRequests(params: ListRequestsInput) {
    const { page, limit, q: search, status, reason, sort: sortBy, order: sortOrder } = params;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: Prisma.ReturnRequestWhereInput = {
      deletedAt: null,
      ...(status && { status }),
      ...(reason && { reason }),
      ...(search && {
        OR: [
          { customerName: { contains: search, mode: 'insensitive' } },
          { customerEmail: { contains: search, mode: 'insensitive' } },
          { orderNumber: { contains: search, mode: 'insensitive' } },
          { reference: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    // Execute query with pagination
    const [requests, total] = await Promise.all([
      prisma.returnRequest.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          [sortBy]: sortOrder,
        },
        include: {
          notes: {
            take: 1,
            orderBy: {
              createdAt: 'desc',
            },
          },
        },
      }),
      prisma.returnRequest.count({ where }),
    ]);

    return {
      data: requests,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Update a request (only allowed for OPEN and IN_REVIEW statuses)
   */
  async updateRequest(id: string, data: UpdateRequestInput) {
    const request = await this.getRequestById(id);

    // Check if request is editable
    if (!isEditable(request.status)) {
      throw new ForbiddenError(
        `Cannot edit request in ${request.status} status. Only OPEN and IN_REVIEW requests can be edited.`
      );
    }

    const updatedRequest = await prisma.returnRequest.update({
      where: { id },
      data,
      include: {
        notes: {
          orderBy: {
            createdAt: 'asc',
          },
        },
      },
    });

    return updatedRequest;
  }

  /**
   * Transition request status
   */
  async transitionRequest(id: string, data: TransitionRequestInput) {
    const request = await this.getRequestById(id);

    // Validate the transition
    validateTransition(request.status, data.status);

    // If transitioning to APPROVED, validate approval requirements
    if (data.status === 'APPROVED') {
      validateApprovalRequirements(data.resolution, data.refundAmount);
    }

    // Prepare update data
    const updateData: Prisma.ReturnRequestUpdateInput = {
      status: data.status,
    };

    // Set resolution and refund amount if provided
    if (data.status === 'APPROVED') {
      updateData.resolution = data.resolution;
      updateData.refundAmount = data.refundAmount || null;
    }

    const updatedRequest = await prisma.returnRequest.update({
      where: { id },
      data: updateData,
      include: {
        notes: {
          orderBy: {
            createdAt: 'asc',
          },
        },
      },
    });

    return updatedRequest;
  }

  /**
   * Add a note to a request
   */
  async addNote(requestId: string, content: string, authorName: string) {
    // Verify request exists (even if deleted, notes can be added)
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
   * Soft delete a request (only allowed for OPEN and REJECTED statuses)
   */
  async removeRequest(id: string) {
    const request = await this.getRequestById(id);

    // Check if request can be removed
    if (!isRemovable(request.status)) {
      throw new ForbiddenError(
        `Cannot remove request in ${request.status} status. Only OPEN and REJECTED requests can be removed.`
      );
    }

    const updatedRequest = await prisma.returnRequest.update({
      where: { id },
      data: {
        deletedAt: new Date(),
      },
    });

    return updatedRequest;
  }

  /**
   * Get dashboard statistics
   */
  async getStatistics() {
    const [total, open, inReview, approved, completed, rejected] = await Promise.all([
      prisma.returnRequest.count({ where: { deletedAt: null } }),
      prisma.returnRequest.count({ where: { status: 'OPEN', deletedAt: null } }),
      prisma.returnRequest.count({ where: { status: 'IN_REVIEW', deletedAt: null } }),
      prisma.returnRequest.count({ where: { status: 'APPROVED', deletedAt: null } }),
      prisma.returnRequest.count({ where: { status: 'COMPLETED', deletedAt: null } }),
      prisma.returnRequest.count({ where: { status: 'REJECTED', deletedAt: null } }),
    ]);

    return {
      total,
      open,
      inReview,
      approved,
      completed,
      rejected,
    };
  }
}

export const requestService = new RequestService();
