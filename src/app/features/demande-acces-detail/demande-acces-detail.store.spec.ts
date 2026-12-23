import {
  ApplicationRef,
  provideZonelessChangeDetection,
  resource,
  signal,
} from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Dispatcher, Events } from '@ngrx/signals/events';
import { AdminDemandesAccesApiService } from '@domains/admin/demandes-acces/demandes-acces.api';
import { demandeAccesEvents } from '@domains/admin/demandes-acces/demandes-acces.events';
import { privateDemandesAccesFixture } from '@domains/admin/demandes-acces/demandes-acces.fixture';
import { DemandeAcces } from '@domains/admin/demandes-acces/demandes-acces.models';
import { UtilisateurStore } from '@domains/admin/utilisateurs/utilisateur.store';
import {
  AdminUser,
  UserOrganisation,
} from '@domains/admin/utilisateurs/utilisateurs.models';
import { UserRole } from '@domains/authentication/authentication.models';
import { UserPermissionsStore } from '@domains/user-permissions/user-permissions.store';
import { DemandeAccesDetailStore } from './demande-acces-detail.store';

const [pendingWithoutRole, pendingOther, , refusedDemande, acceptedDemande] =
  privateDemandesAccesFixture.items;

const demandes: DemandeAcces[] = [
  pendingWithoutRole,
  { ...pendingOther, role: 'reader' },
  { ...refusedDemande, userId: 'user-10' },
  { ...acceptedDemande, userId: 'user-10' },
];

const user = {
  id: 'user-10',
  email: 'j.dupont@energy.com',
  nom: 'Dupont',
  prenom: 'Jean',
  createdAt: '2025-01-10T12:00:00.000Z',
} as AdminUser;

const organisation: UserOrganisation = {
  nom: 'CAPGEMINI TECHNOLOGY SERVICES',
  siret: '47976684200724',
  siren: '479766842',
  type: 'private',
};

const matrix = {
  roles: {
    editor: { sitesBatiments: ['read', 'write'] },
    reader: { sitesBatiments: ['read'] },
    ipper_admin: { sitesBatiments: ['read', 'write', 'delete'] },
  },
  modules: ['sitesBatiments'],
};

