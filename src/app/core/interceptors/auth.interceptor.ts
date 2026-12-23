import { inject } from '@angular/core';
import {
  HttpRequest,
  HttpEvent,
  HttpErrorResponse,
  HttpHandlerFn,
} from '@angular/common/http';
import { BehaviorSubject, Observable, from, throwError } from 'rxjs';
import { catchError, filter, switchMap, take } from 'rxjs/operators';
import { Router } from '@angular/router';
import { TokenService } from '@domains/authentication/token.service';
import { isOrganismeExcluErrorBody } from '@domains/authentication/authentication.utils';
import { SKIP_AUTH_ERROR_HANDLING } from './auth-context.tokens';

/**
 * Shared state for request queuing during token refresh.
 * These variables are shared across all interceptor calls.
 */
let isRefreshing = false;
const refreshSubject$ = new BehaviorSubject<string | null>(null);

/**
 * HTTP interceptor that handles authentication and token refresh.
 *
 * Implements OAuth2 refresh token flow with:
 * - Automatic token injection for authenticated requests
 * - Reactive refresh on 401 errors (delegated to TokenService)
 * - Request queuing during refresh to prevent duplicate refresh calls
 * - Automatic retry of failed requests after successful refresh
 */
export function authInterceptor(
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
): Observable<HttpEvent<unknown>> {
  const router = inject(Router);
  const tokenService = inject(TokenService);

  // Skip auth handling for login endpoint
  if (req.url.includes('/login')) {
    return next(req).pipe(
      catchError((error: unknown) => {
        if (
          error instanceof HttpErrorResponse &&
          !isOrganismeExcluErrorBody(error.error)
        ) {
          router.navigate(['login']);
        }
        return throwError(() => error);
      }),
    );
  }

  // Skip auth handling for refresh endpoint - pass through without auth headers
  if (req.url.includes('/refresh')) {
    return next(req);
  }

  // Skip auth for public APIs
  if (
    req.url.includes('data.geopf.fr') ||
    req.url.includes('rnb-api.beta.gouv.fr') ||
    req.url.includes('geo.api.gouv.fr')
  ) {
    return next(req);
  }

  // Add auth headers to the request
  const token = tokenService.getToken();
  const authReq = req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`,
    },
  });

  // Skip 401 handling for requests that opt out (e.g. tryLogin / getCurrentUser)
  if (req.context.get(SKIP_AUTH_ERROR_HANDLING)) {
    return next(authReq);
  }

  return next(authReq).pipe(
    catchError((error: unknown) => {
      // Only handle HttpErrorResponse
      if (!(error instanceof HttpErrorResponse)) {
        return throwError(() => error);
      }

      // Only handle 401 errors for refresh
      if (error.status !== 401) {
        return throwError(() => error);
      }

      // Handle 401 - attempt token refresh
      return handle401Error(req, next, tokenService);
    }),
  );
}

/**
 * Handles 401 errors by delegating token refresh to TokenService,
 * then retrying the original request with the new token.
 * Uses request queuing to prevent duplicate refresh calls.
 */
function handle401Error(
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
  tokenService: TokenService,
): Observable<HttpEvent<unknown>> {
  // If not already refreshing, initiate refresh via TokenService
  if (!isRefreshing) {
    isRefreshing = true;
    refreshSubject$.next(null);

    return from(tokenService.refreshAccessToken()).pipe(
      switchMap((newToken) => {
        isRefreshing = false;

        if (!newToken) {
          return throwError(
            () => new HttpErrorResponse({ status: 401, statusText: 'Refresh failed' }),
          );
        }

        refreshSubject$.next(newToken);

        const retryReq = req.clone({
          setHeaders: { Authorization: `Bearer ${newToken}` },
        });
        return next(retryReq);
      }),
    );
  }

  // If already refreshing, queue this request
  // Wait for the refresh to complete, then retry with new token
  return refreshSubject$.pipe(
    filter((token): token is string => token !== null),
    take(1),
    switchMap((newToken) => {
      const retryReq = req.clone({
        setHeaders: { Authorization: `Bearer ${newToken}` },
      });
      return next(retryReq);
    }),
  );
}
