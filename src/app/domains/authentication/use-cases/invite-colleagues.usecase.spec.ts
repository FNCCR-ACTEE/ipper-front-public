import type { Mock } from 'vitest';
import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { InviteColleaguesStatus } from '../authentication.models';
import { AuthenticationStore } from '../authentication.store';
import { InviteColleaguesUseCase } from './invite-colleagues.usecase';

describe('InviteColleaguesUseCase', () => {
  let useCase: InviteColleaguesUseCase;
  let sendInvitations: Mock;

  beforeEach(() => {
    sendInvitations = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: AuthenticationStore, useValue: { sendInvitations } }],
    });
    useCase = TestBed.inject(InviteColleaguesUseCase);
  });

  it('should send each address once', async () => {
    sendInvitations.mockResolvedValue({
      status: 'success',
      value: { total: 1, queued: 1, failedEmails: [] },
    });

    const outcome = await useCase.execute(['agent@commune.fr', ' Agent@commune.fr']);

    expect(sendInvitations).toHaveBeenCalledWith(['agent@commune.fr']);
    expect(outcome).toEqual({
      status: InviteColleaguesStatus.SENT,
      sentCount: 1,
      failedEmails: [],
    });
  });

  it('should return the refused addresses', async () => {
    sendInvitations.mockResolvedValue({
      status: 'success',
      value: { total: 2, queued: 1, failedEmails: ['b@commune.fr'] },
    });

    const outcome = await useCase.execute(['a@commune.fr', 'b@commune.fr']);

    expect(outcome.status).toBe(InviteColleaguesStatus.PARTIALLY_FAILED);
    expect(outcome.failedEmails).toEqual(['b@commune.fr']);
  });

  it('should be unavailable when the queue is down', async () => {
    sendInvitations.mockResolvedValue({
      status: 'error',
      error: new HttpErrorResponse({ status: 503 }),
    });

    const outcome = await useCase.execute(['a@commune.fr']);

    expect(outcome).toEqual({
      status: InviteColleaguesStatus.UNAVAILABLE,
      sentCount: 0,
      failedEmails: ['a@commune.fr'],
    });
  });
});
