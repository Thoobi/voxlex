import { API_BASE_URL } from '@/constant';
import axios, {
  create,
  AxiosError,
  isAxiosError,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
} from 'axios';
import { fetch } from 'expo/fetch';
import { useSessionStore, type Tokens } from '@/store/session';

const getAccessToken = () => useSessionStore.getState().accessToken;

// Extended configuration interface to support our custom requiresAuth flag safely
interface CustomAxiosRequestConfig extends AxiosRequestConfig {
  requiresAuth?: boolean;
}

interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  requiresAuth?: boolean;
  _retry?: boolean;
}

if (!API_BASE_URL) {
  throw new Error('API_BASE_URL is not defined');
}

const BASE_URL = API_BASE_URL.endsWith('/') ? API_BASE_URL : `${API_BASE_URL}/`;
const buildUrl = (endpoint: string) => `${BASE_URL}${endpoint.replace(/^\//, '')}`;

export const instance = create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Refresh token missing/expired/rejected. Clearing the session store is enough: the auth store
// subscribes to it and logs the user out.
const expireSession = () => useSessionStore.getState().clearTokens();

// -----------------------------------------------------------
// TOKEN REFRESH
// POST /auth/refresh rotates the pair, and reusing an old refresh token is rejected, so concurrent
// 401s must share ONE refresh call instead of each sending the same refresh token.
// -----------------------------------------------------------
let refreshPromise: Promise<string | null> | null = null;

export function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const { refreshToken, setTokens } = useSessionStore.getState();
      if (!refreshToken) return null;
      try {
        // Plain axios, not `instance`, so a 401 here can't loop back into the interceptor.
        const res = await axios.post<ApiResponse<Tokens>>(buildUrl('auth/refresh'), {
          refresh_token: refreshToken,
        });
        const tokens = res.data?.data;
        if (!tokens?.access_token || !tokens?.refresh_token) return null;
        setTokens(tokens);
        return tokens.access_token;
      } catch (error) {
        console.log('🔁 Token refresh failed:', (error as AxiosError)?.response?.status);
        return null;
      }
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

