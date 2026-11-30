import { NextRequest } from 'next/server';
import { successResponse, errorResponse } from '@/lib/utils/apiResponse';
import { requestService } from '@/lib/services/requestService';

export async function GET(request: NextRequest) {
  try {
    const stats = await requestService.getStatistics();

    return successResponse(stats);
  } catch (error) {
    return errorResponse(error, 'Failed to fetch statistics');
  }
}
