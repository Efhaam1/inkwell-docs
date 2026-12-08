import type { ZodType } from "zod";
import { AppError, ValidationError, type ErrorCode } from "./errors";
import type { ApiError } from "./types";

const STATUS: Record<ErrorCode, number> = {
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  VALIDATION: 400,
  CONFLICT: 409,
  UNSUPPORTED_FILE: 415,
  TOO_LARGE: 413,
  INTERNAL: 500,
};

export function errorResponse(error: unknown): Response {
  if (error instanceof AppError) {
    const body: ApiError = { error: error.message, code: error.code };
    if (error.details !== undefined) body.details = error.details;
    return Response.json(body, { status: STATUS[error.code] });
  }
  console.error(error);
  const body: ApiError = { error: "Something went wrong. Please try again.", code: "INTERNAL" };
  return Response.json(body, { status: 500 });
}

type Handler<Params> = (request: Request, context: { params: Promise<Params> }) => Promise<Response>;

/** Wraps a route handler so thrown errors become consistent ApiError responses. */
export function route<Params = Record<string, never>>(handler: Handler<Params>): Handler<Params> {
  return async (request, context) => {
    try {
      return await handler(request, context);
    } catch (error) {
      return errorResponse(error);
    }
  };
}

/** Parses and validates a JSON request body. */
export async function parseJson<T>(request: Request, schema: ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new ValidationError("Request body must be valid JSON");
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    const message = result.error.issues[0]?.message ?? "Invalid request";
    throw new ValidationError(message, result.error.issues);
  }
  return result.data;
}

export const noContent = () => new Response(null, { status: 204 });
