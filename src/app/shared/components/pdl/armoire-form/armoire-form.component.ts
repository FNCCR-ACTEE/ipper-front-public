import { _IdGenerator } from '@angular/cdk/a11y';
import { NgOptimizedImage } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { ArmoireFormModel } from '@domains/pdls/form/armoire-form.model';
import { AdresseBan } from '@domains/sites/site-creation.models';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ListboxItemComponent } from '@shared/components/listbox/listbox-item/listbox-item.component';
import { ListboxComponent } from '@shared/components/listbox/listbox.component';
import { MapComponent } from '@shared/components/map/map.component';
import {
  ADRESSE_ZOOM,
  FRANCE_CENTER_COORDINATES,
  FRANCE_ZOOM,
  MapView,
} from '@shared/components/map/map.service';
import { TooltipDirective } from '@shared/directives/tooltip.directive';

const FRANCE_VIEW: MapView = { center: FRANCE_CENTER_COORDINATES, zoom: FRANCE_ZOOM };

@Component({
  selector: 'ipper-armoire-form',
  imports: [
    ButtonDirective,
    ErrorMessageComponent,
    FieldLabelComponent,
    FormField,
    FormFieldComponent,
    IconComponent,
    InputComponent,
    ListboxComponent,
    ListboxItemComponent,
    MapComponent,
    NgOptimizedImage,
    TooltipDirective,
  ],
  templateUrl: './armoire-form.component.html',
  styleUrl: './armoire-form.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(focusout)': 'onFocusOut($event)',
  },
})
export class ArmoireFormComponent {
  readonly form = input.required<FieldTree<ArmoireFormModel>>();
  readonly adresseSuggestions = input<AdresseBan[]>([]);

  readonly adresseSearchChange = output<string>();

  private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly _idGenerator = inject(_IdGenerator);
  private readonly _suggestionList = viewChild('suggestionList', { read: ElementRef });

  protected readonly nomInputId = this._idGenerator.getId('armoire-form-nom');
  protected readonly adresseInputId = this._idGenerator.getId('armoire-form-adresse');
  protected readonly adresseHelperId = this._idGenerator.getId(
    'armoire-form-adresse-helper',
  );

  private readonly _searchText = signal('');

  protected readonly adresse = computed(() => this.form().adresse().value());
  protected readonly adresseLabel = computed(() =>
    AdressesUtils.formatAdresse(this.adresse()),
  );
  protected readonly displayedSearchText = computed(() =>
    this.adresse() ? this.adresseLabel() : this._searchText(),
  );
  protected readonly hasSearchText = computed(
    () => this.displayedSearchText().length > 0,
  );
  protected readonly suggestionsVisible = computed(
    () =>
      !this.adresse() &&
      this._searchText().trim().length > 0 &&
      this.adresseSuggestions().length > 0,
  );
  protected readonly mapView = computed<MapView>(() => {
    const coordinates = this.adresse()?.position?.coordinates;
    return coordinates
      ? { center: [coordinates[0], coordinates[1]], zoom: ADRESSE_ZOOM }
      : FRANCE_VIEW;
  });

  protected formatRue(adresse: AdresseBan): string {
    return AdressesUtils.formatRue(adresse);
  }

  protected formatCommune(adresse: AdresseBan): string {
    return `${adresse.codePostal} ${adresse.nomCommune}`;
  }

  protected onSearchInput(text: string): void {
    if (this.adresse()) {
      this.form().adresse().value.set(null);
    }
    this._searchText.set(text);
    this.adresseSearchChange.emit(text);
  }

  protected selectAdresse(adresse: AdresseBan): void {
    this.form().adresse().value.set(adresse);
    this.form().adresse().markAsDirty();
    this._resetSearch();
  }

  protected clearAdresse(): void {
    this.form().adresse().value.set(null);
    this.form().adresse().markAsDirty();
    this._resetSearch();
    this._element.nativeElement
      .querySelector<HTMLInputElement>(`#${this.adresseInputId}`)
      ?.focus();
  }

  protected onSearchKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown' && this.suggestionsVisible()) {
      event.preventDefault();
      const list = this._suggestionList()?.nativeElement as HTMLElement | undefined;
      list?.querySelector<HTMLElement>('.actee-listbox-item')?.focus();
    }
    if (event.key === 'Escape' && !this.adresse()) {
      this._resetSearch();
    }
  }

  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (next && this._element.nativeElement.contains(next)) return;
    if (!this.adresse()) {
      this._resetSearch();
    }
  }

  private _resetSearch(): void {
    if (this._searchText() === '') return;
    this._searchText.set('');
    this.adresseSearchChange.emit('');
  }
}
