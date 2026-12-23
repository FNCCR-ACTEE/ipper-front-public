import { ApplicationRef, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { fireEvent, render, screen, within } from '@testing-library/angular';
import { Notification } from '@shared/components/notification/notification.component';
import { ApiBaseService } from '@core/services/api-base.service';
import {
  USER_ROLE,
  UserPermissionsMap,
} from '@domains/authentication/authentication.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { ModalService } from '@shared/components/modal/modal.service';
import {
  ACTIVATE_WITHOUT_OP_MESSAGE,
  NO_PERMISSION_MESSAGE,
} from '@shared/constants/permission-messages.constants';
import { TypeOP } from '@domains/op/op.models';
import {
  AdminUser,
  UsersResponse,
} from '@domains/admin/utilisateurs/utilisateurs.models';
import { UserPermissionsMatrixResponse } from '@domains/user-permissions/user-permissions.models';

import { TeamManagementListFacade } from '@features/team-management-list/team-management-list.facade';
import { TeamManagementListStore } from '@features/team-management-list/team-management-list.store';

import { AdminUserDetailsComponent } from './admin-user-details.component';
import { AdminUserDetailsStore } from '../admin-user-details.store';
import { AdminUserDetailsFacade } from '../admin-user-details.facade';

/**
 * Tests de composant (Angular Testing Library) orientés accessibilité pour la carte
 * « Ajouter une collectivité » de `ipper-admin-user-details`.
 *
 * Règles :
 * - On ne mocke QUE les appels HTTP (HttpTestingController). Aucun service injecté n'est
 *   mocké : le store, la facade et les stores domaine réels sont utilisés.
 * - Le composant est sélectionné/piloté via la VRAIE facade (`setSelectedUserId`).
 * - Idiome zoneless : pas de `detectChanges()` manuel. La détection est automatique
 *   (`ComponentFixtureAutoDetect`, activé par défaut par ATL) et on synchronise via
 *   `whenStable()`. Les requêtes sont faites sur `screen` (la fixture est montée dans le body).
 *
 * NB (TDD rouge) : la carte d'ajout (champ SIREN, validation 2 passes, encart bleu,
 * bouton « Confirmer l'ajout »), le `disabledReason` des boutons et l'appel POST déclenché
 * par l'UI n'existent pas encore → la majorité de ces tests échouent volontairement.
 */
describe('AdminUserDetailsComponent — Ajouter une collectivité', () => {
  const USER_ID = 'a09f80ea-0351-4606-8d3e-1c34c02f10cb';

  // SIREN valide (format) qui n'est PAS déjà rattaché à l'utilisateur.
  const NEW_SIREN = '213105554';
  const NEW_OP_NOM = 'TOULOUSE';

  // Réponse de `GET /api/v1/organismes-publics/verify/{siren}`.
  const orgMock = {
    status: 'known_op',
    opName: NEW_OP_NOM,
    type: 'public',
    source: 'database',
    siren: NEW_SIREN,
  };

  // Données utilisateur (adaptées du JSON fourni) : 6 collectivités + 1 rôle global.
  const usersMock: UsersResponse = {
    items: [
      {
        id: USER_ID,
        prenom: 'Jean',
        nom: 'Dupont',
        email: 'jean.dupont@test.fr',
        isActive: true,
        isPending: false,
        createdAt: '2025-05-14T08:05:09.593245Z',
        updatedAt: '2025-05-14T08:05:09.593245Z',
        lastLoginAt: '2025-05-15T10:30:00.000000Z',
        nombreConnexions: 12,
        cguAcceptedAt: '2025-05-14T08:10:00.000000Z',
        apiEntrepriseStatut: null,
        apiEntrepriseNom: null,
        proconnectSiret: '12345678900011',
        roles: {
          '219400801': {
            role: USER_ROLE.ADMIN,
            isInherited: false,
            opDetail: { nom: 'VINCENNES', typeOp: TypeOP.COMMUNE },
          },
          '218601078': {
            role: USER_ROLE.ADMIN,
            isInherited: false,
            opDetail: { nom: 'GOUEX', typeOp: TypeOP.COMMUNE },
          },
          '219502101': {
            role: USER_ROLE.ADMIN,
            isInherited: false,
            opDetail: { nom: 'ENGHIEN LES BAINS', typeOp: TypeOP.COMMUNE },
          },
          '219300316': {
            role: USER_ROLE.ADMIN,
            isInherited: false,
            opDetail: { nom: 'EPINAY SUR SEINE', typeOp: TypeOP.COMMUNE },
          },
          '214902876': {
            role: USER_ROLE.READER,
            isInherited: false,
            opDetail: { nom: 'SAUMUR', typeOp: TypeOP.COMMUNE },
          },
          '219200490': {
            role: USER_ROLE.USER_ECLAIRAGE_PDL,
            isInherited: false,
            opDetail: { nom: 'MONTROUGE', typeOp: TypeOP.COMMUNE },
          },
          global: {
            role: USER_ROLE.IPPER_ADMIN,
            isInherited: false,
            opDetail: null,
          },
        },
      },
    ],
    total: 1,
    page: 1,
    pageSize: 100,
    totalPages: 1,
  };

  // Matrice de permissions : alimente la liste des rôles disponibles (dropdown).
  const matrixMock: UserPermissionsMatrixResponse = {
    roles: {
      [USER_ROLE.ADMIN]: {},
      [USER_ROLE.READER]: {},
      [USER_ROLE.USER_ECLAIRAGE_PDL]: {},
    } as unknown as UserPermissionsMatrixResponse['roles'],
    modules: [],
    permissions: [],
  };

  const usersUrl = `${ApiBaseService.buildApiUrl('users')}?page=1&pageSize=100&parentsOnly=true`;
  const matrixUrl = ApiBaseService.buildApiUrl('user-permissions/matrix');
  // Arbre des rôles (collectivités enfant) chargé par resource dès la sélection de l'utilisateur.
  const userRolesTreeUrl = `${ApiBaseService.buildApiUrl('user-roles')}?userId=${USER_ID}&parentsOnly=false&responseFormat=tree`;
  const userRolesTreeMock = { userId: USER_ID, organismes: [] };
  const orgUrl = (siren: string) =>
    ApiBaseService.buildApiUrl(`organismes-publics/verify/${siren}`);

  // Synchronisation zoneless : attend que la détection auto et l'async en cours se stabilisent.
  // À utiliser APRÈS un `flush()` HTTP (la requête est résolue → l'app peut se stabiliser).
  const whenStable = () => TestBed.inject(ApplicationRef).whenStable();

  // Draine les microtâches sans attendre la stabilité de l'app : permet d'enregistrer une
  // requête partie de façon asynchrone (mutation, validation) pour l'intercepter alors
  // qu'elle est encore en vol (l'app n'est donc pas « stable »). `whenStable()` bloquerait ici.
  const flushMicrotasks = () => new Promise<void>((resolve) => setTimeout(resolve));

  let httpTesting: HttpTestingController;

  /**
   * Rend le composant + l'outlet de notifications, satisfait les requêtes HTTP
   * déclenchées au montage (users + matrice) puis sélectionne l'utilisateur via la facade.
   */
  async function renderComponent(
    options: { user?: Partial<AdminUser>; permissions?: UserPermissionsMap } = {},
  ): Promise<void> {
    await render('<ipper-admin-user-details /><actee-notification />', {
      imports: [AdminUserDetailsComponent, Notification],
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        AdminUserDetailsStore,
        AdminUserDetailsFacade,
        // TODO(dette) : couplage à découpler — l'illustration décorative `aria-hidden`
        // tire `ipper-team-management-card` → `TeamManagementListFacade`/`Store`.
        TeamManagementListStore,
        TeamManagementListFacade,
      ],
    });

    httpTesting = TestBed.inject(HttpTestingController);

    // Flush des effects pour déclencher les resource loaders, puis réponses HTTP.
    TestBed.tick();
    httpTesting.expectOne(usersUrl).flush({
      ...usersMock,
      items: [{ ...usersMock.items[0], ...options.user }],
    });
    httpTesting.expectOne(matrixUrl).flush(matrixMock);
    await whenStable();

    if (options.permissions) {
      const permissionsLoaded = TestBed.inject(AuthenticationStore).loadPermissions();
      httpTesting
        .expectOne(ApiBaseService.buildApiUrl('user-permissions/mine'))
        .flush({ userId: 'admin', permissions: options.permissions });
      await permissionsLoaded;
    }

    // Sélection de l'utilisateur via la vraie facade (pas de mock de service).
    TestBed.inject(AdminUserDetailsFacade).setSelectedUserId(USER_ID);
    // La sélection déclenche le resource de l'arbre des rôles : on satisfait sa requête
    // sinon `whenStable()` bloquerait sur la requête HTTP restée en vol.
    TestBed.tick();
    httpTesting.expectOne(userRolesTreeUrl).flush(userRolesTreeMock);
    await whenStable();
  }

  async function openAddSection(): Promise<HTMLElement> {
    fireEvent.click(screen.getByRole('button', { name: /Ajouter une collectivité/i }));
    return screen.findByRole('region', { name: /Ajouter une collectivité/i });
  }

  // Saisie seule (sans blur) : le debounce signal-forms retient encore la valeur
  // → aucune validation déclenchée (utile pour « annuler avant validation »).
  function typeSiren(value: string): void {
    fireEvent.input(screen.getByLabelText(/SIREN/i), { target: { value } });
  }

  // Saisie puis blur : d'après la doc signal forms, le blur « touche » le champ et
  // vide immédiatement le debounce (quelle que soit sa durée), ce qui déclenche la
  // validation (sync, puis async `validateAsync` si la sync passe) sans attendre le
  // timer. Déterministe — pas de setTimeout arbitraire.
  async function fillSiren(value: string): Promise<void> {
    const input = screen.getByLabelText(/SIREN/i);
    fireEvent.input(input, { target: { value } });
    fireEvent.blur(input);
    // Laisse partir la validation async (GET organismes-publics/verify) sans attendre sa fin :
    // le test l'intercepte ensuite via expectOne. Cas sync (format/unicité) : inoffensif.
    await flushMicrotasks();
  }

  it('should display the "Ajouter une collectivité" section when the add button is clicked', async () => {
    await renderComponent();

    const section = await openAddSection();

    expect(section).toBeInTheDocument();
    expect(within(section).getByLabelText(/SIREN/i)).toBeInTheDocument();
    expect(
      within(section).getByRole('button', { name: /Confirmer l'ajout/i }),
    ).toBeInTheDocument();
  });

  it('should hide the "Ajouter une collectivité" button while editing and show it again on cancel', async () => {
    await renderComponent();

    expect(
      screen.getByRole('button', { name: /Ajouter une collectivité/i }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Modifier/i }));

    expect(
      screen.queryByRole('button', { name: /Ajouter une collectivité/i }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Annuler/i }));

    expect(
      screen.getByRole('button', { name: /Ajouter une collectivité/i }),
    ).toBeInTheDocument();
  });

  it('should disable the "Modifier" button with an accessible reason while adding', async () => {
    await renderComponent();

    await openAddSection();

    const modifier = screen.getByRole('button', { name: /Modifier/i });
    expect(modifier).toBeDisabled();
    // TODO(disabledReason) : réactiver quand actee-button (design-system) forwardera
    // title/aria-describedby sur son <button> interne. La v1.2.4 installée ne le permet pas.
    // expect(modifier).toHaveAccessibleDescription();
  });

  it('should hide the role deletion buttons while adding', async () => {
    await renderComponent();

    expect(
      screen.getAllByRole('button', { name: /^Retirer les accès/i }).length,
    ).toBeGreaterThan(0);
    await openAddSection();

    expect(screen.queryAllByRole('button', { name: /^Retirer les accès/i })).toHaveLength(
      0,
    );
  });

  it('should close the section without any change when "Annuler" is clicked', async () => {
    await renderComponent();

    const section = await openAddSection();
    typeSiren(NEW_SIREN);

    fireEvent.click(within(section).getByRole('button', { name: /Annuler/i }));

    expect(
      screen.queryByRole('region', { name: /Ajouter une collectivité/i }),
    ).not.toBeInTheDocument();
    // Les 6 collectivités initiales sont toujours présentes, inchangées.
    expect(screen.getByText('VINCENNES')).toBeInTheDocument();
    expect(screen.getByText('MONTROUGE')).toBeInTheDocument();
    httpTesting.verify();
  });

  it('should reject a SIREN that is not exactly 9 digits without calling the API', async () => {
    await renderComponent();

    await openAddSection();
    await fillSiren('12345');

    expect(
      await screen.findByText('Le SIREN doit contenir exactement 9 chiffres.'),
    ).toBeInTheDocument();
    httpTesting.expectNone(orgUrl('12345'));
  });

  it('should reject a SIREN already attached to the user without calling the API', async () => {
    await renderComponent();

    await openAddSection();
    // 219400801 = VINCENNES, déjà rattaché à l'utilisateur.
    await fillSiren('219400801');

    expect(await screen.findByText(/déjà rattachée à ce membre/i)).toBeInTheDocument();
    httpTesting.expectNone(orgUrl('219400801'));
  });

  it('should mark the SIREN valid and show the organisation card when it exists and is not attached', async () => {
    await renderComponent();

    await openAddSection();
    await fillSiren(NEW_SIREN);

    httpTesting.expectOne(orgUrl(NEW_SIREN)).flush(orgMock);
    await whenStable();

    expect(await screen.findByText('Le numéro de SIREN est valide')).toBeInTheDocument();
    // Encart bleu (couleur main-accent-plus-70) : nom de l'agglomération + numéro SIREN.
    expect(await screen.findByText(new RegExp(NEW_OP_NOM, 'i'))).toBeInTheDocument();
    expect(screen.getByText(/213\s?105\s?554/)).toBeInTheDocument();
    httpTesting.verify();
  });

  it('should show the "SIREN non-reconnu" message when the SIREN does not exist', async () => {
    await renderComponent();

    await openAddSection();
    await fillSiren(NEW_SIREN);

    httpTesting.expectOne(orgUrl(NEW_SIREN)).flush({
      status: 'not_found',
      opName: '',
      type: null,
      source: 'external_api',
      siren: NEW_SIREN,
    });
    await whenStable();

    expect(
      await screen.findByText(
        "SIREN non-reconnu : Ce SIREN n'est pas enregistré dans la base.",
      ),
    ).toBeInTheDocument();
    httpTesting.verify();
  });

  it('should POST to user-roles with the selected role and no cascade when confirming', async () => {
    await renderComponent();

    const section = await openAddSection();
    await fillSiren(NEW_SIREN);
    httpTesting.expectOne(orgUrl(NEW_SIREN)).flush(orgMock);
    await whenStable();

    // Choix du rôle dans la dropdown de la section d'ajout (ex. « Lecteur » = reader).
    fireEvent.click(within(section).getByRole('button', { name: /Rôle/i }));
    fireEvent.click(await screen.findByRole('option', { name: /Lecteur/i }));

    fireEvent.click(within(section).getByRole('button', { name: /Confirmer l'ajout/i }));
    await flushMicrotasks();

    const postReq = httpTesting.expectOne(
      `${ApiBaseService.buildApiUrl('user-roles')}?userId=${USER_ID}&opId=${NEW_SIREN}&role=${USER_ROLE.READER}&cascadeToDescendants=false`,
    );
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.body).toEqual({ opId: NEW_SIREN, role: USER_ROLE.READER });
    postReq.flush(null);
    // onSuccess recharge la liste + dispatche userRoleEvents.updated → reload de l'arbre.
    await flushMicrotasks();
    httpTesting.expectOne(usersUrl).flush(usersMock);
    httpTesting.expectOne(userRolesTreeUrl).flush(userRolesTreeMock);
    await whenStable();
    httpTesting.verify();
  });

  it('should show a success toast and keep existing attachments while adding the new one', async () => {
    await renderComponent();

    const section = await openAddSection();
    await fillSiren(NEW_SIREN);
    httpTesting.expectOne(orgUrl(NEW_SIREN)).flush(orgMock);
    await whenStable();

    fireEvent.click(within(section).getByRole('button', { name: /Rôle/i }));
    fireEvent.click(await screen.findByRole('option', { name: /Lecteur/i }));

    fireEvent.click(within(section).getByRole('button', { name: /Confirmer l'ajout/i }));
    await flushMicrotasks();

    // POST puis rechargement de la liste des utilisateurs (onSuccess → reload).
    httpTesting
      .expectOne(
        `${ApiBaseService.buildApiUrl('user-roles')}?userId=${USER_ID}&opId=${NEW_SIREN}&role=${USER_ROLE.READER}&cascadeToDescendants=false`,
      )
      .flush(null);
    // onSuccess recharge la liste : on laisse partir le GET pour l'intercepter ensuite.
    await flushMicrotasks();

    const reloadedUsers: UsersResponse = {
      ...usersMock,
      items: [
        {
          ...usersMock.items[0],
          roles: {
            ...usersMock.items[0].roles,
            [NEW_SIREN]: {
              role: USER_ROLE.READER,
              isInherited: false,
              opDetail: { nom: NEW_OP_NOM, typeOp: TypeOP.COMMUNE },
            },
          },
        },
      ],
    };
    httpTesting.expectOne(usersUrl).flush(reloadedUsers);
    // Le dispatch userRoleEvents.updated déclenche aussi le reload de l'arbre des rôles.
    httpTesting.expectOne(userRolesTreeUrl).flush(userRolesTreeMock);
    await whenStable();

    // Toast de succès (rendu par l'outlet <actee-notification />).
    expect(await screen.findByText(/ajout.*succès/i)).toBeInTheDocument();

    // Rattachements existants inchangés + nouveau rattachement présent (ordre indifférent).
    expect(screen.getByText('VINCENNES')).toBeInTheDocument();
    expect(screen.getByText('SAUMUR')).toBeInTheDocument();
    const newCard = (await screen.findByText(NEW_OP_NOM)).closest(
      '.user-roles-and-rights-card',
    ) as HTMLElement;
    expect(newCard).toBeTruthy();
    expect(within(newCard).getByText(/Lecteur/i)).toBeInTheDocument();
    httpTesting.verify();
  });

  describe('Activer le compte', () => {
    const activateUrl = ApiBaseService.buildApiUrl(`users/${USER_ID}/activate`);
    const pendingUser: Partial<AdminUser> = { isActive: false, isPending: true };
    const emptyModulePermissions = {
      sitesBatiments: [],
      energiesPdl: [],
      eclairagePublic: [],
      flotteVehicules: [],
      gestionEquipe: [],
      gestionMandats: [],
      administration: [],
      isInherited: false,
    };
    const administrationWriter: UserPermissionsMap = {
      global: { ...emptyModulePermissions, administration: ['read', 'write'] },
    };

    function activateButton(): HTMLElement {
      return screen.getByRole('button', { name: /Activer le compte/i });
    }

    async function confirmActivation(): Promise<void> {
      fireEvent.click(activateButton());
      await flushMicrotasks();
      TestBed.inject(ModalService).close({ type: 'close', value: true });
      await flushMicrotasks();
    }

    it('should not offer activation for an account that is not pending', async () => {
      // GIVEN an already active user and an administrator allowed to write
      await renderComponent({ permissions: administrationWriter });

      // WHEN reading the profile header
      // THEN no activation button is offered
      expect(
        screen.queryByRole('button', { name: /Activer le compte/i }),
      ).not.toBeInTheDocument();
    });

    it('should activate a pending account after confirmation and show a success toast', async () => {
      // GIVEN a pending user attached to public organisations
      await renderComponent({ user: pendingUser, permissions: administrationWriter });
      expect(activateButton()).toBeEnabled();

      // WHEN confirming the activation
      await confirmActivation();
      const activateReq = httpTesting.expectOne(activateUrl);
      expect(activateReq.request.method).toBe('POST');
      activateReq.flush({ ...usersMock.items[0], isActive: true, isPending: false });
      await whenStable();

      // THEN the success toast is shown and the button disappears
      expect(await screen.findByText('Compte activé avec succès')).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: /Activer le compte/i }),
      ).not.toBeInTheDocument();
      httpTesting.verify();
    });

    it('should tell the confirmation modal whether the user has accepted the CGU', async () => {
      // GIVEN a pending user who has not accepted the CGU
      await renderComponent({
        user: { ...pendingUser, cguAcceptedAt: null },
        permissions: administrationWriter,
      });

      // WHEN opening the confirmation modal
      fireEvent.click(activateButton());
      await flushMicrotasks();

      // THEN the modal receives the missing CGU acceptance
      expect(TestBed.inject(ModalService).data()).toEqual({ hasAcceptedCgu: false });
    });

    it('should not call the API when the confirmation modal is dismissed', async () => {
      // GIVEN a pending user attached to public organisations
      await renderComponent({ user: pendingUser, permissions: administrationWriter });

      // WHEN opening then dismissing the confirmation modal
      fireEvent.click(activateButton());
      await flushMicrotasks();
      TestBed.inject(ModalService).close();
      await flushMicrotasks();

      // THEN no activation request is sent
      httpTesting.expectNone(activateUrl);
    });

    it('should show an error toast when the activation fails', async () => {
      // GIVEN a pending user attached to public organisations
      await renderComponent({ user: pendingUser, permissions: administrationWriter });

      // WHEN the activation request fails
      await confirmActivation();
      httpTesting
        .expectOne(activateUrl)
        .flush(
          { message: "L'utilisateur n'est pas en attente de validation" },
          { status: 400, statusText: 'Bad Request' },
        );
      await whenStable();

      // THEN an error toast is shown
      expect(
        await screen.findByText("L'activation du compte a échoué. Veuillez réessayer."),
      ).toBeInTheDocument();
    });

    it('should disable the button with the missing organisation reason when no organisation is attached', async () => {
      // GIVEN a pending user without any public organisation
      await renderComponent({
        user: { ...pendingUser, roles: {} },
        permissions: administrationWriter,
      });

      // WHEN reading the activation button
      const button = activateButton();

      // THEN it is disabled and the tooltip explains how to enable it
      expect(button).toBeDisabled();
      expect(TestBed.inject(AdminUserDetailsFacade).activateDisabledReason()).toBe(
        ACTIVATE_WITHOUT_OP_MESSAGE,
      );
      httpTesting.expectNone(activateUrl);
    });

    it('should disable the button with the permission reason when the administrator cannot write', async () => {
      // GIVEN a pending user and an administrator with read-only access
      await renderComponent({
        user: pendingUser,
        permissions: {
          global: { ...emptyModulePermissions, administration: ['read'] },
        },
      });

      // WHEN reading the activation button
      const button = activateButton();

      // THEN it is disabled with the permission message
      expect(button).toBeDisabled();
      expect(TestBed.inject(AdminUserDetailsFacade).activateDisabledReason()).toBe(
        NO_PERMISSION_MESSAGE,
      );
    });
  });
});
