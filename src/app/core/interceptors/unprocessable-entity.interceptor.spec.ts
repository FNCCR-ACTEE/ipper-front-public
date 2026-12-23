import type { Mock, MockedObject } from 'vitest';
import { TestBed } from '@angular/core/testing';
import {
  HttpContext,
  HttpErrorResponse,
  HttpHandlerFn,
  HttpRequest,
} from '@angular/common/http';
import { Injector, runInInjectionContext } from '@angular/core';
import { NotificationService } from '@shared/components/notification/notification.service';
import { firstValueFrom, throwError } from 'rxjs';
import { unprocessableEntityInterceptor } from './unprocessable-entity.interceptor';
import { SKIP_UNPROCESSABLE_ENTITY_NOTIFICATION } from './http-error-context.tokens';

describe('unprocessableEntityInterceptor', () => {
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
      unprocessableEntityInterceptor(request, next),
    );
  }

  function buildRequest(context?: HttpContext): HttpRequest<unknown> {
    return new HttpRequest('POST', '/api/v1/sites/1/verifier', null, { context });
  }

  async function expectPropagatedError(
    request: HttpRequest<unknown>,
    status: number,
  ): Promise<void> {
    mockNext.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status, url: request.url })),
    );

    await expect(
      firstValueFrom(runInterceptor(request, mockNext)),
    ).rejects.toBeInstanceOf(HttpErrorResponse);
  }

  it('should notify on 422 responses', async () => {
    await expectPropagatedError(buildRequest(), 422);

    expect(notification.error).toHaveBeenCalledTimes(1);
    expect(notification.error).toHaveBeenCalledWith({
      description: 'Les données envoyées sont invalides.',
    });
  });

  it('should not notify on 422 when the request opts out', async () => {
    const context = new HttpContext().set(SKIP_UNPROCESSABLE_ENTITY_NOTIFICATION, true);

    await expectPropagatedError(buildRequest(context), 422);

    expect(notification.error).not.toHaveBeenCalled();
  });

  it('should not notify on other error statuses', async () => {
    await expectPropagatedError(buildRequest(), 500);

    expect(notification.error).not.toHaveBeenCalled();
  });
});