describe('DemandeAccesDetailStore', () => {
  let store: InstanceType<typeof DemandeAccesDetailStore>;
  const getUser = vi.fn().mockName('UtilisateurStore.getUser');
  const getUserOrganisation = vi.fn().mockName('UtilisateurStore.getUserOrganisation');
  const demandesLoader = vi.fn().mockName('AdminDemandesAccesApiService.demandesLoader');
  const acceptUrl = (demandeId: string): string => `/demandes-acces/${demandeId}/accept`;
  const refuseUrl = (demandeId: string): string => `/demandes-acces/${demandeId}/refuse`;
  const whenStable = () => TestBed.inject(ApplicationRef).whenStable();
  let http: HttpTestingController;

  beforeEach(async () => {
    getUser.mockResolvedValue(user);
    getUserOrganisation.mockResolvedValue(organisation);
    demandesLoader.mockClear().mockResolvedValue(demandes);

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        DemandeAccesDetailStore,
        { provide: UtilisateurStore, useValue: { getUser, getUserOrganisation } },
        {
          provide: UserPermissionsStore,
          useValue: {
            matrix: signal(matrix),
            getRoles: signal(Object.keys(matrix.roles)),
          },
        },
        {
          provide: AdminDemandesAccesApiService,
          useValue: {
            createUserDemandesResource: (userId: () => string | undefined) =>
              resource({
                params: userId,
                loader: () => demandesLoader(),
                defaultValue: [],
              }),
            acceptDemandeAcces: (demandeId: string, role: UserRole) => ({
              url: acceptUrl(demandeId),
              method: 'POST',
              body: { role },
            }),
            refuseDemandeAcces: (demandeId: string, refusalReason: string) => ({
              url: refuseUrl(demandeId),
              method: 'POST',
              body: { refusalReason },
            }),
          },
        },
      ],
    });
    store = TestBed.inject(DemandeAccesDetailStore);
    http = TestBed.inject(HttpTestingController);
    store.setUserId('user-10');
    await whenStable();
  });

  afterEach(() => {
    http.verify();
  });

  it('should load the user and his organisation', () => {
    expect(getUser).toHaveBeenCalledWith('user-10');
    expect(getUserOrganisation).toHaveBeenCalledWith('user-10');
    expect(store.fullName()).toBe('Jean Dupont');
    expect(store.generalInfo()).toEqual({
      nom: 'Dupont',
      prenom: 'Jean',
      email: 'j.dupont@energy.com',
      createdAtLabel: '10/01/2025',
    });
    expect(store.organisationInfo()).toEqual({
      nom: 'CAPGEMINI TECHNOLOGY SERVICES',
      siret: '47976684200724',
      isPrivate: true,
    });
  });

  it('should expose empty values instead of throwing when the API is in error', async () => {
    getUser.mockRejectedValue(new Error('404'));
    getUserOrganisation.mockRejectedValue(new Error('404'));
    demandesLoader.mockRejectedValue(new Error('500'));

    store.setUserId('user-20');
    await whenStable();

    expect(store.hasError()).toBe(true);
    expect(store.fullName()).toBe('');
    expect(store.generalInfo()).toBeNull();
    expect(store.organisationInfo()).toBeNull();
    expect(store.pendingDemandes()).toEqual([]);
    expect(store.acceptedDemandes()).toEqual([]);
    expect(store.refusedDemandes()).toEqual([]);
  });

  it('should split the demandes of the user by statut', () => {
    expect(store.pendingDemandesAcces().map((demande) => demande.id)).toEqual([
      'priv-1',
      'priv-2',
    ]);
    expect(store.refusedDemandesAcces().map((demande) => demande.id)).toEqual(['priv-4']);
    expect(store.acceptedDemandesAcces().map((demande) => demande.id)).toEqual([
      'priv-5',
    ]);
  });

  it('should expose the history of the accepted and refused demandes', () => {
    expect(store.acceptedDemandes()).toEqual([
      expect.objectContaining({
        id: 'priv-5',
        statut: 'accepted',
        dateTraitementLabel: '12/09/2026',
        role: expect.objectContaining({ value: 'reader' }),
      }),
    ]);
    expect(store.refusedDemandes()).toEqual([
      expect.objectContaining({
        id: 'priv-4',
        statut: 'refused',
        motifRefus: 'Justificatif manquant',
        role: null,
      }),
    ]);
  });

  it('should count as many pending demandes as displayed cards', () => {
    expect(store.pendingCount()).toBe(store.pendingDemandes().length);
    expect(store.pendingCount()).toBe(2);
  });

  it('should default the role to the requested one, or editor when none', () => {
    const [first, second] = store.pendingDemandes();

    expect(first.selectedRole).toBe('editor');
    expect(first.dateDemandeLabel).toBe('22/08/2026');
    expect(first.permissionRows).toEqual([
      expect.objectContaining({ canView: true, canEdit: true, canDelete: false }),
    ]);
    expect(second.selectedRole).toBe('reader');
  });

  it('should recompute the permissions of a card when its role changes', () => {
    store.selectRole('priv-1', 'reader');

    const [first, second] = store.pendingDemandes();
    expect(first.selectedRole).toBe('reader');
    expect(first.permissionRows).toEqual([
      expect.objectContaining({ canView: true, canEdit: false }),
    ]);
    expect(second.selectedRole).toBe('reader');
  });

  it('should reset the selected roles when another user is opened', () => {
    store.selectRole('priv-1', 'reader');
    store.setUserId('user-11');

    expect(store.selectedRoleByDemandeId()).toEqual({});
  });

  it('should only propose roles scoped to an organisme public', () => {
    expect(store.roleOptions().map((option) => option.value)).toEqual([
      'editor',
      'reader',
    ]);
  });

  describe('acceptDemande', () => {
    it('should accept the demande with the default role', async () => {
      const pending = store.acceptDemande('priv-1');

      const request = http.expectOne(acceptUrl('priv-1'));
      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual({ role: 'editor' });
      request.flush(null);

      await expect(pending).resolves.toBe('success');
    });

    it('should accept the demande with the role chosen by the superadmin', async () => {
      store.selectRole('priv-1', 'reader');

      const pending = store.acceptDemande('priv-1');

      const request = http.expectOne(acceptUrl('priv-1'));
      expect(request.request.body).toEqual({ role: 'reader' });
      request.flush(null);
      await expect(pending).resolves.toBe('success');
    });

    it('should move the demande to the accepted ones before the request is answered', () => {
      void store.acceptDemande('priv-1');

      expect(store.pendingDemandes().map((demande) => demande.id)).toEqual(['priv-2']);
      expect(store.pendingCount()).toBe(1);
      expect(store.acceptedCount()).toBe(2);
      expect(store.acceptedDemandesAcces()).toContainEqual(
        expect.objectContaining({ id: 'priv-1', statut: 'accepted', role: 'editor' }),
      );
      expect(
        store.acceptedDemandes()[0],
        'the new entry should be at the top of the history until reload',
      ).toEqual(
        expect.objectContaining({
          id: 'priv-1',
          dateTraitementLabel: '-',
          role: expect.objectContaining({ value: 'editor' }),
        }),
      );

      http.expectOne(acceptUrl('priv-1')).flush(null);
    });

    it('should leave no pending demande once the last one is accepted', () => {
      void store.acceptDemande('priv-1');
      void store.acceptDemande('priv-2');

      expect(store.pendingCount()).toBe(0);
      expect(store.acceptedCount()).toBe(3);

      http.expectOne(acceptUrl('priv-1')).flush(null);
      http.expectOne(acceptUrl('priv-2')).flush(null);
    });

    it('should ignore a demande that is no longer pending', async () => {
      void store.acceptDemande('priv-1');

      await expect(store.acceptDemande('priv-1')).resolves.toBe('ignored');
      await expect(store.acceptDemande('priv-4')).resolves.toBe('ignored');
      await expect(store.acceptDemande('unknown')).resolves.toBe('ignored');

      http.expectOne(acceptUrl('priv-1')).flush(null);
    });

    it('should dispatch the accepted event once the demande is accepted', async () => {
      const onAccepted = vi.fn().mockName('onAccepted');
      TestBed.inject(Events).on(demandeAccesEvents.accepted).subscribe(onAccepted);

      const pending = store.acceptDemande('priv-1');
      http.expectOne(acceptUrl('priv-1')).flush(null);
      await pending;

      expect(onAccepted).toHaveBeenCalledTimes(1);
    });

    it('should report the failure and dispatch the failed event', async () => {
      const onFailed = vi.fn().mockName('onFailed');
      TestBed.inject(Events).on(demandeAccesEvents.failed).subscribe(onFailed);

      const pending = store.acceptDemande('priv-1');
      http
        .expectOne(acceptUrl('priv-1'))
        .flush('failure', { status: 500, statusText: 'Server Error' });

      await expect(pending).resolves.toBe('error');
      expect(onFailed).toHaveBeenCalledTimes(1);
    });

    it('should report a conflict when the user already has access to the organisme', async () => {
      const onFailed = vi.fn().mockName('onFailed');
      TestBed.inject(Events).on(demandeAccesEvents.failed).subscribe(onFailed);

      const pending = store.acceptDemande('priv-1');
      http
        .expectOne(acceptUrl('priv-1'))
        .flush('conflict', { status: 409, statusText: 'Conflict' });

      await expect(pending).resolves.toBe('conflict');
      expect(onFailed).toHaveBeenCalledTimes(1);
    });

    it('should roll the demande back by reloading the demandes on the failed event', async () => {
      void store.acceptDemande('priv-1');
      http.expectOne(acceptUrl('priv-1'));

      TestBed.inject(Dispatcher).dispatch(demandeAccesEvents.failed());
      await whenStable();

      expect(demandesLoader).toHaveBeenCalledTimes(2);
      expect(store.pendingCount()).toBe(2);
    });
  });

  describe('refuseDemande', () => {
    const motif = 'Collectivité hors périmètre de la mission';

    it('should refuse the demande with the motif typed by the superadmin', async () => {
      const pending = store.refuseDemande('priv-1', motif);

      const request = http.expectOne(refuseUrl('priv-1'));
      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual({ refusalReason: motif });
      request.flush(null);

      await expect(pending).resolves.toBe('success');
    });

    it('should move the demande to the refused ones before the request is answered', () => {
      void store.refuseDemande('priv-1', motif);

      expect(store.pendingDemandes().map((demande) => demande.id)).toEqual(['priv-2']);
      expect(store.pendingCount()).toBe(1);
      expect(store.refusedCount()).toBe(2);
      expect(store.refusedDemandesAcces()).toContainEqual(
        expect.objectContaining({ id: 'priv-1', statut: 'refused', motifRefus: motif }),
      );
      expect(
        store.refusedDemandes()[0],
        'the new entry should be at the top of the history until reload',
      ).toEqual(
        expect.objectContaining({
          id: 'priv-1',
          dateTraitementLabel: '-',
          motifRefus: motif,
        }),
      );

      http.expectOne(refuseUrl('priv-1')).flush(null);
    });

    it('should leave no pending demande once the last one is refused', () => {
      void store.refuseDemande('priv-1', motif);
      void store.refuseDemande('priv-2', motif);

      expect(store.pendingCount()).toBe(0);
      expect(store.refusedCount()).toBe(3);

      http.expectOne(refuseUrl('priv-1')).flush(null);
      http.expectOne(refuseUrl('priv-2')).flush(null);
    });

    it('should ignore a demande that is no longer pending', async () => {
      void store.refuseDemande('priv-1', motif);

      await expect(store.refuseDemande('priv-1', motif)).resolves.toBe('ignored');
      await expect(store.refuseDemande('priv-5', motif)).resolves.toBe('ignored');
      await expect(store.refuseDemande('unknown', motif)).resolves.toBe('ignored');

      http.expectOne(refuseUrl('priv-1')).flush(null);
    });

    it('should dispatch the refused event once the demande is refused', async () => {
      const onRefused = vi.fn().mockName('onRefused');
      TestBed.inject(Events).on(demandeAccesEvents.refused).subscribe(onRefused);

      const pending = store.refuseDemande('priv-1', motif);
      http.expectOne(refuseUrl('priv-1')).flush(null);
      await pending;

      expect(onRefused).toHaveBeenCalledTimes(1);
    });

    it('should report the failure and dispatch the failed event', async () => {
      const onFailed = vi.fn().mockName('onFailed');
      TestBed.inject(Events).on(demandeAccesEvents.failed).subscribe(onFailed);

      const pending = store.refuseDemande('priv-1', motif);
      http
        .expectOne(refuseUrl('priv-1'))
        .flush('failure', { status: 500, statusText: 'Server Error' });

      await expect(pending).resolves.toBe('error');
      expect(onFailed).toHaveBeenCalledTimes(1);
    });
  });

  it('should reload the demandes without the full loader when a demande is processed', async () => {
    const loadingStates: boolean[] = [];

    TestBed.inject(Dispatcher).dispatch(demandeAccesEvents.accepted());
    loadingStates.push(store.isLoading());
    await whenStable();

    expect(demandesLoader).toHaveBeenCalledTimes(2);
    expect(loadingStates).toEqual([false]);
  });
});
