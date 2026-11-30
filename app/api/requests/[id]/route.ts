import { NextRequest } from 'next/server';
import { successResponse, errorResponse } from '@/lib/utils/apiResponse';
import { requestService } from '@/lib/services/requestService';
import { updateRequestSchema } from '@/lib/validations/request';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const requestData = await requestService.getRequestById(id);

    return successResponse(requestData);
  } catch (error) {
    return errorResponse(error, 'Failed to fetch request');
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validatedData = updateRequestSchema.parse(body);

    const updatedRequest = await requestService.updateRequest(id, validatedData);

    return successResponse(updatedRequest, 'Request updated successfully');
  } catch (error) {
    return errorResponse(error, 'Failed to update request');
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const removedRequest = await requestService.removeRequest(id);

    return successResponse(removedRequest, 'Request removed successfully');
  } catch (error) {
    return errorResponse(error, 'Failed to remove request');
  }
}
