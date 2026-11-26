import { ApiError } from '@/service/apiclient';

/** HTTP status of a failed API call, if any. */
export const statusOf = (error: unknown) =>
  error instanceof ApiError ? error.statusCode : undefined;

/** Picks a friendly message for known status codes, falling back to the server's message. */
export function errorMessage(error: unknown, byStatus: Record<number, string> = {}) {
  const status = statusOf(error);
  if (status && byStatus[status]) return byStatus[status];
  return error instanceof Error ? error.message : 'Something went wrong';
}

/** Shared by email verification and password reset. */
export const OTP_ERRORS: Record<number, string> = {
  401: 'That code is incorrect',
  404: 'This code has expired. Request a new one.',
  429: 'Too many attempts. Request a new code.',
};
