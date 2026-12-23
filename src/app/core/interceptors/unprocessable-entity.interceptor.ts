import { inject } from '@angular/core';
import {
  HttpRequest,
  HttpEvent,
  HttpErrorResponse,
  HttpHandlerFn,
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { NotificationService } from '@shared/components/notification/notification.service';
import { SKIP_UNPROCESSABLE_ENTITY_NOTIFICATION } from './http-error-context.tokens';

export function unprocessableEntityInterceptor(
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
): Observable<HttpEvent<unknown>> {
  const notification = inject(NotificationService);
  const skipNotification = req.context.get(SKIP_UNPROCESSABLE_ENTITY_NOTIFICATION);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (
        !skipNotification &&
        error instanceof HttpErrorResponse &&
        error.status === 422
      ) {
        notification.error({ description: 'Les données envoyées sont invalides.' });
      }
      return throwError(() => error);
    }),
  );
}
