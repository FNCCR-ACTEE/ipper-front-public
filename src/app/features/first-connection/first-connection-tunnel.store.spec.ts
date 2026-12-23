import { ApplicationRef, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { Mock } from 'vitest';
import { User, USER_ROLE, UserRole } from '@domains/authentication/authentication.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { AdminDemandesAjoutApiService } from '@domains/admin/demandes-ajout/demandes-ajout.api';
import { TypeOP, VerifiedOp } from '@domains/op/op.models';
import { OpApiService } from '@domains/op/op.api';
import { ResolveUserOpUseCase } from '@domains/op/use-cases/resolveUserOp.usecase';
import { ContactFacade } from '@features/contact/contact.facade';
import { FirstConnectionTunnelStore } from './first-connection-tunnel.store';

describe('FirstConnectionTunnelStore', () => {
  const user = {
    id: 'user-1',
    email: 'ada@cerema.fr',
    prenom: 'Ada',
    nom: 'Lovelace',
    proconnectSiret: '13001831000017',
  } as User;

  let createDemandeCreationOp: Mock<() => Promise<unknown>>;
  let getDemandeCreationOpState: Mock<() => Promise<unknown>>;
  let getOp: Mock<(siren: string) => Promise<unknown>>;
  let verifyOrganizationList: Mock<(sirens: string[]) => Promise<VerifiedOp[]>>;
  let checkDeclarationEnfants: Mock<(opId: string) => Promise<unknown>>;
  let resolveUserOpExecute: Mock<(user: User) => Promise<unknown>>;
  let store: InstanceType<typeof FirstConnectionTunnelStore>;

  const whenStable = () => TestBed.inject(ApplicationRef).whenStable();

  beforeEach(async () => {
    createDemandeCreationOp = vi
      .fn<() => Promise<unknown>>()
      .mockResolvedValue({ requestedAt: '2026-09-23T10:15:00+00:00' });
    getDemandeCreationOpState = vi.fn<() => Promise<unknown>>().mockResolvedValue(null);
    getOp = vi.fn<(siren: string) => Promise<unknown>>().mockResolvedValue({
      id: '130018310',
      typeOp: TypeOP.AGENCE_ETAT,
      nom: 'CEREMA',
      children: [],
    });
    verifyOrganizationList = vi
      .fn<(sirens: string[]) => Promise<VerifiedOp[]>>()
      .mockResolvedValue([]);
    checkDeclarationEnfants = vi.fn<(opId: string) => Promise<unknown>>();
    resolveUserOpExecute = vi.fn<(user: User) => Promise<unknown>>().mockResolvedValue({
      siren: '130018310',
      op: {
        id: 'ext',
        typeOp: TypeOP.AGENCE_ETAT,
        nom: 'CEREMA',
        children: [],
      },
      journeyType: 'public_op_external',
      source: 'external_api',
    });
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        FirstConnectionTunnelStore,
        {
          provide: AuthenticationStore,
          useValue: {
            connectedUser: signal(user),
            firstConnectionSuccess: signal(false),
            firstConnectionError: signal(null),
          },
        },
        {
          provide: OpApiService,
          useValue: { getOp, verifyOrganizationList, checkDeclarationEnfants },
        },
        { provide: ContactFacade, useValue: {} },
        {
          provide: ResolveUserOpUseCase,
          useValue: { execute: resolveUserOpExecute },
        },
        {
          provide: AdminDemandesAjoutApiService,
          useValue: { createDemandeCreationOp, getDemandeCreationOpState },
        },
      ],
    });
    store = TestBed.inject(FirstConnectionTunnelStore);
    await store.loadOp(user);
    await whenStable();
  });

  it('should post a creation request for the unknown public organisation', async () => {
    await store.requestUnknownPublicOp();

    expect(createDemandeCreationOp).toHaveBeenCalledWith({
      siren: '130018310',
      nom: 'CEREMA',
      source: 'external_api',
      requestedById: 'user-1',
      requestedByEmail: 'ada@cerema.fr',
      requestedByPrenom: 'Ada',
      requestedByNom: 'Lovelace',
    });
  });

  it('should show the pending screen when a creation request is already waiting', async () => {
    getDemandeCreationOpState.mockResolvedValue(
      demandeState({ state: 'pending', requestedAt: '2026-09-01T00:00:00.000Z' }),
    );

    await store.loadOp(user);

    expect(store.journeyType()).toBe('public_op_external');
    expect(store.unknownPublicOpDemandeStatus()).toBe('pending');
    expect(store.detectedOrganisme()).toEqual({
      nom: 'CEREMA (API)',
      siren: '130 018 310',
    });
    expect(store.pendingDemandeCreatedAt()).toBe('2026-09-01T00:00:00.000Z');
  });

  it('should show the refused screen when the latest request was refused', async () => {
    getDemandeCreationOpState.mockResolvedValue(
      demandeState({ state: 'refused', requestedAt: '2026-09-02T00:00:00.000Z' }),
    );

    await store.loadOp(user);

    expect(store.journeyType()).toBe('public_op_external');
    expect(store.unknownPublicOpDemandeStatus()).toBe('refused');
  });

  it('should keep the resolved organisme when no creation request exists', async () => {
    await store.loadOp(user);

    expect(store.unknownPublicOpDemandeStatus()).toBe('none');
    expect(store.detectedOrganisme().nom).toBe('CEREMA');
    expect(store.pendingDemandeCreatedAt()).toBeNull();
  });

  it('should store the sending date once the request is created', async () => {
    await store.requestUnknownPublicOp();

    expect(store.pendingDemandeCreatedAt()).toBe('2026-09-23T10:15:00+00:00');
  });

  it('should open the usual identity journey when the request was accepted', async () => {
    getDemandeCreationOpState.mockResolvedValue(
      demandeState({ state: 'accepted', requestedAt: '2026-09-03T00:00:00.000Z' }),
    );

    await store.loadOp(user);

    expect(getOp).toHaveBeenCalledWith('130018310');
    expect(store.journeyType()).toBe('known_op');
    expect(store.totalSteps()).toBe(4);
    expect(store.unknownPublicOpDemandeStatus()).toBe('none');
  });

  describe('permissions', () => {
    it('should expose 3 permissions when the organisme has no children', () => {
      expect(store.hasChildren()).toBe(false);
      expect(store.permissions()).toHaveLength(3);
    });

    it('should allow only the first permission for members', () => {
      const allowed = store.permissions().filter((p) => p.allowedForMember);
      expect(allowed).toHaveLength(1);
      expect(allowed[0].label).toBe(
        'Consulter et compléter les données, selon vos droits',
      );
    });

    it('should add the adherentes line last when the organisme has children', async () => {
      resolveUserOpExecute.mockResolvedValue({
        siren: '130018310',
        op: {
          id: '130018310',
          typeOp: TypeOP.AGENCE_ETAT,
          nom: 'CEREMA',
          children: [
            { id: 'child-1', typeOp: TypeOP.COMMUNE, nom: 'COMMUNE FILLE', children: [] },
          ],
        },
        journeyType: 'known_op',
        source: 'database',
      });

      await store.loadOp(user);

      expect(store.hasChildren()).toBe(true);
      const permissions = store.permissions();
      expect(permissions).toHaveLength(4);
      expect(permissions[3]).toEqual({
        label: 'Déclarer / modifier la liste des collectivités adhérentes',
        allowedForMember: false,
      });
    });
  });

  describe('siren list verification', () => {
    const found = (siren: string): VerifiedOp => verifiedOp(siren, 'found');
    const unknown = (siren: string): VerifiedOp => verifiedOp(siren, 'error');

    describe('computed', () => {
      beforeEach(async () => {
        verifyOrganizationList.mockResolvedValue([
          found('111111111'),
          unknown('222222222'),
          found('333333333'),
        ]);
        await store.verifySirenList(['111111111', '222222222', '333333333']);
      });

      it('should count verified and unknown sirens', () => {
        expect(store.verifiedSirenCount()).toBe(2);
        expect(store.unknownSirenCount()).toBe(1);
      });

      it('should sort unknown sirens first while keeping their original index', () => {
        expect(store.sortedSirenResults().map((r) => [r.result.siren, r.index])).toEqual([
          ['222222222', 1],
          ['111111111', 0],
          ['333333333', 2],
        ]);
      });

      it('should only list the found organisations', () => {
        expect(store.formattedSirenList().map((op) => op.id)).toEqual([
          'op-111111111',
          'op-333333333',
        ]);
      });
    });

    describe('verifySirenList', () => {
      it('should strip spaces, call the API and store the results', async () => {
        verifyOrganizationList.mockResolvedValue([found('111111111')]);

        await store.verifySirenList(['111 111 111']);

        expect(verifyOrganizationList).toHaveBeenCalledWith(['111111111']);
        expect(store.rawSirenList()).toEqual(['111111111']);
        expect(store.sirenListToInvite()).toHaveLength(1);
        expect(store.sirenVerified()).toBe(true);
        expect(store.isLoading()).toBe(false);
      });

      it('should set an error and stay unverified when the API fails', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        verifyOrganizationList.mockRejectedValue(new Error('boom'));

        await store.verifySirenList(['111111111']);

        expect(store.sirenVerified()).toBe(false);
        expect(store.isLoading()).toBe(false);
        expect(store.error()).toBe(
          'La vérification des SIREN a échoué. Merci de réessayer.',
        );
      });
    });

    describe('editSirenList', () => {
      it('should go back to the input with the verified sirens as raw list', async () => {
        verifyOrganizationList.mockResolvedValue([
          found('111111111'),
          unknown('222222222'),
        ]);
        await store.verifySirenList(['111111111', '222222222']);

        store.editSirenList();

        expect(store.sirenVerified()).toBe(false);
        expect(store.rawSirenList()).toEqual(['111111111', '222222222']);
      });
    });

    describe('correctSiren', () => {
      beforeEach(async () => {
        verifyOrganizationList.mockResolvedValue([
          found('111111111'),
          unknown('222222222'),
        ]);
        await store.verifySirenList(['111111111', '222222222']);
        verifyOrganizationList.mockClear();
      });

      it('should replace the erroneous row when the corrected siren is found', async () => {
        verifyOrganizationList.mockResolvedValue([found('444444444')]);

        expect(await store.correctSiren(1, '444444444')).toBeNull();

        expect(verifyOrganizationList).toHaveBeenCalledWith(['444444444']);
        expect(store.sirenListToInvite().map((r) => r.siren)).toEqual([
          '111111111',
          '444444444',
        ]);
        expect(store.rawSirenList()).toEqual(['111111111', '444444444']);
        expect(store.unknownSirenCount()).toBe(0);
        expect(store.verifyingSirenIndexes()).toEqual([]);
      });

      it('should keep the row unchanged when the corrected siren is still unknown', async () => {
        verifyOrganizationList.mockResolvedValue([unknown('555555555')]);

        await store.correctSiren(1, '555555555');

        expect(store.sirenListToInvite().map((r) => r.siren)).toEqual([
          '111111111',
          '222222222',
        ]);
        expect(store.verifyingSirenIndexes()).toEqual([]);
      });

      it('should remove the corrected row when the siren is already on another row', async () => {
        expect(await store.correctSiren(1, '111 111 111')).toBe('111111111');

        expect(verifyOrganizationList).not.toHaveBeenCalled();
        expect(store.sirenListToInvite().map((r) => r.siren)).toEqual(['111111111']);
        expect(store.rawSirenList()).toEqual(['111111111']);
        expect(store.verifiedSirenCount()).toBe(1);
        expect(store.unknownSirenCount()).toBe(0);
      });

      it('should remove the corrected row when the API returns a siren already listed', async () => {
        verifyOrganizationList.mockResolvedValue([found('111111111')]);

        expect(await store.correctSiren(1, '444444444')).toBe('111111111');

        expect(store.sirenListToInvite().map((r) => r.siren)).toEqual(['111111111']);
        expect(store.verifiedSirenCount()).toBe(1);
        expect(store.verifyingSirenIndexes()).toEqual([]);
      });

      it('should not replace a row that is already found', async () => {
        verifyOrganizationList.mockResolvedValue([found('444444444')]);

        await store.correctSiren(0, '444444444');

        expect(store.sirenListToInvite()[0].siren).toBe('111111111');
      });

      it('should release the index when the API fails', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        verifyOrganizationList.mockRejectedValue(new Error('boom'));

        await store.correctSiren(1, '444444444');

        expect(store.verifyingSirenIndexes()).toEqual([]);
        expect(store.sirenListToInvite()[1].siren).toBe('222222222');
      });

      it('should ignore a correction already in progress for the same index', async () => {
        let resolve!: (value: VerifiedOp[]) => void;
        verifyOrganizationList.mockReturnValue(
          new Promise<VerifiedOp[]>((r) => (resolve = r)),
        );

        const first = store.correctSiren(1, '444444444');
        expect(store.verifyingSirenIndexes()).toEqual([1]);
        await store.correctSiren(1, '444444444');
        resolve([found('444444444')]);
        await first;

        expect(verifyOrganizationList).toHaveBeenCalledTimes(1);
      });
    });

    describe('correctSiren while a row is removed', () => {
      let resolve!: (value: VerifiedOp[]) => void;

      beforeEach(async () => {
        verifyOrganizationList.mockResolvedValue([
          unknown('111111111'),
          unknown('222222222'),
          unknown('333333333'),
        ]);
        await store.verifySirenList(['111111111', '222222222', '333333333']);
        verifyOrganizationList.mockReturnValue(
          new Promise<VerifiedOp[]>((r) => (resolve = r)),
        );
      });

      it('should apply the result to the same row and move the spinner with it', async () => {
        const pending = store.correctSiren(2, '444444444');

        store.removeOp(0);
        expect(store.verifyingSirenIndexes()).toEqual([1]);

        resolve([found('444444444')]);
        await pending;

        expect(store.sirenListToInvite().map((r) => r.siren)).toEqual([
          '222222222',
          '444444444',
        ]);
        expect(store.verifyingSirenIndexes()).toEqual([]);
      });

      it('should drop the result when the corrected row was removed', async () => {
        const pending = store.correctSiren(1, '444444444');

        store.removeOp(1);
        expect(store.verifyingSirenIndexes()).toEqual([]);

        resolve([found('444444444')]);
        await pending;

        expect(store.sirenListToInvite().map((r) => r.siren)).toEqual([
          '111111111',
          '333333333',
        ]);
        expect(store.verifyingSirenIndexes()).toEqual([]);
      });
    });

    describe('removeOp', () => {
      it('should remove the row and keep the raw list in sync', async () => {
        verifyOrganizationList.mockResolvedValue([
          found('111111111'),
          unknown('222222222'),
          found('333333333'),
        ]);
        await store.verifySirenList(['111111111', '222222222', '333333333']);

        store.removeOp(1);

        expect(store.sirenListToInvite().map((r) => r.siren)).toEqual([
          '111111111',
          '333333333',
        ]);
        expect(store.rawSirenList()).toEqual(['111111111', '333333333']);
      });
    });
  });

  describe('showDeclarationCta', () => {
    async function prepareSuccess(
      role: UserRole,
      status: 'accepted' | null = null,
    ): Promise<void> {
      checkDeclarationEnfants.mockResolvedValue({
        opId: '130018310',
        declarationValidee: status === 'accepted',
        status,
      });
      store.setSelectedRole(role);
      store.setManageDescendants(true);
      await store.checkDeclarationEnfant('130018310');
    }

    it('should offer the declaration to an administrator when nothing is declared', async () => {
      await prepareSuccess(USER_ROLE.ADMIN);

      expect(store.showDeclarationCta()).toBe(true);
    });

    it('should never offer the declaration to a member', async () => {
      await prepareSuccess(USER_ROLE.USER);

      expect(store.showDeclarationCta()).toBe(false);
    });

    it('should not offer the declaration when the list is already accepted', async () => {
      await prepareSuccess(USER_ROLE.ADMIN, 'accepted');

      expect(store.showDeclarationCta()).toBe(false);
    });
  });
});

function verifiedOp(siren: string, status: 'found' | 'error'): VerifiedOp {
  return {
    input: siren,
    siren,
    status,
    op: {
      id: `op-${siren}`,
      typeOp: TypeOP.COMMUNE,
      nom: `OP ${siren}`,
      children: [],
    },
  };
}

function demandeState(overrides: { state: string; requestedAt: string }) {
  return {
    siren: '130018310',
    nom: 'CEREMA (API)',
    requestedByMe: true,
    ...overrides,
  };
}
