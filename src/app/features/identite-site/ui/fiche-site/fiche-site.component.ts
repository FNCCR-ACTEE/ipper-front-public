import { ButtonLinkComponent } from '@shared/components/buttons/button-link/button-link.component';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { EmptyFormValueTemplateDirective } from '@shared/components/forms/directives/input.directives';
import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { SelectInputComponent } from '@shared/components/forms/select-input/select-input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { NgPlural, NgPluralCase } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { IdentiteSiteFacade } from '@features/identite-site/identite-site.facade';
import { NIVEAU_HPE_ORDER, NiveauHpe } from '@domains/batiment/batiment.model';
import { DetailsCardComponent } from '@shared/components/details-card/details-card.component';
import { SurfacePipe } from '@shared/pipes/surface.pipe';
import { BatimentHpeIconComponent } from '@shared/components/batiment-hpe-icon/batiment-hpe-icon.component';
import { UsagesUtils } from '@shared/tools/usages.utils';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';
import { AdresseNonVerifieeBadgeComponent } from '@shared/components/adresse-non-verifiee-badge/adresse-non-verifiee-badge.component';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { AdresseSuggestionSelectComponent } from '@shared/components/adresse-suggestion-select/adresse-suggestion-select.component';
import {
  FitItemDirective,
  FitItemsDirective,
  FitItemsMoreDirective,
} from '@shared/directives/fit-items.directive';

@Component({
  selector: 'ipper-fiche-site',
  imports: [
    DetailsCardComponent,
    AdresseNonVerifieeBadgeComponent,
    AdresseSuggestionSelectComponent,
    IconComponent,
    ButtonLinkComponent,
    EmptyFormValueTemplateDirective,
    InputComponent,
    ErrorMessageComponent,
    TooltipDirective,
    SelectInputComponent,
    NgPlural,
    SurfacePipe,
    FormField,
    ButtonComponent,
    NgPluralCase,
    BatimentHpeIconComponent,
    FitItemsDirective,
    FitItemDirective,
    FitItemsMoreDirective,
  ],
  templateUrl: './fiche-site.component.html',
  styleUrl: './fiche-site.component.less',
})
export class FicheSiteComponent {
  private readonly _facade = inject(IdentiteSiteFacade);

  protected get NO_PERMISSION_MESSAGE() {
    return NO_PERMISSION_MESSAGE;
  }
  protected readonly usageOptions = UsagesUtils.usageOptions;
  protected readonly isEditMode = this._facade.isEditMode;
  protected readonly siteForm = this._facade.siteForm;
  protected readonly site = this._facade.selectedSite;
  protected readonly surfaceManquanteCount = this._facade.surfaceManquanteCount;
  protected readonly adresseOptions = this._facade.adresseOptions;
  protected readonly adresseSuggestionsEmpty = this._facade.adresseSuggestionsEmpty;
  protected readonly adresseDisplay = this._facade.adresseDisplay;
  protected readonly currentAdresse = computed(
    () => this._facade.rawSelectedSite()?.adressePrincipale ?? null,
  );
  protected readonly importAdresse = computed(() => {
    const importAdress = AdressesUtils.formatAdresseFromImport(
      this._facade.rawSelectedSite()?.adresseImport ?? null,
    );
    return importAdress || null;
  });
  protected readonly parcellesRefs = this._facade.parcellesRefs;
  protected readonly batiments = this._facade.batiments;
  protected get NIVEAU_HPE_ORDER() {
    return NIVEAU_HPE_ORDER;
  }
  protected readonly hpeCountsByStatus = this._facade.hpeCountsByNiveau;
  protected readonly canWrite = this._facade.canWrite;

  protected enterEditMode(): void {
    this._facade.enterEditMode();
  }

  protected cancelEdit(): void {
    this._facade.cancelEdit();
  }

  protected saveEdit(): void {
    this._facade.saveEdit();
  }

  protected remainingParcellesTooltip(visibleCount: number): string {
    return this._facade.remainingParcellesRefs(visibleCount).join('<br />');
  }

  protected hpeBuildingCountLabel(count: number): string {
    return count === 1 ? '1 bâtiment' : `${count} bâtiments`;
  }

  protected getNiveauHpeTooltip(niveau: NiveauHpe): string {
    return this._facade.getNiveauHpeTooltip(niveau);
  }
}
