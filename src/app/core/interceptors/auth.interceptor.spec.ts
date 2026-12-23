import type { Mock, MockedObject } from 'vitest';
import { TestBed } from '@angular/core/testing';
import {
  HttpErrorResponse,
  HttpHandlerFn,
  HttpHeaders,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { Injector, runInInjectionContext } from '@angular/core';
import { TokenService } from '@domains/authentication/token.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let router: MockedObject<Router>;
  let tokenService: MockedObject<TokenService>;
  let mockNext: Mock;
  let injector: Injector;

  beforeEach(() => {
    const routerSpy = {
      navigate: vi.fn().mockName('Router.navigate'),
    };
    const tokenServiceSpy = {
      getToken: vi.fn().mockName('TokenService.getToken'),
      clearToken: vi.fn().mockName('TokenService.clearToken'),
      getRefreshToken: vi.fn().mockName('TokenService.getRefreshToken'),
      refreshAccessToken: vi.fn().mockName('TokenService.refreshAccessToken'),
    };

    // Default token service behavior
    tokenServiceSpy.getToken.mockReturnValue('test-token');
    tokenServiceSpy.getRefreshToken.mockReturnValue('test-refresh-token');
    tokenServiceSpy.refreshAccessToken.mockReturnValue(
      Promise.resolve('new-access-token'),
    );

    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: routerSpy },
        { provide: TokenService, useValue: tokenServiceSpy },
      ],
    });

    router = TestBed.inject(Router) as MockedObject<Router>;
    tokenService = TestBed.inject(TokenService) as MockedObject<TokenService>;
    injector = TestBed.inject(Injector);
    mockNext = vi.fn();

    localStorage.clear();
  });

  function runInterceptor(request: HttpRequest<unknown>, next: HttpHandlerFn) {
    return runInInjectionContext(injector, () => authInterceptor(request, next));
  }

  describe('Login requests', () => {
    it('should handle login request errors by navigating to login', async () => {
      const request = new HttpRequest('POST', '/api/login', {});
      const errorResponse = new HttpErrorResponse({
        status: 401,
        statusText: 'Unauthorized',
      });

      mockNext.mockReturnValue(throwError(() => errorResponse));

      runInterceptor(request, mockNext).subscribe({
        error: () => {
          expect(router.navigate).toHaveBeenCalledWith(['login']);
        },
      });
    });

    it('should pass through login requests without adding auth headers', async () => {
      const request = new HttpRequest('POST', '/api/login', {});
      mockNext.mockReturnValue(of({ type: 4 } as HttpResponse<unknown>));

      runInterceptor(request, mockNext).subscribe(() => {
        const interceptedRequest = vi.mocked(mockNext).mock.lastCall![0];
        expect(interceptedRequest.headers.has('Authorization')).toBe(false);
      });
    });

    it('should handle non-HttpErrorResponse errors in login requests', async () => {
      const request = new HttpRequest('POST', '/api/login', {});
      const genericError = new Error('Network error');

      mockNext.mockReturnValue(throwError(() => genericError));

      runInterceptor(request, mockNext).subscribe({
        error: (error: unknown) => {
          expect(error).toBe(genericError);
          expect(router.navigate).not.toHaveBeenCalled();
        },
      });
    });
  });

  describe('Refresh endpoint requests', () => {
    it('should pass refresh requests through without auth headers', async () => {
      const request = new HttpRequest('POST', '/api/v1/auth/refresh', {});
      mockNext.mockReturnValue(of({ type: 4 } as HttpResponse<unknown>));

      runInterceptor(request, mockNext).subscribe(() => {
        const interceptedRequest = vi.mocked(mockNext).mock.lastCall![0];
        expect(interceptedRequest.headers.has('Authorization')).toBe(false);
      });
    });
  });

  describe('Public API requests', () => {
    it('should skip auth for data.geopf.fr', async () => {
      const request = new HttpRequest('GET', 'https://data.geopf.fr/api/data', {});
      mockNext.mockReturnValue(of({ type: 4 } as HttpResponse<unknown>));

      runInterceptor(request, mockNext).subscribe(() => {
        const interceptedRequest = vi.mocked(mockNext).mock.lastCall![0];
        expect(interceptedRequest.headers.has('Authorization')).toBe(false);
        expect(interceptedRequest.withCredentials).toBeFalsy();
      });
    });

    it('should skip auth for rnb-api.beta.gouv.fr', async () => {
      const request = new HttpRequest('GET', 'https://rnb-api.beta.gouv.fr/api/data', {});
      mockNext.mockReturnValue(of({ type: 4 } as HttpResponse<unknown>));

      runInterceptor(request, mockNext).subscribe(() => {
        const interceptedRequest = vi.mocked(mockNext).mock.lastCall![0];
        expect(interceptedRequest.headers.has('Authorization')).toBe(false);
      });
    });

    it('should skip auth for geo.api.gouv.fr', async () => {
      const request = new HttpRequest('GET', 'https://geo.api.gouv.fr/communes', {});
      mockNext.mockReturnValue(of({ type: 4 } as HttpResponse<unknown>));

      runInterceptor(request, mockNext).subscribe(() => {
        const interceptedRequest = vi.mocked(mockNext).mock.lastCall![0];
        expect(interceptedRequest.headers.has('Authorization')).toBe(false);
      });
    });
  });

  describe('Authenticated requests', () => {
    it('should add Authorization header with token from TokenService', async () => {
      tokenService.getToken.mockReturnValue('test-jwt-token');

      const request = new HttpRequest('GET', '/api/data', {});
      mockNext.mockReturnValue(of({ type: 4 } as HttpResponse<unknown>));

      runInterceptor(request, mockNext).subscribe(() => {
        const interceptedRequest = vi.mocked(mockNext).mock.lastCall![0];
        expect(interceptedRequest.headers.get('Authorization')).toBe(
          'Bearer test-jwt-token',
        );
      });
    });

    it('should handle null token gracefully', async () => {
      tokenService.getToken.mockReturnValue(null);

      const request = new HttpRequest('GET', '/api/data', {});
      mockNext.mockReturnValue(of({ type: 4 } as HttpResponse<unknown>));

      runInterceptor(request, mockNext).subscribe(() => {
        const interceptedRequest = vi.mocked(mockNext).mock.lastCall![0];
        expect(interceptedRequest.headers.get('Authorization')).toBe('Bearer null');
      });
    });

    it('should not intercept non-401 errors', async () => {
      const request = new HttpRequest('GET', '/api/data', {});
      const errorResponse = new HttpErrorResponse({
        status: 500,
        statusText: 'Internal Server Error',
      });

      mockNext.mockReturnValue(throwError(() => errorResponse));

      runInterceptor(request, mockNext).subscribe({
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(500);
          expect(router.navigate).not.toHaveBeenCalled();
          expect(tokenService.refreshAccessToken).not.toHaveBeenCalled();
        },
      });
    });

    it('should preserve existing request headers while adding Authorization', async () => {
      tokenService.getToken.mockReturnValue('test-token');

      const request = new HttpRequest(
        'POST',
        '/api/data',
        {},
        {
          headers: new HttpHeaders({
            'Content-Type': 'application/json',
            'Custom-Header': 'value',
          }),
        },
      );
      mockNext.mockReturnValue(of({ type: 4 } as HttpResponse<unknown>));

      runInterceptor(request, mockNext).subscribe(() => {
        const interceptedRequest = vi.mocked(mockNext).mock.lastCall![0];
        expect(interceptedRequest.headers.get('Content-Type')).toBe('application/json');
        expect(interceptedRequest.headers.get('Custom-Header')).toBe('value');
        expect(interceptedRequest.headers.get('Authorization')).toBe('Bearer test-token');
      });
    });
  });

  describe('Token refresh on 401', () => {
    it('should delegate token refresh to TokenService on 401', async () => {
      tokenService.refreshAccessToken.mockReturnValue(
        Promise.resolve('new-access-token'),
      );

      const request = new HttpRequest('GET', '/api/data', {});
      const errorResponse = new HttpErrorResponse({
        status: 401,
        statusText: 'Unauthorized',
      });

      let callCount = 0;
      mockNext.mockImplementation(() => {
        callCount++;
        if (callCount === 1) {
          return throwError(() => errorResponse);
        }
        return of({ type: 4 } as HttpResponse<unknown>);
      });

      runInterceptor(request, mockNext).subscribe({
        next: () => {
          expect(tokenService.refreshAccessToken).toHaveBeenCalled();
        },
      });
    });

    it('should retry original request with new token after successful refresh', async () => {
      tokenService.refreshAccessToken.mockReturnValue(
        Promise.resolve('new-access-token'),
      );

      const request = new HttpRequest('GET', '/api/data', {});
      const errorResponse = new HttpErrorResponse({
        status: 401,
        statusText: 'Unauthorized',
      });

      let callCount = 0;
      mockNext.mockImplementation((req: HttpRequest<unknown>) => {
        callCount++;
        if (callCount === 1) {
          return throwError(() => errorResponse);
        }
        expect(req.headers.get('Authorization')).toBe('Bearer new-access-token');
        return of({ type: 4 } as HttpResponse<unknown>);
      });

      runInterceptor(request, mockNext).subscribe({
        next: () => {
          expect(callCount).toBe(2);
        },
      });
    });

    it('should emit error when refresh returns null', async () => {
      tokenService.refreshAccessToken.mockReturnValue(Promise.resolve(null));

      const request = new HttpRequest('GET', '/api/data', {});
      const errorResponse = new HttpErrorResponse({
        status: 401,
        statusText: 'Unauthorized',
      });

      mockNext.mockReturnValue(throwError(() => errorResponse));

      runInterceptor(request, mockNext).subscribe({
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(401);
        },
      });
    });

    it('should not attempt refresh for login endpoint on 401', async () => {
      const request = new HttpRequest('POST', '/api/v1/auth/login', {});
      const errorResponse = new HttpErrorResponse({
        status: 401,
        statusText: 'Unauthorized',
      });

      mockNext.mockReturnValue(throwError(() => errorResponse));

      runInterceptor(request, mockNext).subscribe({
        error: () => {
          expect(tokenService.refreshAccessToken).not.toHaveBeenCalled();
          expect(router.navigate).toHaveBeenCalledWith(['login']);
        },
      });
    });
  });
});
