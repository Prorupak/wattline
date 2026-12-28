const STATUS_BY_ERROR_CODE = {
  VALIDATION_ERROR: 400,
  ACCOUNT_NOT_FOUND: 404,
  RANGE_OUT_OF_COVERAGE: 422,
  INTERNAL_ERROR: 500,
  PROVIDER_FAILURE: 502,
} as const;

export type ApiErrorCode = keyof typeof STATUS_BY_ERROR_CODE;

export type ApiError = {
  code: ApiErrorCode;
  message: string;
  details?: unknown;
};

export type ApiResponse<T> =
  { ok: true; data: T } | { ok: false; error: ApiError };

/** Every response depends on the live provider, so nothing may store it. */
const HEADERS = { "Cache-Control": "no-store" };

function respond<T>(body: ApiResponse<T>, status: number): Response {
  return Response.json(body, { status, headers: HEADERS });
}

export function success<T>(data: T): Response {
  return respond({ ok: true, data }, 200);
}

export function failure(error: ApiError): Response {
  return respond({ ok: false, error }, STATUS_BY_ERROR_CODE[error.code]);
}
