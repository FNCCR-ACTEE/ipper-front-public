import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { NO_VERIFY_PERMISSION_MESSAGE } from '@domains/admin/declarations-op-enfants/declarations-op-enfants.models';
import { DetailsCardComponent } from '@shared/components/details-card/details-card.component';
import { NoValuePipe } from '@shared/pipes/no-value.pipe';
import { SirenPipe } from '@shared/pipes/siren.pipe';
import { DATE_TIME_FORMAT } from '@shared/tools/tools';
import { VerificationPerimetreDetailFacade } from '../../verification-perimetre-detail.facade';
import {
  PERIMETRE_KINDS,
  PerimetreKind,
} from '../../verification-perimetre-detail.model';

@Component({
  selector: 'ipper-verification-perimetre-detail',
  imports: [
    BadgeComponent,
    ButtonDirective,
    IconComponent,
    InfoboxComponent,
    SpinnerComponent,
    TooltipDirective,
    DetailsCardComponent,
    DatePipe,
    NoValuePipe,
    SirenPipe,
  ],
  templateUrl: './verification-perimetre-detail.component.html',
  styleUrl: './verification-perimetre-detail.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VerificationPerimetreDetailComponent {
  private readonly _facade = inject(VerificationPerimetreDetailFacade);

  protected readonly detail = this._facade.detail;
  protected readonly isLoading = this._facade.isLoading;
  protected readonly hasError = this._facade.hasError;
  protected readonly isVerifying = this._facade.isVerifying;
  protected readonly opNom = this._facade.opNom;
  protected readonly statut = this._facade.statut;
  protected readonly isAVerifier = this._facade.isAVerifier;
  protected readonly declarant = this._facade.declarant;
  protected readonly sourceLabel = this._facade.sourceLabel;
  protected readonly enfants = this._facade.enfants;
  protected readonly enfantsActuels = this._facade.enfantsActuels;
  protected readonly nbAjoutes = this._facade.nbAjoutes;
  protected readonly nbRetires = this._facade.nbRetires;
  protected readonly nbAjoutesLabel = this._facade.nbAjoutesLabel;
  protected readonly nbRetiresLabel = this._facade.nbRetiresLabel;
  protected readonly canVerify = this._facade.canVerify;
  protected readonly hasEnfants = computed(
    () => this._facade.enfantsOf(PERIMETRE_KINDS.CONFIRME).length > 0,
  );
  protected readonly hasEnfantsActuels = computed(
    () => this._facade.enfantsOf(PERIMETRE_KINDS.PRECEDENT).length > 0,
  );
  protected readonly isImportHorsPlateforme = computed(
    () => this.detail()?.source === 'import_ipper_hors_plateforme',
  );

  protected get NO_VERIFY_PERMISSION_MESSAGE() {
    return NO_VERIFY_PERMISSION_MESSAGE;
  }

  protected get DATE_TIME_FORMAT() {
    return DATE_TIME_FORMAT;
  }

  protected get PERIMETRE_KINDS() {
    return PERIMETRE_KINDS;
  }

  protected verifier(): void {
    void this._facade.verifier();
  }

  protected copyPerimetre(kind: PerimetreKind): void {
    this._facade.copyPerimetre(kind);
  }

  protected exportPerimetreCsv(kind: PerimetreKind): void {
    this._facade.exportPerimetreCsv(kind);
  }
}
