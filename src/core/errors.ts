/** An error that is safe to show to the caller: it has a status, a stable code and a plain message. */
export class AppError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
  }
}

export const errors = {
  validation: (message: string) => new AppError(400, "validation_error", message),
  unauthorized: () => new AppError(401, "unauthorized", "Missing or invalid credentials."),
  notFound: (message: string) => new AppError(404, "not_found", message),
  methodNotAllowed: () => new AppError(405, "method_not_allowed", "This method is not allowed on this endpoint."),
  tooLarge: () => new AppError(413, "payload_too_large", "The request body is too large."),
  tooManyRequests: () => new AppError(429, "rate_limited", "Too many requests. Please slow down and try again in a minute."),
  upstream: () => new AppError(502, "upstream_unavailable", "Weather service unavailable. Try again shortly."),
};

export function errorBody(e: AppError): { error: { code: string; message: string } } {
  return { error: { code: e.code, message: e.message } };
}
