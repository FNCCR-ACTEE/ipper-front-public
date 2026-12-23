import { HttpErrorResponse } from '@angular/common/http';
import { throwError } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { Action } from '@ngrx/store';
import {
  handleHttpError,
  handleHttpErrorWithDetails,
} from './handle-http-error.operator';

// Mock actions for testing
const mockFallbackAction: Action = { type: 'TEST_FALLBACK' };
const mockErrorAction: Action = { type: 'TEST_ERROR' };

describe('handle-http-error.operator', () => {
  let testScheduler: TestScheduler;

  beforeEach(() => {
    testScheduler = new TestScheduler((actual, expected) => {
      expect(actual).toEqual(expected);
    });
    vi.spyOn(console, 'error'); // Suppress console errors during tests
  });

  describe('handleHttpError', () => {
    it('should pass through successful values without modification', () => {
      testScheduler.run(({ cold, expectObservable }) => {
        const source$ = cold('-a-b-c-|', { a: 1, b: 2, c: 3 });
        const expected = '-a-b-c-|';

        const result$ = source$.pipe(handleHttpError(() => mockFallbackAction));

        expectObservable(result$).toBe(expected, { a: 1, b: 2, c: 3 });
      });
    });

    it('should handle HttpErrorResponse and return fallback action', () => {
      testScheduler.run(({ cold, expectObservable }) => {
        const httpError = new HttpErrorResponse({
          error: { detail: 'Test error' },
          status: 500,
          statusText: 'Internal Server Error',
          url: 'http://test.com/api',
        });

        const source$ = cold('-a-#', { a: 1 }, httpError);
        const expected = '-a-(b|)';

        const result$ = source$.pipe(handleHttpError(() => mockFallbackAction));

        expectObservable(result$).toBe(expected, {
          a: 1,
          b: mockFallbackAction,
        });
      });
    });

    it('should call fallbackAction function when error occurs', () => {
      const fallbackActionSpy = vi.fn().mockReturnValue(mockFallbackAction);
      const httpError = new HttpErrorResponse({ status: 404 });

      const source$ = throwError(httpError);

      source$.pipe(handleHttpError(fallbackActionSpy)).subscribe();

      expect(fallbackActionSpy).toHaveBeenCalledTimes(1);

      expect(fallbackActionSpy).toHaveBeenCalledWith();
    });

    it('should log error details to console', () => {
      const httpError = new HttpErrorResponse({
        error: { detail: 'Test error message' },
        status: 401,
        statusText: 'Unauthorized',
        url: 'http://test.com/api/users',
      });

      const source$ = throwError(httpError);

      source$.pipe(handleHttpError(() => mockFallbackAction)).subscribe();

      expect(console.error).toHaveBeenCalledWith('HTTP Error:', {
        status: 401,
        message: httpError.message,
        url: 'http://test.com/api/users',
        error: { detail: 'Test error message' },
      });
    });

    it('should handle multiple errors in sequence', () => {
      testScheduler.run(({ cold, expectObservable }) => {
        const httpError1 = new HttpErrorResponse({ status: 404 });

        const source$ = cold('-#', {}, httpError1);
        const expected = '-(a|)';

        const result$ = source$.pipe(handleHttpError(() => mockFallbackAction));

        expectObservable(result$).toBe(expected, {
          a: mockFallbackAction,
        });
      });
    });
  });

  describe('handleHttpErrorWithDetails', () => {
    it('should pass through successful values without modification', () => {
      testScheduler.run(({ cold, expectObservable }) => {
        const source$ = cold('-a-b-c-|', {
          a: 'test',
          b: 'data',
          c: 'value',
        });
        const expected = '-a-b-c-|';

        const result$ = source$.pipe(handleHttpErrorWithDetails(() => mockErrorAction));

        expectObservable(result$).toBe(expected, {
          a: 'test',
          b: 'data',
          c: 'value',
        });
      });
    });

    it('should handle HttpErrorResponse and call fallback with error details', () => {
      const httpError = new HttpErrorResponse({
        error: { detail: 'Detailed error message' },
        status: 403,
        statusText: 'Forbidden',
        url: 'http://test.com/api/restricted',
      });

      const fallbackActionCreator = vi.fn().mockReturnValue(mockErrorAction);

      testScheduler.run(({ cold, expectObservable }) => {
        const source$ = cold('-a-#', { a: 'success' }, httpError);
        const expected = '-a-(b|)';

        const result$ = source$.pipe(handleHttpErrorWithDetails(fallbackActionCreator));

        expectObservable(result$).toBe(expected, {
          a: 'success',
          b: mockErrorAction,
        });
      });

      expect(fallbackActionCreator).toHaveBeenCalledWith(httpError);
    });

    it('should log error details to console with error info', () => {
      const httpError = new HttpErrorResponse({
        error: { detail: 'Access denied', code: 'FORBIDDEN' },
        status: 403,
        statusText: 'Forbidden',
        url: 'http://test.com/api/secure-endpoint',
      });

      const source$ = throwError(httpError);

      source$.pipe(handleHttpErrorWithDetails(() => mockErrorAction)).subscribe();

      expect(console.error).toHaveBeenCalledWith('HTTP Error:', {
        status: 403,
        message: httpError.message,
        url: 'http://test.com/api/secure-endpoint',
        error: { detail: 'Access denied', code: 'FORBIDDEN' },
      });
    });

    it('should create different actions based on error details', () => {
      const error401 = new HttpErrorResponse({ status: 401 });
      const error500 = new HttpErrorResponse({ status: 500 });

      const fallbackActionCreator = vi
        .fn()
        .mockImplementation((error: HttpErrorResponse) => ({
          type: `ERROR_${error.status}`,
          error: error.status,
        }));

      const source401$ = throwError(error401);
      const source500$ = throwError(error500);

      source401$.pipe(handleHttpErrorWithDetails(fallbackActionCreator)).subscribe();

      source500$.pipe(handleHttpErrorWithDetails(fallbackActionCreator)).subscribe();

      expect(fallbackActionCreator).toHaveBeenCalledTimes(2);
      expect(fallbackActionCreator).toHaveBeenCalledWith(error401);
      expect(fallbackActionCreator).toHaveBeenCalledWith(error500);
    });

    it('should handle non-HttpErrorResponse errors gracefully', () => {
      const genericError = new Error('Generic error');

      testScheduler.run(({ cold, expectObservable }) => {
        const source$ = cold('-#', {}, genericError);
        const expected = '-(a|)';

        const fallbackActionCreator = vi.fn().mockReturnValue(mockErrorAction);

        const result$ = source$.pipe(handleHttpErrorWithDetails(fallbackActionCreator));

        expectObservable(result$).toBe(expected, {
          a: mockErrorAction,
        });
      });
    });
  });
});
