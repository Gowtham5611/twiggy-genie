import { AppError, toErrorResponse } from '@/lib/errors';
import { createEvalUserAndToken } from '@/services/auth.service';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AppError('INVALID_JSON', 'Request body must be valid JSON.', 400);
    }
    const { token } = await createEvalUserAndToken(body);
    return Response.json({ token }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
