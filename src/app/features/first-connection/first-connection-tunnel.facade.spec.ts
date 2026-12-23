import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import type { Mock } from 'vitest';
import { NotificationService } from '@shared/components/notification/notification.service';
import {
  InviteColleaguesStatus,
  User,
  USER_ROLE,
  UserRole,
} from '@domains/authentication/authentication.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { LogoutUseCase } from '@domains/authentication/use-cases/logout.usecase';
import { TryLoginUseCase } from '@domains/authentication/use-cases/try-login.usecase';
import { FirstConnectionUseCase } from '@domains/authentication/use-cases/first-connection.usecase';
import { InviteColleaguesUseCase } from '@domains/authentication/use-cases/invite-colleagues.usecase';
import { OP, TypeOP } from '@domains/op/op.models';
import { SetPreferredOpUseCase } from '@domains/op/use-cases/setPreferredOp.usecase';
import { NavigationService } from '@core/navigation/navigation.service';
import { VerifDroitsFormService } from './verif-droit.form';
import { CguOptInForm } from './cgu-opt-in.form';
import { FirstConnectionTunnelStore } from './first-connection-tunnel.store';
import { FirstConnectionTunnelFacade } from './first-connection-tunnel.facade';

describe('FirstConnectionTunnelFacade', () => {
  let correctSiren: Mock<(index: number, siren: string) => Promise<string | null>>;
  let info: Mock<(config: { description: string }) => void>;
  let success: Mock;
  let error: Mock;
  let inviteColleagues: Mock;
  let facade: FirstConnectionTunnelFacade;

  beforeEach(() => {
    correctSiren = vi
      .fn<(index: number, siren: string) => Promise<string | null>>()
      .mockResolvedValue(null);
    info = vi.fn<(config: { description: string }) => void>();
    success = vi.fn();
    error = vi.fn();
    inviteColleagues = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        FirstConnectionTunnelFacade,
        {
          provide: FirstConnectionTunnelStore,
          useValue: {
            error: signal(null),
            firstConnectionError: signal(null),
            isPrivateOrganisme: signal(false),
            user: signal(null),
            goToStep: vi.fn(),
            storeVerifDroitValidity: vi.fn(),
            correctSiren,
          },
        },
        {
          provide: AuthenticationStore,
          useValue: { sendInvitationsIsPending: signal(false) },
        },
        {
          provide: VerifDroitsFormService,
          useValue: { form: {}, isValid: signal(false) },
        },
        {
          provide: CguOptInForm,
          useValue: { form: () => ({ submitting: signal(false) }) },
        },
        {
          provide: NotificationService,
          useValue: { info, error, success },
        },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({}) } },
        },
        { provide: Router, useValue: {} },
        { provide: NavigationService, useValue: {} },
        { provide: LogoutUseCase, useValue: {} },
        { provide: TryLoginUseCase, useValue: {} },
        { provide: FirstConnectionUseCase, useValue: {} },
        { provide: SetPreferredOpUseCase, useValue: {} },
        { provide: InviteColleaguesUseCase, useValue: { execute: inviteColleagues } },
      ],
    });
    facade = TestBed.inject(FirstConnectionTunnelFacade);
  });

  describe('sendInvitations', () => {
    it('should confirm the sent invitations and keep nothing to retry', async () => {
      inviteColleagues.mockResolvedValue({
        status: InviteColleaguesStatus.SENT,
        sentCount: 3,
        failedEmails: [],
      });

      const emailsToRetry = await facade.sendInvitations(['a@b.fr', 'c@d.fr', 'e@f.fr']);

      expect(success).toHaveBeenCalledWith({
        description: 'Les 3 invitations ont été envoyées.',
      });
      expect(error).not.toHaveBeenCalled();
      expect(emailsToRetry).toEqual([]);
    });

    it('should report the refused addresses and keep them to retry', async () => {
      inviteColleagues.mockResolvedValue({
        status: InviteColleaguesStatus.PARTIALLY_FAILED,
        sentCount: 1,
        failedEmails: ['c@d.fr'],
      });

      const emailsToRetry = await facade.sendInvitations(['a@b.fr', 'c@d.fr']);

      expect(success).toHaveBeenCalledWith({
        description: 'L’invitation a été envoyée.',
      });
      expect(error).toHaveBeenCalledWith({
        description: 'L’invitation n’a pas pu être envoyée à c@d.fr. Merci de réessayer.',
      });
      expect(emailsToRetry).toEqual(['c@d.fr']);
    });

    it('should only report the error when nothing was sent', async () => {
      inviteColleagues.mockResolvedValue({
        status: InviteColleaguesStatus.UNAVAILABLE,
        sentCount: 0,
        failedEmails: ['a@b.fr'],
      });

      const emailsToRetry = await facade.sendInvitations(['a@b.fr']);

      expect(success).not.toHaveBeenCalled();
      expect(error).toHaveBeenCalledWith({
        description:
          'Le service d’envoi des invitations est momentanément indisponible. Merci de réessayer dans quelques minutes.',
      });
      expect(emailsToRetry).toEqual(['a@b.fr']);
    });
  });

  describe('correctSiren', () => {
    it('should notify with the siren that caused the removal', async () => {
      correctSiren.mockResolvedValue('111111111');

      await facade.correctSiren(1, '444444444');

      expect(correctSiren).toHaveBeenCalledWith(1, '444444444');
      expect(info).toHaveBeenCalledWith({
        description:
          'Le SIREN 111 111 111 figure déjà dans la liste : la ligne en doublon a été retirée.',
      });
    });

    it('should not notify when the row was not removed', async () => {
      await facade.correctSiren(1, '444444444');

      expect(info).not.toHaveBeenCalled();
    });
  });

  describe('notifyDuplicateSirens', () => {
    it('should name a single ignored siren', () => {
      facade.notifyDuplicateSirens(['111111111']);

      expect(info).toHaveBeenCalledWith({
        description: 'Le SIREN 111 111 111 figure déjà dans la liste.',
      });
    });

    it('should list several ignored sirens once each', () => {
      facade.notifyDuplicateSirens(['111111111', '222222222', '111111111']);

      expect(info).toHaveBeenCalledWith({
        description: 'Ces SIREN figurent déjà dans la liste : 111 111 111, 222 222 222.',
      });
    });
  });

  describe('activateAndAttachRole', () => {
    const user = { id: 'user-1', isActive: false, isPending: true } as User;
    const op: OP = {
      id: '237500079',
      typeOp: TypeOP.AGENCE_ETAT,
      nom: 'Syndicat',
      children: [],
    } as OP;

    const setup = (role: UserRole, manageDescendants: boolean | null) => {
      const firstConnectionExecute = vi.fn().mockResolvedValue(op.id);
      const tunnelStore = {
        step: signal(3),
        user: signal(user),
        op: signal(op),
        isLoading: signal(false),
        canProceed: signal(true),
        canGoBack: signal(true),
        isLastStep: signal(false),
        isLastActionableStep: signal(true),
        canValidate: signal(true),
        error: signal<string | null>(null),
        proconnectSiren: signal(''),
        selectedRole: signal<UserRole | null>(role),
        isSuccess: signal(false),
        firstConnectionError: signal<string | null>(null),
        journeyType: signal('known_op'),
        hasStepFlow: signal(true),
        proconnectSiret: signal(''),
        isPrivateOrganisme: signal(false),
        sirenListToInvite: signal([]),
        rawSirenList: signal([]),
        sirenVerified: signal(false),
        verifyingSirenIndexes: signal([]),
        sortedSirenResults: signal([]),
        verifiedSirenCount: signal(0),
        unknownSirenCount: signal(0),
        cguAccepted: signal(true),
        showDeclarationCta: signal(false),
        manageDescendants: signal<boolean | null>(manageDescendants),
        declarationEnfants: signal({ status: null }),
        hasChildren: signal(manageDescendants !== null),
        permissions: signal([]),
        unknownPublicOpDemandeStatus: signal('none'),
        goToStep: vi.fn(),
        nextStep: vi.fn(),
        storeVerifDroitValidity: vi.fn(),
        checkDeclarationEnfant: vi.fn().mockResolvedValue(undefined),
      };

      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [
          provideZonelessChangeDetection(),
          { provide: FirstConnectionTunnelStore, useValue: tunnelStore },
          {
            provide: AuthenticationStore,
            useValue: { sendInvitationsIsPending: signal(false) },
          },
          { provide: LogoutUseCase, useValue: { execute: vi.fn() } },
          { provide: TryLoginUseCase, useValue: { execute: vi.fn() } },
          {
            provide: FirstConnectionUseCase,
            useValue: { execute: firstConnectionExecute },
          },
          { provide: SetPreferredOpUseCase, useValue: { execute: vi.fn() } },
          {
            provide: VerifDroitsFormService,
            useValue: { form: {}, isValid: signal(false) },
          },
          {
            provide: NotificationService,
            useValue: { error: vi.fn(), success: vi.fn() },
          },
          { provide: Router, useValue: { navigate: vi.fn() } },
          {
            provide: ActivatedRoute,
            useValue: { snapshot: { queryParamMap: convertToParamMap({}) } },
          },
          { provide: NavigationService, useValue: { navigate: vi.fn() } },
          CguOptInForm,
          FirstConnectionTunnelFacade,
        ],
      });

      return {
        facade: TestBed.inject(FirstConnectionTunnelFacade),
        firstConnectionExecute,
        tunnelStore,
      };
    };

    it('should cascade to the member collectivities when the admin manages them', async () => {
      // GIVEN an admin who answered "Oui" to the member collectivities question
      const { facade, firstConnectionExecute } = setup(USER_ROLE.ADMIN, true);

      // WHEN the tunnel is validated
      await facade.activateAndAttachRole();

      // THEN the declared intention is sent to the backend
      expect(firstConnectionExecute).toHaveBeenCalledWith(
        user.id,
        { opId: op.id, role: USER_ROLE.ADMIN, cascadeToDescendants: true },
        true,
      );
    });

    it('should not cascade when the admin does not manage member collectivities', async () => {
      // GIVEN an admin who answered "Non"
      const { facade, firstConnectionExecute } = setup(USER_ROLE.ADMIN, false);

      // WHEN the tunnel is validated
      await facade.activateAndAttachRole();

      // THEN the role stays on the OP alone
      expect(firstConnectionExecute).toHaveBeenCalledWith(
        user.id,
        { opId: op.id, role: USER_ROLE.ADMIN, cascadeToDescendants: false },
        true,
      );
    });

    it('should cascade to the member collectivities when a member manages them', async () => {
      const { facade, firstConnectionExecute } = setup(USER_ROLE.USER, true);

      await facade.activateAndAttachRole();

      expect(firstConnectionExecute).toHaveBeenCalledWith(
        user.id,
        { opId: op.id, role: USER_ROLE.USER, cascadeToDescendants: true },
        true,
      );
    });

    it('should not cascade when the question was never asked (OP without children)', async () => {
      // GIVEN an OP without children: the member collectivities step is skipped
      const { facade, firstConnectionExecute } = setup(USER_ROLE.USER, null);

      // WHEN the tunnel is validated
      await facade.activateAndAttachRole();

      // THEN no cascade is requested
      expect(firstConnectionExecute).toHaveBeenCalledWith(
        user.id,
        { opId: op.id, role: USER_ROLE.USER, cascadeToDescendants: false },
        true,
      );
    });

    it('should refresh the declaration status once the role is attached', async () => {
      // GIVEN an admin validating the tunnel
      const { facade, tunnelStore } = setup(USER_ROLE.ADMIN, true);

      // WHEN the tunnel is validated
      await facade.activateAndAttachRole();

      // THEN the status is read after the activation, and the tunnel moves on
      expect(tunnelStore.checkDeclarationEnfant).toHaveBeenCalledWith(op.id);
      expect(tunnelStore.nextStep).toHaveBeenCalled();
    });
  });
});
