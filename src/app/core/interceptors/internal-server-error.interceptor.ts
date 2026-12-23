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

const ERROR_MESSAGES: Record<number, string> = {
  500: 'Le serveur rencontre un problème, contactez votre administrateur.',
  502: 'Le serveur est momentanément indisponible, veuillez réessayer.',
  503: 'Le serveur est momentanément indisponible, veuillez réessayer.',
  504: 'Le serveur est momentanément indisponible, veuillez réessayer.',
};

export function internalServerErrorInterceptor(
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
): Observable<HttpEvent<unknown>> {
  const notification = inject(NotificationService);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status in ERROR_MESSAGES) {
        notification.error({ description: ERROR_MESSAGES[error.status] });
        console.error(error);
      }
      return throwError(() => error);
    }),
  );
}
