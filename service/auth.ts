import { apiclient } from '@/service/apiclient';
import type { Tokens } from '@/store/session';
import { fileWithName } from '@/lib/utils';

// Shapes from https://voxlex-backend.onrender.com/openapi.yaml

export interface UserSummary {
  id: string;
  username: string;
  email: string;
  is_verified: boolean;
  avatar_url?: string | null;
  /** Up to 300 characters */
  bio?: string | null;
}

export interface Me extends UserSummary {
  created_at: string;
}

export type LoginData = Tokens & { user: UserSummary };

/** Usernames must be 3–50 letters, numbers, `_` or `.` (backend pattern). */
export const USERNAME_RE = /^[A-Za-z0-9_.]{3,50}$/;
export const MIN_PASSWORD_LENGTH = 8;

/** Creates an unverified account and emails a 5-digit code (valid 15 min). */
export const register = (body: { email: string; username: string; password: string }) =>
  apiclient.post<{ email: string }>('auth/register', body, false);

/** 401 wrong code, 404 no account/code, 409 already verified, 429 too many attempts. */
export const verifyEmail = (body: { email: string; code: string }) =>
  apiclient.post('auth/verify', body, false);

/** Limited to once per 60s per account (429 otherwise). */
export const resendOtp = (body: { email: string }) =>
  apiclient.post('auth/resend-otp', body, false);

/** 401 bad credentials, 403 email not verified. */
export const login = (body: { email: string; password: string }) =>
  apiclient.post<LoginData>('auth/login', body, false);

/** Revokes the refresh token server-side. Always 200 for unknown/revoked tokens, so safe to retry. */
export const logout = (body: { refresh_token: string }) =>
  apiclient.post('auth/logout', body, false);

/** Emails a 5-digit reset code. Returns 200 even for unknown emails; max one code per 60s. */
export const forgotPassword = (body: { email: string }) =>
  apiclient.post('auth/forgot-password', body, false);

/**
 * 401 wrong code, 404 no valid code, 429 too many attempts. On success every refresh token is
 * revoked (all devices signed out) and the account is marked verified.
 */
export const resetPassword = (body: { email: string; code: string; new_password: string }) =>
  apiclient.post('auth/reset-password', body, false);

export const getMe = () => apiclient.get<Me>('me');

export interface UpdateMeInput {
  username?: string;
  /** Local file to upload as the new profile picture (JPEG/PNG/WebP/GIF, max 5 MB). */
  avatar?: { uri: string; name: string };
  removeAvatar?: boolean;
  /** Up to 300 characters; "" or null clears it */
  bio?: string | null;
}

/** 409 username taken, 502 image storage failed. */
export const updateMe = async ({ username, avatar, removeAvatar, bio }: UpdateMeInput) => {
  if (avatar) {
    // Same approach as book uploads: expo/fetch needs a real Blob, not an RN { uri } object.
    const form = new FormData();
    if (username) form.append('username', username);
    if (bio !== undefined) form.append('bio', bio ?? '');
    const { file, cleanup } = fileWithName(avatar.uri, avatar.name);
    try {
      form.append('avatar', file, avatar.name);
      return await apiclient.patch<Me>('me', form);
    } finally {
      cleanup();
    }
  }
  return apiclient.patch<Me>('me', {
    ...(username !== undefined && { username }),
    ...(removeAvatar && { remove_avatar: true }),
    ...(bio !== undefined && { bio }),
  });
};
