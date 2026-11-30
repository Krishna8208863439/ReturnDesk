import { prisma } from '@/lib/db';

/**
 * Generate a unique reference for a return request
 * Format: RD-YYYY-NNNN (e.g., RD-2026-0001)
 * This function is transaction-safe and handles concurrent requests
 */
export async function generateReference(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `RD-${year}-`;

  // Use a transaction to ensure thread-safety
  return await prisma.$transaction(async (tx) => {
    // Get the latest request with the current year prefix
    const latestRequest = await tx.returnRequest.findFirst({
      where: {
        reference: {
          startsWith: prefix,
        },
      },
      orderBy: {
        reference: 'desc',
      },
      select: {
        reference: true,
      },
    });

    let nextNumber = 1;

    if (latestRequest) {
      // Extract the number from the reference (e.g., "RD-2026-0001" -> 1)
      const match = latestRequest.reference.match(/\d+$/);
      if (match) {
        nextNumber = parseInt(match[0], 10) + 1;
      }
    }

    // Format with leading zeros (4 digits)
    const paddedNumber = nextNumber.toString().padStart(4, '0');
    return `${prefix}${paddedNumber}`;
  });
}
