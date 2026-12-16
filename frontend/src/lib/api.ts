import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
});

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let refreshPromise: Promise<void> | null = null;

const AUTH_EXEMPT_PATHS = [
  '/admin/auth/login',
  '/admin/auth/refresh',
  '/admin/auth/forgot-password',
  '/admin/auth/reset-password'
];

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableConfig | undefined;
    const requestUrl = originalRequest?.url || '';

    const isAdminRequest = requestUrl.includes('/admin/');
    const isAuthExempt = AUTH_EXEMPT_PATHS.some((path) => requestUrl.includes(path));

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      isAdminRequest &&
      !isAuthExempt
    ) {
      originalRequest._retry = true;

      try {
        if (!refreshPromise) {
          refreshPromise = api
            .post('/admin/auth/refresh')
            .then(() => undefined)
            .finally(() => {
              refreshPromise = null;
            });
        }

        await refreshPromise;
        return api(originalRequest);
      } catch (refreshError) {
        if (typeof window !== 'undefined') {
          const pathname = window.location.pathname;
          const isAuthPage =
            pathname === '/admin/login' ||
            pathname === '/admin/forgot-password' ||
            pathname === '/admin/reset-password';

          if (pathname.startsWith('/admin') && !isAuthPage) {
            window.location.href = `/admin/login?redirect=${encodeURIComponent(pathname)}`;
          }
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

/**
 * Safely extract numeric string from primitive or serialized Decimal128 ({ $numberDecimal }).
 */
export function formatDecimalValue(value: unknown, fallback = '0'): string {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : fallback;
  if (typeof value === 'string') return value || fallback;
  if (typeof value === 'object' && '$numberDecimal' in value) {
    return String((value as { $numberDecimal: string }).$numberDecimal || fallback);
  }
  return fallback;
}

export function toNumericValue(value: unknown): number {
  const num = parseFloat(formatDecimalValue(value, '0'));
  return Number.isFinite(num) ? num : 0;
}
