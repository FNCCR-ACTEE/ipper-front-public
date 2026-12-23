import { HttpErrorResponse } from '@angular/common/http';

const API_VERSION = 'v1';

/**
 * Base API service utility class for constructing versioned API URLs.
 *
 * URLs are relative (same-origin): the API is reached through the local dev
 * proxy or Traefik's PathPrefix(/api) in deployed environments.
 *
 * @example
 * // Using the default version
 * const url = ApiBaseService.buildApiUrl('auth/login');
 * // Returns: '/api/v1/auth/login'
 * @example
 * // Using a specific version
 * const url = ApiBaseService.buildApiUrl('users', 'v2');
 * // Returns: '/api/v2/users'
 */
export interface HttpError<TDetail = unknown> extends HttpErrorResponse {
  error: TDetail;
}

/** Forme du body d'erreur renvoyé par l'API backend. */
export interface ApiErrorDetail {
  message: string;
  name: string;
  status_code: number;
}

export class ApiBaseService {
  static isHttpError<TDetail = unknown>(
    err: unknown,
    status?: number,
  ): err is HttpError<TDetail> {
    const isError = typeof err === 'object' && err !== null && 'status' in err;
    if (!isError) return false;
    return status === undefined || (err as HttpError).status === status;
  }
  /**
   * Builds a versioned API URL
   *
   * @param endpoint - The API endpoint path (without leading slash)
   * @param version - Optional API version override (defaults to v1)
   * @returns The complete API URL with version prefix
   */
  static buildApiUrl(endpoint: string, version?: string): string {
    const apiVersion = version || API_VERSION;
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
    return `/api/${apiVersion}/${cleanEndpoint}`;
  }
}
