import { NextRequest } from 'next/server';
import { successResponse, errorResponse } from '@/lib/utils/apiResponse';
import { requestService } from '@/lib/services/requestService';
import { createRequestSchema, listRequestsSchema } from '@/lib/validations/request';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;

    // Parse query parameters
    const params = listRequestsSchema.parse({
      page: searchParams.get('page') ? parseInt(searchParams.get('page')!) : 1,
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 10,
      search: searchParams.get('search') || undefined,
      status: searchParams.get('status') || undefined,
      reason: searchParams.get('reason') || undefined,
      sortBy: searchParams.get('sortBy') || 'createdAt',
      sortOrder: searchParams.get('sortOrder') || 'desc',
    });

    const result = await requestService.listRequests(params);

    return successResponse(result);
  } catch (error) {
    return errorResponse(error, 'Failed to fetch requests');
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = createRequestSchema.parse(body);

    const newRequest = await requestService.createRequest(validatedData);

    return successResponse(newRequest, 'Request created successfully', 201);
  } catch (error) {
    return errorResponse(error, 'Failed to create request');
  }
}
