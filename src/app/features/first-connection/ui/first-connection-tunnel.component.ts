import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ButtonLinkComponent } from '@shared/components/buttons/button-link/button-link.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TunnelModalComponent } from '@shared/components/tunnel-modal/tunnel-modal.component';
import { TunnelModalHeaderComponent } from '@shared/components/tunnel-modal/tunnel-modal-header.component';
import { TunnelStepperComponent } from '@shared/components/tunnel-stepper/tunnel-stepper.component';
import { FooterTunnelDirective } from '@shared/components/tunnel/footer-tunnel.directive';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { FirstConnectionTunnelFacade } from '../first-connection-tunnel.facade';
import { KnownOpJourneyComponent } from './known-op-journey/known-op-journey.component';
import { UnknownPublicOpComponent } from './unknown-public-op/unknown-public-op.component';
import { PrivateEntityJourneyComponent } from './private-entity-journey/private-entity-journey.component';
import { FirstConnectionTunnelStore } from '../first-connection-tunnel.store';
import { CguOptInForm } from '../cgu-opt-in.form';

@Component({
  selector: 'ipper-first-connection-tunnel',
  imports: [
    NgOptimizedImage,
    TunnelModalComponent,
    TunnelModalHeaderComponent,
    TunnelStepperComponent,
    FooterTunnelDirective,
    ButtonLinkComponent,
    IconComponent,
    TooltipDirective,
    KnownOpJourneyComponent,
    UnknownPublicOpComponent,
    PrivateEntityJourneyComponent,
    ButtonDirective,
  ],
  providers: [FirstConnectionTunnelStore, CguOptInForm, FirstConnectionTunnelFacade],
  templateUrl: './first-connection-tunnel.component.html',
  styleUrl: './first-connection-tunnel.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FirstConnectionTunnelComponent {
  private readonly _facade = inject(FirstConnectionTunnelFacade);

  protected readonly step = this._facade.step;
  protected readonly steps = this._facade.steps;
  protected readonly isStepperShown = this._facade.isStepperShown;
  protected readonly user = this._facade.user;
  protected readonly canProceed = this._facade.canProceed;
  protected readonly canGoBack = this._facade.canGoBack;
  protected readonly isLastStep = this._facade.isLastStep;
  protected readonly isLastActionableStep = this._facade.isLastActionableStep;
  protected readonly canValidate = this._facade.canValidate;
  protected readonly hasStepFlow = this._facade.hasStepFlow;
  protected readonly journeyType = this._facade.journeyType;
  protected readonly isSubmitting = this._facade.isSubmitting;
  protected readonly selectedRole = this._facade.selectedRole;
  protected readonly cguAccepted = this._facade.cguAccepted;

  protected readonly validateLabel = computed(() => {
    const journeyType = this.journeyType();
    return journeyType === 'private_entity' ? 'Demander un accès' : 'Valider';
  });

  protected readonly proceedLabel = computed(() =>
    this.journeyType() === 'private_entity' && this.step() === 2
      ? "Confirmer l'ajout des collectivités"
      : 'Suivant',
  );

  protected readonly proceedTooltip = computed(() => {
    if (this.journeyType() !== 'known_op' || this.canProceed()) {
      return null;
    }
    return 'Vous devez choisir un rôle';
  });

  protected readonly validateTooltip = computed(() => {
    if (this.journeyType() !== 'known_op' || this.canValidate()) {
      return null;
    }
    if (this.selectedRole() === null) {
      return 'Vous devez choisir un rôle';
    }
    if (!this.cguAccepted()) {
      return 'Vous devez accepter les conditions générales';
    }
    return null;
  });

  protected logout() {
    this._facade.logout();
  }

  protected goToNext() {
    this._facade.goToNext();
  }

  protected goToPrevious() {
    this._facade.goToPrevious();
  }

  protected goToStep(step: number) {
    this._facade.goToStep(step);
  }

  protected onValidate() {
    if (this._facade.journeyType() === 'private_entity') {
      this._facade.postDroitsVerification();
    } else {
      this._facade.activateAndAttachRole();
    }
  }

  protected selectOp() {
    this._facade.openOpSelection();
  }
}
