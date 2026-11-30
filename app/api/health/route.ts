import { NextRequest } from 'next/server';
import { successResponse, errorResponse } from '@/lib/utils/apiResponse';
import { prisma } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    // Test database connection
    await prisma.$queryRaw`SELECT 1`;

    return successResponse({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      database: 'connected',
    });
  } catch (error) {
    return errorResponse(error, 'Health check failed');
  }
}
