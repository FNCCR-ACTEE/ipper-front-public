import { TestBed } from '@angular/core/testing';
import { ApplicationRef } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ApiBaseService } from '@core/services/api-base.service';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { UserPermissionsMap } from '@domains/authentication/authentication.models';
import { AdminUser } from '@domains/admin/utilisateurs/utilisateurs.models';
import { SortDirection } from '@shared/types/filter-sort.types';
import { AdminUtilisateursStore } from './admin-utilisateurs.store';

describe('AdminUtilisateursStore', () => {
  let store: InstanceType<typeof AdminUtilisateursStore>;
  let authStore: InstanceType<typeof AuthenticationStore>;

  const emptyOp = {
    sitesBatiments: [],
    energiesPdl: [],
    eclairagePublic: [],
    flotteVehicules: [],
    gestionEquipe: [],
    gestionMandats: [],
    administration: [],
    isInherited: false,
  };

  async function loadPermissions(permissions: UserPermissionsMap): Promise<void> {
    const httpTesting = TestBed.inject(HttpTestingController);
    const promise = authStore.loadPermissions();
    const req = httpTesting.expectOne(
      ApiBaseService.buildApiUrl('user-permissions/mine'),
    );
    req.flush({ userId: 'u1', permissions });
    await promise;
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        AdminUtilisateursStore,
      ],
    });
    store = TestBed.inject(AdminUtilisateursStore);
    authStore = TestBed.inject(AuthenticationStore);
  });

  describe('canExport', () => {
    it('should be false when no permission is loaded', () => {
      // GIVEN a user whose permissions have not been loaded
      // WHEN reading canExport
      // THEN the export stays closed
      expect(store.canExport()).toBe(false);
    });

    it('should be true for a global administration read permission', async () => {
      // GIVEN a user holding administration:read globally (ipper_editor)
      await loadPermissions({ global: { ...emptyOp, administration: ['read'] } });

      // WHEN reading canExport
      // THEN the export is allowed
      expect(store.canExport()).toBe(true);
    });

    it('should be true for a global administration full permission', async () => {
      // GIVEN a user holding every administration action globally (ipper_admin)
      await loadPermissions({
        global: { ...emptyOp, administration: ['read', 'write', 'delete'] },
      });

      // WHEN reading canExport
      // THEN the export is allowed
      expect(store.canExport()).toBe(true);
    });

    it('should be false without administration permission', async () => {
      // GIVEN a user holding permissions on another module only
      await loadPermissions({ global: { ...emptyOp, gestionEquipe: ['read'] } });

      // WHEN reading canExport
      // THEN the export stays closed
      expect(store.canExport()).toBe(false);
    });

    it('should be false for an op-scoped administration permission', async () => {
      // GIVEN administration granted on a single OP rather than globally
      await loadPermissions({ 'op-1': { ...emptyOp, administration: ['read'] } });

      // WHEN reading canExport
      // THEN the export stays closed, the listing being platform-wide
      expect(store.canExport()).toBe(false);
    });
  });

  describe('user rows', () => {
    const baseUser: AdminUser = {
      id: 'u-1',
      prenom: 'Jean',
      nom: 'Dupont',
      email: 'jean.dupont@test.fr',
      isActive: true,
      isPending: false,
      createdAt: '2025-05-14T08:05:09.593245Z',
      updatedAt: '2025-05-14T08:05:09.593245Z',
      lastLoginAt: '2025-05-15T10:30:00.000000Z',
      nombreConnexions: 10,
      cguAcceptedAt: '2025-05-14T08:10:00.000000Z',
      apiEntrepriseStatut: null,
      apiEntrepriseNom: null,
      proconnectSiret: '21940080100011',
      roles: {},
    };

    async function loadUsers(items: AdminUser[]): Promise<void> {
      const httpTesting = TestBed.inject(HttpTestingController);
      TestBed.tick();
      const usersUrl = `${ApiBaseService.buildApiUrl('users')}?page=1&pageSize=100&parentsOnly=true`;
      httpTesting.match(usersUrl).forEach((req) =>
        req.flush({
          items,
          total: items.length,
          page: 1,
          pageSize: 100,
          totalPages: 1,
        }),
      );
      await TestBed.inject(ApplicationRef).whenStable();
    }

    function rows() {
      return store.usersDataTable().map((row) => row.data);
    }

    it('should expose the ProConnect SIREN, CGU date and login count', async () => {
      // GIVEN a user with a ProConnect SIRET, accepted CGU and 10 logins
      await loadUsers([baseUser]);

      // WHEN reading the table rows
      // THEN the SIREN is derived from the SIRET and the API fields are passed through
      expect(rows()[0]).toMatchObject({
        proconnectSiren: '219400801',
        cguAcceptedAt: '2025-05-14T08:10:00.000000Z',
        nombreConnexions: 10,
      });
    });

    it('should leave the SIREN empty when the user has no ProConnect SIRET', async () => {
      // GIVEN a user without ProConnect SIRET
      await loadUsers([{ ...baseUser, proconnectSiret: '' }]);

      // WHEN reading the table rows
      // THEN no SIREN is derived
      expect(rows()[0].proconnectSiren).toBeNull();
    });

    it('should sort the login count numerically', async () => {
      // GIVEN users with 2, 10 and 9 logins
      await loadUsers([
        { ...baseUser, id: 'a', nombreConnexions: 2 },
        { ...baseUser, id: 'b', nombreConnexions: 10 },
        { ...baseUser, id: 'c', nombreConnexions: 9 },
      ]);

      // WHEN sorting by login count ascending
      store.setSorting({ active: 'Connexions', direction: SortDirection.ASC });

      // THEN 10 comes after 9
      expect(rows().map((row) => row.nombreConnexions)).toEqual([2, 9, 10]);
    });

    it('should sort the CGU acceptance date chronologically', async () => {
      // GIVEN users who accepted the CGU on different dates
      await loadUsers([
        { ...baseUser, id: 'a', cguAcceptedAt: '2025-06-01T00:00:00Z' },
        { ...baseUser, id: 'b', cguAcceptedAt: '2024-01-15T00:00:00Z' },
        { ...baseUser, id: 'c', cguAcceptedAt: '2025-02-10T00:00:00Z' },
      ]);

      // WHEN sorting by CGU date descending
      store.setSorting({ active: 'CGU acceptées', direction: SortDirection.DESC });

      // THEN the most recent acceptance comes first
      expect(rows().map((row) => row.id)).toEqual(['a', 'c', 'b']);
    });

    it('should find a user by ProConnect SIREN', async () => {
      // GIVEN two users with different ProConnect SIRETs
      await loadUsers([
        baseUser,
        { ...baseUser, id: 'u-2', proconnectSiret: '21860107800015' },
      ]);

      // WHEN searching by the second user's SIREN
      store.setSearchQuery('218601078');

      // THEN only that user remains
      expect(rows().map((row) => row.id)).toEqual(['u-2']);
    });

    it('should keep only pending users when the pending filter is on', async () => {
      // GIVEN one validated and two pending users
      await loadUsers([
        { ...baseUser, id: 'validated' },
        { ...baseUser, id: 'pending-1', isPending: true },
        { ...baseUser, id: 'pending-2', isPending: true },
      ]);

      // WHEN turning the pending filter on
      store.setPendingOnly(true);

      // THEN only pending users remain and the results count follows
      expect(
        rows()
          .map((row) => row.id)
          .sort(),
      ).toEqual(['pending-1', 'pending-2']);
      expect(store.usersLength()).toBe(2);
    });

    it('should show every user again when the pending filter is turned off', async () => {
      // GIVEN the pending filter on
      await loadUsers([
        { ...baseUser, id: 'validated' },
        { ...baseUser, id: 'pending', isPending: true },
      ]);
      store.setPendingOnly(true);

      // WHEN turning it off
      store.setPendingOnly(false);

      // THEN all users are listed
      expect(store.usersLength()).toBe(2);
    });

    it('should combine the pending filter with the search', async () => {
      // GIVEN two pending users and one validated user sharing a SIREN
      await loadUsers([
        { ...baseUser, id: 'validated' },
        { ...baseUser, id: 'pending-match', isPending: true },
        {
          ...baseUser,
          id: 'pending-other',
          isPending: true,
          proconnectSiret: '21860107800015',
        },
      ]);

      // WHEN filtering on pending users and searching the shared SIREN
      store.setPendingOnly(true);
      store.setSearchQuery('219400801');

      // THEN only the pending user matching the search remains
      expect(rows().map((row) => row.id)).toEqual(['pending-match']);
    });
    const organisationStatusCases = [
      ['known_op', 'Public (connu)', 'var(--signal-success-95)'],
      ['public_op_external', 'Public (inconnu)', 'var(--signal-warning-95)'],
      ['private_entity', 'Privé', 'var(--other-lavender-alpha-60)'],
      ['not_found', 'SIREN introuvable', 'var(--signal-error-95)'],
    ] as const;

    for (const [apiEntrepriseStatut, label, color] of organisationStatusCases) {
      it(`should display the ${apiEntrepriseStatut} SIREN status as "${label}"`, async () => {
        // GIVEN a user whose SIREN has been resolved
        await loadUsers([{ ...baseUser, apiEntrepriseStatut }]);

        // WHEN reading the table rows
        // THEN the organisation status label and badge color match the status
        expect(rows()[0]).toMatchObject({
          organisationStatusLabel: label,
          organisationStatusColor: color,
        });
      });
    }

    it('should give the organisation name for the ProConnect SIREN tooltip', async () => {
      // GIVEN a private user whose organisation name comes from the external API
      await loadUsers([
        {
          ...baseUser,
          apiEntrepriseStatut: 'private_entity',
          apiEntrepriseNom: 'ACME SAS',
        },
      ]);

      // WHEN reading the table rows
      // THEN the SIREN tooltip holds the organisation name
      expect(rows()[0].proconnectOrganisationName).toBe('ACME SAS');
    });

    it('should leave the organisation status empty when the SIREN was never resolved', async () => {
      // GIVEN a user created before the SIREN resolution existed
      await loadUsers([{ ...baseUser, apiEntrepriseNom: 'ACME SAS' }]);

      // WHEN reading the table rows
      // THEN no status or color is displayed
      expect(rows()[0]).toMatchObject({
        organisationStatusLabel: null,
        organisationStatusColor: null,
      });
    });

    it('should sort unresolved organisation statuses last', async () => {
      // GIVEN a private, an unresolved and a known public user
      await loadUsers([
        { ...baseUser, id: 'private', apiEntrepriseStatut: 'private_entity' },
        { ...baseUser, id: 'unresolved' },
        { ...baseUser, id: 'known', apiEntrepriseStatut: 'known_op' },
      ]);

      // WHEN sorting by organisation status ascending
      store.setSorting({ active: 'Privé / Public', direction: SortDirection.ASC });

      // THEN statuses are alphabetical and the unresolved one comes last
      expect(rows().map((row) => row.id)).toEqual(['private', 'known', 'unresolved']);
    });
  });
});
