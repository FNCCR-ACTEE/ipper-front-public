import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { TokenService } from '@domains/authentication/token.service';
import { SwaggerAccessService } from './swagger-access.service';

describe('SwaggerAccessService', () => {
  let service: SwaggerAccessService;
  let tokenServiceMock: {
    isTokenExpired: Mock;
    refreshAccessToken: Mock;
    getToken: Mock;
  };
  let windowOpenSpy: Mock;

  beforeEach(() => {
    tokenServiceMock = {
      isTokenExpired: vi.fn().mockReturnValue(false),
      refreshAccessToken: vi.fn().mockResolvedValue('fresh-token'),
      getToken: vi.fn().mockReturnValue('current-token'),
    };

    TestBed.configureTestingModule({
      providers: [{ provide: TokenService, useValue: tokenServiceMock }],
    });
    service = TestBed.inject(SwaggerAccessService);
    windowOpenSpy = vi.spyOn(window, 'open').mockReturnValue(null) as unknown as Mock;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should open the docs page in a new tab', async () => {
    await service.openApiDocs();

    expect(windowOpenSpy).toHaveBeenCalledWith('/api/docs', '_blank');
  });

  it('should not refresh the token when it is still valid', async () => {
    await service.openApiDocs();

    expect(tokenServiceMock.refreshAccessToken).not.toHaveBeenCalled();
  });

  it('should refresh the token when it is expired', async () => {
    tokenServiceMock.isTokenExpired.mockReturnValue(true);

    await service.openApiDocs();

    expect(tokenServiceMock.refreshAccessToken).toHaveBeenCalled();
    expect(windowOpenSpy).toHaveBeenCalledWith('/api/docs', '_blank');
  });

  it('should open the partner docs page in a new tab without touching the token', () => {
    // GIVEN an expired user token
    tokenServiceMock.isTokenExpired.mockReturnValue(true);
    // WHEN the partner docs are opened
    service.openPartnerApiDocs();
    // THEN the page opens and the token is left alone (the partner API uses API keys)
    expect(windowOpenSpy).toHaveBeenCalledWith('/api/partner/docs', '_blank');
    expect(tokenServiceMock.refreshAccessToken).not.toHaveBeenCalled();
  });
});
