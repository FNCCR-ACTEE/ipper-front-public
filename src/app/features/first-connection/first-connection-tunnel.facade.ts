import { computed, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { submit } from '@angular/forms/signals';
import { ActivatedRoute, Router } from '@angular/router';
import { Tools } from '@shared/tools/tools';
import { NotificationService } from '@shared/components/notification/notification.service';
import {
  InviteColleaguesStatus,
  UserRole,
} from '@domains/authentication/authentication.models';
import { LogoutUseCase } from '@domains/authentication/use-cases/logout.usecase';
import { TryLoginUseCase } from '@domains/authentication/use-cases/try-login.usecase';
import { FirstConnectionUseCase } from '@domains/authentication/use-cases/first-connection.usecase';
import { InviteColleaguesUseCase } from '@domains/authentication/use-cases/invite-colleagues.usecase';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { SetPreferredOpUseCase } from '@domains/op/use-cases/setPreferredOp.usecase';
import { VerifDroitsFormService } from '@features/first-connection/verif-droit.form';
import { NavigationService } from '@core/navigation/navigation.service';
import {
  inviteColleaguesErrorMessage,
  inviteColleaguesSuccessMessage,
} from '@features/inviter-collegues/inviter-collegues.utils';
import { FirstConnectionTunnelStore } from './first-connection-tunnel.store';
import { CguOptInForm } from './cgu-opt-in.form';
import { MailtoType } from './models/first-connection-tunnel.models';

@Injectable()
export class FirstConnectionTunnelFacade {
  private readonly _tunnelStore = inject(FirstConnectionTunnelStore);
  private readonly _authStore = inject(AuthenticationStore);
  private readonly _logoutUseCase = inject(LogoutUseCase);
  private readonly _tryLoginUseCase = inject(TryLoginUseCase);
  private readonly _firstConnectUseCase = inject(FirstConnectionUseCase);
  private readonly _inviteColleagues = inject(InviteColleaguesUseCase);
  private readonly _setPreferredOpUseCase = inject(SetPreferredOpUseCase);
  private readonly _verifDroitsService = inject(VerifDroitsFormService);
  private readonly _cguOptInForm = inject(CguOptInForm);
  private readonly _notification = inject(NotificationService);
  private readonly _router = inject(Router);
  private readonly _route = inject(ActivatedRoute);
  private readonly _navigation = inject(NavigationService);
  private readonly _unknownOpRequestPending = signal(false);

  public readonly step = this._tunnelStore.step;
  public readonly user = this._tunnelStore.user;
  public readonly op = this._tunnelStore.op;
  public readonly isLoading = this._tunnelStore.isLoading;
  public readonly canProceed = this._tunnelStore.canProceed;
  public readonly canGoBack = this._tunnelStore.canGoBack;
  public readonly isLastStep = this._tunnelStore.isLastStep;
  public readonly isLastActionableStep = this._tunnelStore.isLastActionableStep;
  public readonly canValidate = this._tunnelStore.canValidate;
  public readonly error = this._tunnelStore.error;
  public readonly proconnectSiren = this._tunnelStore.proconnectSiren;
  public readonly selectedRole = this._tunnelStore.selectedRole;
  public readonly isSuccess = this._tunnelStore.isSuccess;
  public readonly firstConnectionError = this._tunnelStore.firstConnectionError;
  public readonly journeyType = this._tunnelStore.journeyType;
  public readonly hasStepFlow = this._tunnelStore.hasStepFlow;
  public readonly steps = this._tunnelStore.steps;
  public readonly isStepperShown = computed(
    () => this.hasStepFlow() && this.step() <= this.steps().length,
  );
  public readonly isSendingInvitations = this._authStore.sendInvitationsIsPending;
  public readonly proconnectSiret = this._tunnelStore.proconnectSiret;
  public readonly isPrivateOrganisme = this._tunnelStore.isPrivateOrganisme;
  public readonly rawSirenList = this._tunnelStore.rawSirenList;
  public readonly organismList = this._tunnelStore.sirenListToInvite;
  public readonly verifDroitsForm = this._verifDroitsService.form;
  public readonly cguForm = this._cguOptInForm.form;
  public readonly cguAccepted = this._tunnelStore.cguAccepted;
  public readonly isSubmitting = this._cguOptInForm.form().submitting;
  public readonly sirenVerified = this._tunnelStore.sirenVerified;
  public readonly verifyingSirenIndexes = this._tunnelStore.verifyingSirenIndexes;
  public readonly sortedSirenResults = this._tunnelStore.sortedSirenResults;
  public readonly verifiedSirenCount = this._tunnelStore.verifiedSirenCount;
  public readonly unknownSirenCount = this._tunnelStore.unknownSirenCount;
  public readonly showDeclarationCta = this._tunnelStore.showDeclarationCta;
  public readonly manageDescendants = this._tunnelStore.manageDescendants;
  public readonly declarationEnfants = this._tunnelStore.declarationEnfants;
  public readonly hasChildren = this._tunnelStore.hasChildren;
  public readonly permissions = this._tunnelStore.permissions;
  public readonly unknownOpRequestPending = this._unknownOpRequestPending.asReadonly();
  public readonly unknownPublicOpDemandeStatus =
    this._tunnelStore.unknownPublicOpDemandeStatus;
  public readonly detectedOrganisme = this._tunnelStore.detectedOrganisme;
  public readonly demandeSentLabel = this._tunnelStore.demandeSentLabel;

  constructor() {
    const requestedStep = Number(this._route.snapshot.queryParamMap.get('etape'));
    if (requestedStep) {
      this._tunnelStore.goToStep(requestedStep);
    }

    effect(() => {
      const errorMessage = this.error();
      if (errorMessage) {
        this._notification.error({
          description: errorMessage,
        });
      }
    });

    effect(() => {
      const errorMessage = this.firstConnectionError();
      if (errorMessage) {
        this._notification.error({
          description: errorMessage,
        });
      }
    });

    effect(() => {
      const verifDroitValid = this._verifDroitsService.isValid();
      this._tunnelStore.storeVerifDroitValidity(verifDroitValid);
    });

    effect(() => {
      const isPrivateOrganisme = this.isPrivateOrganisme();
      const user = this.user();
      if (isPrivateOrganisme && user && user.isActive && user.isPending) {
        this._tunnelStore.goToStep(4);
      }
    });

    effect(() => {
      if (this.isPrivateOrganisme() && this.step() === 4) {
        untracked(() => this._tunnelStore.loadPendingDemandeDate());
      }
    });
  }

  public goToNext(): void {
    this._tunnelStore.nextStep();
  }

  public goToPrevious(): void {
    this._tunnelStore.previousStep();
  }

  public goToStep(step: number): void {
    if (step >= 1 && step < this.step()) {
      this._tunnelStore.goToStep(step);
    }
  }

  public async activateAndAttachRole(): Promise<void> {
    await submit(this.cguForm, {
      action: async () => {
        const user = this.user();
        const op = this.op();
        const userRole = this.selectedRole();
        if (!user || !op || !userRole) return;
        // L'intention déclarée par l'utilisateur. Le back n'ouvre les collectivités
        // adhérentes qu'une fois le périmètre de l'OP confirmé.
        const cascadeToDescendants = this.manageDescendants() === true;

        const opId = await this._firstConnectUseCase.execute(
          user.id,
          { opId: op.id, role: userRole, cascadeToDescendants },
          this._tunnelStore.cguAccepted(),
        );
        await this._tryLoginUseCase.execute();
        if (opId !== null) {
          this._setPreferredOpUseCase.execute(opId);
          await this._tunnelStore.checkDeclarationEnfant(opId);
        }
        this.goToNext();
      },
    });
  }

  public goToConfiguration(): void {
    this._navigation.navigate(['configuration-perimetre']);
  }

  public async postDroitsVerification(): Promise<void> {
    await submit(this.cguForm, {
      action: async () => {
        try {
          await this._tunnelStore.postVerification(this.verifDroitsForm.getRawValue());
          this.goToNext();
        } catch (e) {
          console.error(e);
          this._notification.error({
            description:
              'Suite à un soucis technique, cette action ne peut pas être effectuée pour le moment. Merci de re-essayer d’ici quelques minutes.',
          });
        }
      },
    });
  }

  public logout(): void {
    this._logoutUseCase.execute();
  }

  /**
   * Envoie une seule demande de création d'organisme public, même en cas de double clic.
   * En succès, l'écran passe à l'état « demande transmise ».
   */
  public async sendUnknownPublicOpRequest(): Promise<void> {
    if (
      this._unknownOpRequestPending() ||
      this.unknownPublicOpDemandeStatus() === 'pending'
    ) {
      return;
    }

    this._unknownOpRequestPending.set(true);
    try {
      await this._tunnelStore.requestUnknownPublicOp();
      this._tunnelStore.markUnknownPublicOpDemandePending();
      const collectivite = this.op()?.nom ?? '';
      this._notification.success({
        description: `Votre demande d'ajout de ${collectivite} a été envoyée à nos équipes avec succès.`,
      });
    } catch (error) {
      console.error(error);
      this._notification.error({
        description: "Votre demande d'ajout n'a pas pu être envoyée. Merci de réessayer.",
      });
    } finally {
      this._unknownOpRequestPending.set(false);
    }
  }

  public selectRole(role: UserRole): void {
    this._tunnelStore.setSelectedRole(role);
  }

  public async openOpSelection(): Promise<void> {
    await this._tryLoginUseCase.execute();
    this._router.navigate(['organismes-publics']);
  }

  public async sendInvitations(emails: string[]): Promise<string[]> {
    const outcome = await this._inviteColleagues.execute(emails);

    if (outcome.status === InviteColleaguesStatus.ABORTED) {
      return emails;
    }
    if (outcome.sentCount > 0) {
      this._notification.success({
        description: inviteColleaguesSuccessMessage(outcome.sentCount),
      });
    }
    if (outcome.status !== InviteColleaguesStatus.SENT) {
      this._notification.error({ description: inviteColleaguesErrorMessage(outcome) });
    }

    return outcome.failedEmails;
  }

  public contactSupport(mailtoType: MailtoType) {
    switch (mailtoType) {
      case 'private_entity':
        window.open(this._tunnelStore.privateEntityMailtoLink(), '_self');
        break;
      case 'public_op_external':
        window.open(this._tunnelStore.publicOpExternalMailtoLink(), '_self');
        break;
      case 'unknown_private_entity':
        window.open(this._tunnelStore.unknownPrivateEntityMailToLink(), '_self');
    }
  }

  public async verifySirenList(value: string[]): Promise<void> {
    await this._tunnelStore.verifySirenList(value);
  }

  public editSirenList(): void {
    this._tunnelStore.editSirenList();
  }

  public async correctSiren(index: number, siren: string): Promise<void> {
    // SIREN réellement en cause : celui retourné par l'API peut différer de la saisie.
    const duplicateSiren = await this._tunnelStore.correctSiren(index, siren);
    if (duplicateSiren) {
      this._notification.info({
        description: `Le SIREN ${Tools.formatSiren(duplicateSiren)} figure déjà dans la liste : la ligne en doublon a été retirée.`,
      });
    }
  }

  /** Informe l'utilisateur des SIREN ignorés à la saisie car déjà présents. */
  public notifyDuplicateSirens(sirens: string[]): void {
    const unique = [...new Set(sirens)].map((siren) => Tools.formatSiren(siren));
    this._notification.info({
      description:
        unique.length === 1
          ? `Le SIREN ${unique[0]} figure déjà dans la liste.`
          : `Ces SIREN figurent déjà dans la liste : ${unique.join(', ')}.`,
    });
  }

  public removeOp(index: number): void {
    this._tunnelStore.removeOp(index);
  }

  public hydrateVerifDroitsForm(): void {
    this._verifDroitsService.hydrate(this._tunnelStore.formattedSirenList());
  }

  public setManageDescendants(manage: boolean): void {
    this._tunnelStore.setManageDescendants(manage);
  }
}
