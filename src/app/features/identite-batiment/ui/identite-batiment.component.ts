import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { EmptyFormValueTemplateDirective } from '@shared/components/forms/directives/input.directives';
import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { RadioGroupComponent } from '@shared/components/forms/radio/radio-group.component';
import { RadioComponent } from '@shared/components/forms/radio/radio.component';
import { SelectInputComponent } from '@shared/components/forms/select-input/select-input.component';
import { IconStatusComponent } from '@shared/components/icons/icon-status/icon-status.component';
import type { IconName } from '@shared/components/icons/icon/icon-names';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { LinkComponent } from '@shared/components/link/link.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';

import { UsageColorPipe, UsagePipe } from '@shared/pipes/usage.pipe';
import { IdentiteBatimentFacade } from '@features/identite-batiment/identite-batiment.facade';
import { DetailsCardComponent } from '@shared/components/details-card/details-card.component';
import { CheckOverflowDirective } from '@shared/directives/check-overflow.directive';
import { SirenFieldComponent } from '@shared/components/siren-field/siren-field.component';
import { AdresseNonVerifieeBadgeComponent } from '@shared/components/adresse-non-verifiee-badge/adresse-non-verifiee-badge.component';
import { AdresseSuggestionSelectComponent } from '@shared/components/adresse-suggestion-select/adresse-suggestion-select.component';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { Usage, UsagesUtils } from '@shared/tools/usages.utils';
import { BatimentHpeCardComponent } from '../ui/batiment-hpe-card/batiment-hpe-card.component';
import { IdentiteBatimentStore } from '../identite-batiment.store';
import { UpdateBatimentFormService } from '../identite-batiment.form';
@Component({
  selector: 'ipper-identite-batiment',
  imports: [
    BadgeComponent,
    IconComponent,
    UsagePipe,
    TooltipDirective,
    CheckOverflowDirective,
    BatimentHpeCardComponent,
    UsageColorPipe,
    DetailsCardComponent,
    FormField,
    FormFieldComponent,
    FieldLabelComponent,
    SelectInputComponent,
    InputComponent,
    ErrorMessageComponent,
    RadioComponent,
    RadioGroupComponent,
    EmptyFormValueTemplateDirective,
    IconStatusComponent,
    SirenFieldComponent,
    AdresseNonVerifieeBadgeComponent,
    AdresseSuggestionSelectComponent,
    ButtonDirective,
    LinkComponent,
  ],
  templateUrl: './identite-batiment.component.html',
  styleUrl: './identite-batiment.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [IdentiteBatimentFacade, IdentiteBatimentStore, UpdateBatimentFormService],
})
export class IdentiteBatimentComponent {
  private readonly _batimentsFacade = inject(IdentiteBatimentFacade);

  protected readonly adresseOptions = this._batimentsFacade.adresseOptions;
  protected readonly adresseSuggestionsEmpty =
    this._batimentsFacade.adresseSuggestionsEmpty;
  protected readonly adresseDisplay = this._batimentsFacade.adresseDisplay;
  protected readonly currentAdresse = computed(
    () => this._batimentsFacade.selectedBatiment()?.adressePrincipale ?? null,
  );
  protected readonly importAdresse = computed(() => {
    const importAdress = AdressesUtils.formatAdresseFromImport(
      this._batimentsFacade.selectedBatiment()?.adresseImport ?? null,
    );
    return importAdress || null;
  });
  protected readonly selectedBatiment = this._batimentsFacade.selectedBatiment;
  protected readonly selectedSite = this._batimentsFacade.selectedSite;
  protected readonly surfaceForm = this._batimentsFacade.surfaceForm;
  protected readonly isSurfaceFormEditMode = this._batimentsFacade.isSurfaceFormEditMode;
  protected readonly generalForm = this._batimentsFacade.generalForm;
  protected readonly isGeneralFormEditMode = this._batimentsFacade.isGeneralFormEditMode;
  protected readonly usageOptions = this._batimentsFacade.usageOptions;
  protected readonly missingRequiredCount = this._batimentsFacade.missingRequiredCount;
  protected readonly canWrite = this._batimentsFacade.canWrite;

  protected getUsageIcon(usage: string): IconName {
    return UsagesUtils.getUsageIcon(usage as Usage);
  }

  protected onUpdateSurface(): void {
    this._batimentsFacade.toggleSurfaceFormEditMode();
  }

  protected onCancelUpdateSurface(): void {
    this._batimentsFacade.cancelSurfaceFormEdition();
  }

  protected onSubmitSurface(): void {
    this._batimentsFacade.saveSurface();
  }

  protected onUpdateGeneral(): void {
    this._batimentsFacade.toggleGeneralFormEditMode();
  }

  protected onSubmitGeneral(): void {
    this._batimentsFacade.saveGeneral();
  }

  protected onCancelUpdateGeneral(): void {
    this._batimentsFacade.cancelGeneralFormEdition();
  }
}
