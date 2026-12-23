import type { Mock } from 'vitest';
import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ConsentementsStore } from '@domains/consentements/consentements.store';
import { DeclarationsPerimetreStore } from '@domains/declarations-perimetre/declarations-perimetre.store';
import { ProposeAdminStatus } from '../admin-propositions.models';
import { AdminPropositionsStore } from '../admin-propositions.store';
import { ProposeAdminUseCase } from './propose-admin.usecase';

const OP_ID = '219400012';

describe('ProposeAdminUseCase', () => {
  let useCase: ProposeAdminUseCase;
  let proposeAdmin: Mock;
  let reloadStatut: Mock;
  let reloadBandeau: Mock;

  beforeEach(() => {
    proposeAdmin = vi.fn();
    reloadStatut = vi.fn();
    reloadBandeau = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: AdminPropositionsStore, useValue: { proposeAdmin } },
        { provide: DeclarationsPerimetreStore, useValue: { reloadStatut } },
        { provide: ConsentementsStore, useValue: { reloadBandeau } },
      ],
    });
    useCase = TestBed.inject(ProposeAdminUseCase);
  });

  it('should send each address once', async () => {
    proposeAdmin.mockResolvedValue({
      status: 'success',
      value: { total: 1, queued: 1, failedEmails: [] },
    });

    const outcome = await useCase.execute({
      opId: OP_ID,
      emails: ['maire@commune.fr', ' Maire@commune.fr'],
    });

    expect(proposeAdmin).toHaveBeenCalledWith({
      opId: OP_ID,
      emails: ['maire@commune.fr'],
    });
    expect(outcome).toEqual({
      status: ProposeAdminStatus.SENT,
      emails: ['maire@commune.fr'],
    });
  });

  it.each([
    { code: 409, reloads: 1 },
    { code: 422, reloads: 0 },
    { code: 503, reloads: 0 },
  ])(
    'should reload the status and the banner only on a 409: $code',
    async ({ code, reloads }) => {
      proposeAdmin.mockResolvedValue({
        status: 'error',
        error: new HttpErrorResponse({ status: code }),
      });

      await useCase.execute({ opId: OP_ID, emails: ['maire@commune.fr'] });

      expect(reloadStatut).toHaveBeenCalledTimes(reloads);
      expect(reloadBandeau).toHaveBeenCalledTimes(reloads);
    },
  );
});
