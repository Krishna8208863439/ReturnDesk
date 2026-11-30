import { NextRequest } from 'next/server';
import { successResponse, errorResponse } from '@/lib/utils/apiResponse';
import { requestService } from '@/lib/services/requestService';
import { transitionRequestSchema } from '@/lib/validations/request';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validatedData = transitionRequestSchema.parse(body);

    const updatedRequest = await requestService.transitionRequest(id, validatedData);

    return successResponse(updatedRequest, 'Request status updated successfully');
  } catch (error) {
    return errorResponse(error, 'Failed to transition request status');
  }
}
