import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  convertToParamMap,
  Router,
  UrlTree,
} from '@angular/router';
import { OpApiService } from '@domains/op/op.api';
import {
  DeclarationEnfantResponse,
  DeclarationEnfantStatus,
} from '@domains/op/op.models';
import { ScenarioCollectivitesAdherentes } from '@features/collectivites-adherentes/collectivites-adherentes.scenario';
import { declarationPerimetreGuard } from './declaration-perimetre.guard';

const OP_ID = '200000172';

function routeWithId(id: string | null): ActivatedRouteSnapshot {
  return {
    paramMap: convertToParamMap(id ? { id } : {}),
    parent: null,
  } as unknown as ActivatedRouteSnapshot;
}

function statusResponse(
  partial: Pick<DeclarationEnfantResponse, 'status' | 'declaree' | 'isAdmin'>,
): DeclarationEnfantResponse {
  return {
    opId: OP_ID,
    declarationValidee: partial.status === 'accepted',
    ...partial,
  };
}

describe('declarationPerimetreGuard', () => {
  let checkDeclarationEnfants: Mock;
  let router: Router;

  function runGuard(id: string | null = OP_ID): Promise<boolean | UrlTree> {
    return TestBed.runInInjectionContext(
      () =>
        declarationPerimetreGuard(routeWithId(id), null!) as Promise<boolean | UrlTree>,
    );
  }

  beforeEach(() => {
    checkDeclarationEnfants = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: OpApiService, useValue: { checkDeclarationEnfants } }],
    });
    router = TestBed.inject(Router);
  });

  const ACCESS_ALLOWED: {
    label: string;
    status: DeclarationEnfantStatus;
    declaree: boolean | null;
  }[] = [
    { label: 'organisme sans collectivités', status: null, declaree: null },
    {
      label: ScenarioCollectivitesAdherentes.UNDECLARED_ADMIN,
      status: null,
      declaree: false,
    },
    {
      label: 'import back-office, non déclaré par un utilisateur',
      status: 'accepted',
      declaree: false,
    },
    {
      label: `${ScenarioCollectivitesAdherentes.DECLARED_ADMIN} (mode « Modifier »)`,
      status: 'accepted',
      declaree: true,
    },
    { label: 'ancienne déclaration en attente', status: 'pending', declaree: false },
    { label: 'déclaration refusée', status: 'refused', declaree: false },
  ];

  for (const { label, status, declaree } of ACCESS_ALLOWED) {
    it(`should allow an administrator: ${label}`, async () => {
      checkDeclarationEnfants.mockResolvedValue(
        statusResponse({ status, declaree, isAdmin: true }),
      );

      expect(await runGuard()).toBe(true);
      expect(checkDeclarationEnfants).toHaveBeenCalledWith(OP_ID);
    });
  }

  const MEMBER_REDIRECTED: {
    label: string;
    status: DeclarationEnfantStatus;
    declaree: boolean | null;
  }[] = [
    {
      label: '1ère connexion, organisme sans collectivités',
      status: null,
      declaree: null,
    },
    {
      label: `${ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITH_ADMIN} / ${ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITHOUT_ADMIN}`,
      status: null,
      declaree: false,
    },
    {
      label: 'import back-office, non déclaré par un utilisateur',
      status: 'accepted',
      declaree: false,
    },
    {
      label: ScenarioCollectivitesAdherentes.DECLARED_USER,
      status: 'accepted',
      declaree: true,
    },
    { label: 'ancienne déclaration en attente', status: 'pending', declaree: false },
    { label: 'déclaration refusée', status: 'refused', declaree: false },
  ];

  for (const { label, status, declaree } of MEMBER_REDIRECTED) {
    it(`should redirect a non-admin member to the OP home page: ${label}`, async () => {
      checkDeclarationEnfants.mockResolvedValue(
        statusResponse({ status, declaree, isAdmin: false }),
      );

      const result = await runGuard();

      expect(router.serializeUrl(result as UrlTree)).toBe(`/app/${OP_ID}/accueil`);
    });
  }

  it('should redirect to the OP list when the route has no OP id', async () => {
    const result = await runGuard(null);

    expect(router.serializeUrl(result as UrlTree)).toBe('/organismes-publics');
    expect(checkDeclarationEnfants).not.toHaveBeenCalled();
  });
});
