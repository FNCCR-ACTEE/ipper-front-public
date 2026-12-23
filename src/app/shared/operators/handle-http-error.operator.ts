import { HttpErrorResponse } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Action } from '@ngrx/store';

/**
 * Reusable operator for handling HTTP errors in NgRx effects
 * Provides consistent error logging and fallback action dispatching
 */
export function handleHttpError<T>(fallbackAction: () => Action) {
  return (source: Observable<T>) =>
    source.pipe(
      catchError((error: HttpErrorResponse) => {
        // Centralized error logging
        console.error('HTTP Error:', {
          status: error.status,
          message: error.message,
          url: error.url,
          error: error.error,
        });

        // TODO: Add centralized error reporting service here if needed
        // this.errorReportingService.reportError(error);

        return of(fallbackAction());
      }),
    );
}

/**
 * Variant for effects that need access to the error details
 */
export function handleHttpErrorWithDetails<T>(
  fallbackActionCreator: (error: HttpErrorResponse) => Action,
) {
  return (source: Observable<T>) =>
    source.pipe(
      catchError((error: HttpErrorResponse) => {
        console.error('HTTP Error:', {
          status: error.status,
          message: error.message,
          url: error.url,
          error: error.error,
        });

        return of(fallbackActionCreator(error));
      }),
    );
}
