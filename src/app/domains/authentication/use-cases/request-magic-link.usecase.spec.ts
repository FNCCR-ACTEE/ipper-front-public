import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { AuthenticationApiService } from '../authentication.api';
import { RequestMagicLinkUseCase } from './request-magic-link.usecase';

describe('RequestMagicLinkUseCase', () => {
  let useCase: RequestMagicLinkUseCase;
  let apiSpy: { requestMagicLink: Mock };

  beforeEach(() => {
    apiSpy = {
      requestMagicLink: vi.fn().mockName('AuthenticationApiService.requestMagicLink'),
    };

    TestBed.configureTestingModule({
      providers: [
        RequestMagicLinkUseCase,
        { provide: AuthenticationApiService, useValue: apiSpy },
      ],
    });

    useCase = TestBed.inject(RequestMagicLinkUseCase);
  });

  it('should request a magic link for the given email', async () => {
    apiSpy.requestMagicLink.mockResolvedValue(undefined);

    await useCase.execute('user@fnccr.asso.fr');

    expect(apiSpy.requestMagicLink).toHaveBeenCalledWith('user@fnccr.asso.fr');
  });

  it('should propagate API errors', async () => {
    apiSpy.requestMagicLink.mockRejectedValue(new Error('API error'));

    await expect(useCase.execute('user@fnccr.asso.fr')).rejects.toThrowError('API error');
  });
});