// 🛡️ Request Interceptor (Handles Authorization)
instance.interceptors.request.use(
  async (config) => {
    const customConfig = config as RetriableRequestConfig;

    // Only attach token if requiresAuth is true (defaults to true if undefined)
    if (customConfig.requiresAuth !== false) {
      const token = getAccessToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// 🔄 Response Interceptor (refreshes the access token on 401 and retries once)
instance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as RetriableRequestConfig | undefined;

    if (
      !originalRequest ||
      !isAxiosError(error) ||
      error.response?.status !== 401 ||
      originalRequest.requiresAuth === false || // e.g. wrong password on login
      originalRequest._retry
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;
    const newToken = await refreshAccessToken();

    if (!newToken) {
      console.log('🚪 Session expired, logging out');
      expireSession();
      return Promise.reject(error);
    }

    originalRequest.headers.Authorization = `Bearer ${newToken}`;
    return instance(originalRequest);
  }
);

// -----------------------------------------------------------
// API RESPONSE TYPE
// -----------------------------------------------------------
export interface ApiResponse<T = any> {
  status: boolean;
  message: string;
  data?: T;
  errors?: any[];
  /** HTTP status code, set on failures so callers can branch (e.g. 403 = email not verified). */
  statusCode?: number;
}

/** Thrown by `unwrap` so TanStack Query treats a `{ status: false }` response as a failure. */
export class ApiError extends Error {
  statusCode?: number;
  errors?: any[];
  /** Some errors carry data, e.g. a 409 upload returns the book already in the library */
  data?: unknown;
  constructor(res: ApiResponse) {
    super(res.message || 'Request failed');
    this.name = 'ApiError';
    this.statusCode = res.statusCode;
    this.errors = res.errors;
    this.data = res.data;
  }
}

/** Returns `data` from a successful response, or throws an ApiError. */
export function unwrap<T>(res: ApiResponse<T>): T {
  if (!res.status) throw new ApiError(res);
  return res.data as T;
}

// -----------------------------------------------------------
// UNIFIED API CLIENT
// -----------------------------------------------------------
class ApiClient {
  async get<T>(endpoint: string, requiresAuth = true): Promise<ApiResponse<T>> {
    try {
      const res = await instance.get(endpoint, { requiresAuth } as CustomAxiosRequestConfig);
      return res.data;
    } catch (error) {
      return this.handleError<T>(error);
    }
  }

  async post<T>(endpoint: string, body: unknown, requiresAuth = true): Promise<ApiResponse<T>> {
    try {
      // Use expo/fetch for FormData (better React Native support)
      if (body instanceof FormData) {
        return await this.sendFormData<T>('POST', endpoint, body, requiresAuth);
      }

      const res = await instance.post(endpoint, body, { requiresAuth } as CustomAxiosRequestConfig);
      return res.data;
    } catch (error) {
      return this.handleError<T>(error);
    }
  }

  async put<T>(endpoint: string, body: unknown, requiresAuth = true): Promise<ApiResponse<T>> {
    try {
      const isFormData = body instanceof FormData;
      const res = await instance.put(endpoint, body, {
        headers: isFormData ? {} : { 'Content-Type': 'application/json' },
        requiresAuth,
      } as CustomAxiosRequestConfig);
      return res.data;
    } catch (error) {
      return this.handleError<T>(error);
    }
  }

  async patch<T>(endpoint: string, body: unknown, requiresAuth = true): Promise<ApiResponse<T>> {
    try {
      if (body instanceof FormData) {
        return await this.sendFormData<T>('PATCH', endpoint, body, requiresAuth);
      }

      const res = await instance.patch(endpoint, body, {
        requiresAuth,
      } as CustomAxiosRequestConfig);
      return res.data;
    } catch (error) {
      return this.handleError<T>(error);
    }
  }

  async delete<T>(endpoint: string, requiresAuth = true, body?: unknown): Promise<ApiResponse<T>> {
    try {
      const res = await instance.delete(endpoint, {
        data: body,
        requiresAuth,
      } as CustomAxiosRequestConfig);
      return res.data;
    } catch (error) {
      return this.handleError<T>(error);
    }
  }

  // FormData goes through expo/fetch, so it needs its own auth + refresh-and-retry handling.
  private async sendFormData<T>(
    method: 'POST' | 'PATCH',
    endpoint: string,
    formData: FormData,
    requiresAuth: boolean
  ): Promise<ApiResponse<T>> {
    try {
      const send = (token: string | null) =>
        fetch(buildUrl(endpoint), {
          method,
          body: formData,
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });

      let response = await send(requiresAuth ? getAccessToken() : null);

      if (response.status === 401 && requiresAuth) {
        const newToken = await refreshAccessToken();
        if (!newToken) {
          expireSession();
        } else {
          response = await send(newToken);
        }
      }

      // Read as text first so a non-JSON error page doesn't crash JSON parsing
      const responseText = await response.text();
      let responseData;
      try {
        responseData = JSON.parse(responseText);
      } catch {
        console.error('❌ Server returned non-JSON response:', responseText);
        return {
          status: false,
          message: `Server Error (${response.status}): ${responseText.slice(0, 100)}`,
          errors: [],
          statusCode: response.status,
        };
      }

      if (!response.ok) {
        return {
          status: false,
          message: responseData.message || `HTTP ${response.status}`,
          errors: responseData.errors || [],
          statusCode: response.status,
          data: responseData.data,
        };
      }

      return responseData;
    } catch (error) {
      console.error(`❌ FormData ${method} error:`, error);
      return this.handleError<T>(error);
    }
  }

  // -----------------------------------------------------------
  // ERROR NORMALIZER
  // -----------------------------------------------------------
  private handleError<T>(error: any): ApiResponse<T> {
    const axiosErr = error as AxiosError<any>;
    return {
      status: false,
      message: axiosErr.response?.data?.message || axiosErr.message || 'Request failed',
      errors: axiosErr.response?.data?.errors || [],
      statusCode: axiosErr.response?.status,
      data: axiosErr.response?.data?.data,
    };
  }
}
export const apiclient = new ApiClient();
