import { NextRequest } from 'next/server';
import { successResponse, errorResponse } from '@/lib/utils/apiResponse';
import { requestService } from '@/lib/services/requestService';
import { addNoteSchema } from '@/lib/validations/request';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { content, authorName } = addNoteSchema.parse(body);

    const note = await requestService.addNote(id, content, authorName);

    return successResponse(note, 'Note added successfully', 201);
  } catch (error) {
    return errorResponse(error, 'Failed to add note');
  }
}
