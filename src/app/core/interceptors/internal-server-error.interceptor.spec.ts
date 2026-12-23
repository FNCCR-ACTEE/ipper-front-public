import type { Mock, MockedObject } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse, HttpHandlerFn, HttpRequest } from '@angular/common/http';
import { Injector, runInInjectionContext } from '@angular/core';
import { NotificationService } from '@shared/components/notification/notification.service';
import { firstValueFrom, throwError } from 'rxjs';
import { internalServerErrorInterceptor } from './internal-server-error.interceptor';

describe('internalServerErrorInterceptor', () => {
  let notification: MockedObject<NotificationService>;
  let injector: Injector;
  let mockNext: Mock;

  beforeEach(() => {
    const notificationSpy = {
      error: vi.fn().mockName('NotificationService.error'),
    };

    TestBed.configureTestingModule({
      providers: [{ provide: NotificationService, useValue: notificationSpy }],
    });

    notification = TestBed.inject(
      NotificationService,
    ) as MockedObject<NotificationService>;
    injector = TestBed.inject(Injector);
    mockNext = vi.fn();
  });

  function runInterceptor(request: HttpRequest<unknown>, next: HttpHandlerFn) {
    return runInInjectionContext(injector, () =>
      internalServerErrorInterceptor(request, next),
    );
  }

  async function expectPropagatedError(status: number): Promise<void> {
    const request = new HttpRequest('GET', '/api/v1/config');
    mockNext.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status, url: request.url })),
    );

    await expect(
      firstValueFrom(runInterceptor(request, mockNext)),
    ).rejects.toBeInstanceOf(HttpErrorResponse);
  }

  it('should notify on 500 responses', async () => {
    await expectPropagatedError(500);

    expect(notification.error).toHaveBeenCalledTimes(1);
    expect(notification.error).toHaveBeenCalledWith({
      description: 'Le serveur rencontre un problème, contactez votre administrateur.',
    });
  });

  for (const status of [502, 503, 504]) {
    it(`should notify that the server is unavailable on ${status} responses`, async () => {
      await expectPropagatedError(status);

      expect(notification.error).toHaveBeenCalledTimes(1);
      expect(notification.error).toHaveBeenCalledWith({
        description: 'Le serveur est momentanément indisponible, veuillez réessayer.',
      });
    });
  }

  it('should not notify on other error statuses', async () => {
    await expectPropagatedError(404);

    expect(notification.error).not.toHaveBeenCalled();
  });
});
