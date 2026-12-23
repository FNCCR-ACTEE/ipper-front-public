import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { SelectInputComponent } from '@shared/components/forms/select-input/select-input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { FormField, form } from '@angular/forms/signals';
import { DEMANDES_AJOUTS_LIST_FACADE } from '../../demandes-ajouts-list.facade';
import {
  DEMANDES_AJOUTS_SEARCH_PLACEHOLDER,
  DemandeAjoutOpStatut,
} from '../../demandes-ajouts.model';

@Component({
  selector: 'ipper-demandes-ajouts-toolbar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    InputComponent,
    IconComponent,
    BadgeComponent,
    ButtonDirective,
    SelectInputComponent,
    FormField,
    FieldLabelComponent,
  ],
  templateUrl: './demandes-ajouts-toolbar.component.html',
  styleUrl: './demandes-ajouts-toolbar.component.less',
})
export class DemandesAjoutsToolbarComponent {
  private readonly _facade = inject(DEMANDES_AJOUTS_LIST_FACADE);
  private readonly _searchModel = signal('');
  protected readonly searchField = form(this._searchModel);
  protected readonly searchLabel = this._facade.searchLabel;
  protected readonly resultsCount = this._facade.resultsCount;
  protected readonly sortCount = this._facade.sortCount;
  protected readonly statutFilter = this._facade.statutFilter;
  protected readonly statutOptions = this._facade.statutOptions;
  protected readonly statutFilterOptions = computed(() => [
    { value: '' as const, label: 'Tous les statuts' },
    ...this.statutOptions(),
  ]);

  constructor() {
    effect(() => {
      this._facade.setSearchQuery(this._searchModel());
    });
  }

  protected get searchPlaceholder() {
    return DEMANDES_AJOUTS_SEARCH_PLACEHOLDER;
  }

  protected clearSearchQuery(): void {
    this._searchModel.set('');
  }

  protected openSortModal(): void {
    void this._facade.openSortModal();
  }

  protected onStatutFilterChange(value: string | number | null): void {
    const statut = this.statutOptions().find((option) => option.value === value)?.value;
    this._facade.setStatutFilter(statut ?? null);
  }

  protected isStatutOption(
    option:
      | {
          value: DemandeAjoutOpStatut | '';
          badgeColor?: string;
          iconName?: 'hourglass' | 'checkmark' | 'close';
          label: string;
        }
      | undefined,
  ): option is {
    value: DemandeAjoutOpStatut;
    badgeColor: string;
    iconName: 'hourglass' | 'checkmark' | 'close';
    label: string;
  } {
    return !!option && option.value !== '' && !!option.badgeColor && !!option.iconName;
  }
}
