export interface SafeAlternative {
  dish_id: string;
  name: string;
  restaurant_id: string;
  restaurant_name: string;
  price: number;
  veg_type: 'veg' | 'egg' | 'nonveg';
  jain_friendly: boolean;
  spice_level: number;
}

export interface StructuredErrorBody {
  code: string;
  message: string;
  safe_alternatives: SafeAlternative[];
}

export class AppError extends Error {
  readonly code: string;
  readonly status: number;
  readonly safe_alternatives: SafeAlternative[];

  constructor(
    code: string,
    message: string,
    status = 400,
    safe_alternatives: SafeAlternative[] = [],
  ) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.safe_alternatives = safe_alternatives;
  }

  toJSON(): StructuredErrorBody {
    return {
      code: this.code,
      message: this.message,
      safe_alternatives: this.safe_alternatives,
    };
  }
}

export function toErrorResponse(err: unknown): Response {
  const headers = { 'Cache-Control': 'private, no-store' };
  if (err instanceof AppError) {
    return Response.json(err.toJSON(), { status: err.status, headers });
  }
  console.error('[api-error]', err instanceof Error ? err.message : 'Unknown error');
  return Response.json(
    {
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong on the server.',
      safe_alternatives: [],
    } satisfies StructuredErrorBody,
    { status: 500, headers },
  );
}
