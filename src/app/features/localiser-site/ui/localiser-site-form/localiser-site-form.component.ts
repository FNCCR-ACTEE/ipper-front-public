import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { LinkComponent } from '@shared/components/link/link.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { FormField, FormRoot } from '@angular/forms/signals';
import { LocaliserSiteFacade } from '@features/localiser-site/localiser-site.facade';
import { AdresseSuggestionSelectComponent } from '@shared/components/adresse-suggestion-select/adresse-suggestion-select.component';

@Component({
  selector: 'ipper-localiser-site-form',
  imports: [
    ButtonDirective,
    LinkComponent,
    IconComponent,
    InfoboxComponent,
    AdresseSuggestionSelectComponent,
    FormField,
    FormRoot,
    FormFieldComponent,
    FieldLabelComponent,
    TooltipDirective,
  ],
  templateUrl: './localiser-site-form.component.html',
  styleUrl: './localiser-site-form.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.localiser-site-form--accordion]': 'variant() === "accordion"',
  },
})
export class LocaliserSiteFormComponent {
  private readonly _facade = inject(LocaliserSiteFacade);

  readonly variant = input<'default' | 'accordion'>('default');

  protected readonly form = this._facade.form;
  protected readonly adresseOptions = this._facade.adresseOptions;
  protected readonly adresseSuggestionsEmpty = this._facade.adresseSuggestionsEmpty;
  protected readonly importAdresse = this._facade.importAdresse;
  protected readonly currentAdresse = this._facade.currentAdresse;

  protected removeParcelle(index: number): void {
    const parcelles = this.form
      .parcelles()
      .value()
      .filter((_, i) => i !== index);
    this._facade.setParcelles(parcelles);
  }

  protected validate(): void {
    this._facade.validateSite();
  }
}
