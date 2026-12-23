import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
} from '@angular/core';
import { FormField, FormRoot } from '@angular/forms/signals';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { IconEnergyComponent } from '@shared/components/icons/icon-energy/icon-energy.component';
import { IconEnergyName } from '@shared/components/icons/icon-energy/icon-energy-names';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { LinkComponent } from '@shared/components/link/link.component';
import { ListboxItemComponent } from '@shared/components/listbox/listbox-item/listbox-item.component';
import { ListboxComponent } from '@shared/components/listbox/listbox.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';
import { UsageColorPipe, UsageIconPipe } from '@shared/pipes/usage.pipe';
import { sameSelection, toSelection } from '@shared/tools/filter-sort.utils';
import { Usage } from '@shared/tools/usages.utils';
import { SitesFiltersFacade } from '../../sites-filters.facade';

/** Filtres à cocher : OU entre les valeurs cochées d'un même filtre. */
type CheckboxFilterKey = 'usages' | 'energyTypes' | 'communes' | 'niveauxHpe';
type FilterKey = CheckboxFilterKey | 'surface';

interface FilterOption {
  value: string;
  label: string;
  iconName?: IconEnergyName;
}

interface FilterControl {
  key: FilterKey;
  label: string;
  options: FilterOption[];
}

export const SITES_FILTER_BAR_ID = 'sites-filter-bar';

/**
 * Ligne de filtres de la page Sites, commune au tableau et à la carte. Les filtres se
 * combinent par ET, les valeurs cochées d'un même filtre par OU. Chaque coche met à jour
 * le tableau (ou la carte) et le nombre de résultats en direct.
 */
@Component({
  selector: 'ipper-sites-filter-bar',
  imports: [
    BadgeComponent,
    ButtonDirective,
    LinkComponent,
    ErrorMessageComponent,
    FieldLabelComponent,
    FormField,
    FormRoot,
    IconComponent,
    IconEnergyComponent,
    InputComponent,
    ListboxComponent,
    ListboxItemComponent,
    TooltipDirective,
    UsageColorPipe,
    UsageIconPipe,
  ],
  templateUrl: './sites-filter-bar.component.html',
  styleUrl: './sites-filter-bar.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'region',
    'aria-label': 'Filtres des sites',
    '[id]': 'id',
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'onEscape()',
  },
})
export class SitesFilterBarComponent {
  private readonly _facade = inject(SitesFiltersFacade);
  private readonly _host = inject(ElementRef<HTMLElement>);

  protected readonly id = SITES_FILTER_BAR_ID;
  protected readonly permissionMessage = NO_PERMISSION_MESSAGE;
  protected readonly canRead = this._facade.canRead;
  protected readonly draftFilters = this._facade.draftFilters;
  protected readonly form = this._facade.form;
  protected readonly resultsCount = this._facade.resultsCount;
  protected readonly hasActiveFilters = this._facade.hasActiveFilters;
  protected readonly canSaveView = this._facade.canSaveView;

  protected readonly openFilter = signal<FilterKey | null>(null);

  protected readonly filters = computed<FilterControl[]>(() => [
    { key: 'usages', label: 'Usage', options: this._facade.usageOptions() },
    { key: 'energyTypes', label: 'Énergie', options: this._facade.energySelectOptions() },
    { key: 'communes', label: 'Commune', options: this._facade.communeOptions() },
    { key: 'surface', label: 'Surface', options: [] },
    {
      key: 'niveauxHpe',
      label: 'Performance énergétique',
      options: this._facade.niveauHpeOptions(),
    },
  ]);

  protected readonly surfaceActive = computed(() => {
    const min = this.form.surfaceMin().value();
    const max = this.form.surfaceMax().value();
    return min !== '' || max !== '';
  });
  protected readonly surfaceMessages = computed(() => {
    const messages = [
      ...this.form.surfaceMin().errors(),
      ...this.form.surfaceMax().errors(),
    ]
      .map((error) => error.message)
      .filter((message): message is string => Boolean(message));
    return [...new Set(messages)];
  });

  /** Nombre de valeurs cochées (ou 1 pour une surface renseignée), affiché en badge. */
  protected count(key: FilterKey): number {
    if (key === 'surface') {
      return this.surfaceActive() ? 1 : 0;
    }
    return this.draftFilters()[key].length;
  }

  protected selection(key: CheckboxFilterKey): string[] {
    return this.draftFilters()[key];
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (!this._host.nativeElement.contains(event.target as Node)) {
      this.openFilter.set(null);
    }
  }

  protected onEscape(): void {
    this.openFilter.set(null);
  }

  protected toggle(filter: FilterKey): void {
    if (this.canRead()) {
      this.openFilter.update((current) => (current === filter ? null : filter));
    }
  }

  protected onSelectionChange(
    key: CheckboxFilterKey,
    value: string[] | string | null,
  ): void {
    const next = toSelection(value);
    if (!sameSelection(this.selection(key), next)) {
      this._facade.patchDraftFilters({ [key]: next });
    }
  }

  protected clear(key: FilterKey): void {
    if (this.count(key) === 0) return;
    this._facade.patchDraftFilters(
      key === 'surface' ? { surfaceMin: null, surfaceMax: null } : { [key]: [] },
    );
  }

  protected clearAll(): void {
    this.openFilter.set(null);
    this._facade.clearFilters();
  }

  protected saveView(): void {
    this._facade.saveView();
  }

  protected close(): void {
    this._facade.close();
  }

  protected asCheckboxKey(key: FilterKey): CheckboxFilterKey {
    return key as CheckboxFilterKey;
  }

  protected asUsage(value: string): Usage {
    return value as Usage;
  }
}
