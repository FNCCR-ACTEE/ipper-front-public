import { _IdGenerator } from '@angular/cdk/a11y';
import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import {
  PopoverDirective,
  PopoverOpenFocusElement,
} from '@shared/directives/popover.directive';
import { SELECT_OVERLAY_POSITIONS } from '@shared/directives/select-overlay.directive';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ListboxComponent } from '@shared/components/listbox/listbox.component';
import { ListboxItemComponent } from '@shared/components/listbox/listbox-item/listbox-item.component';
import { FilterSelectOption } from '@shared/components/filter-select/filter-select.model';

/**
 * Bouton ouvrant la liste des filtres (vues) disponibles d'une page, suivie des actions
 * « Créer une vue » et « Gérer mes vues ».
 *
 * Composant de présentation pur : la liste, la sélection et le traitement des actions
 * sont fournis par la facade de la feature hôte (sites, pdl, …). La sélection affichée
 * suit uniquement `value` : l'hôte peut refuser un choix émis par `valueChange`.
 *
 * @example
 * ```html
 * <ipper-filter-select
 *   [filters]="filters()"
 *   [value]="selectedFilter()"
 *   (valueChange)="selectFilter($event)"
 *   (createView)="createView()"
 *   (manageViews)="manageViews()"
 * />
 * ```
 */
@Component({
  selector: 'ipper-filter-select',
  templateUrl: './filter-select.component.html',
  styleUrl: './filter-select.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CdkConnectedOverlay,
    CdkOverlayOrigin,
    PopoverDirective,
    ButtonDirective,
    IconComponent,
    ListboxComponent,
    ListboxItemComponent,
  ],
})
export class FilterSelectComponent<V extends string | number = string> {
  readonly filters = input.required<FilterSelectOption<V>[]>();
  readonly value = input<V | null>(null);
  readonly placeholder = input('Filtres');
  readonly ariaLabel = input('Filtres disponibles');
  readonly canCreateView = input(true, { transform: booleanAttribute });

  readonly valueChange = output<V>();
  readonly createView = output<void>();
  readonly manageViews = output<void>();

  protected readonly listboxId = inject(_IdGenerator).getId(
    'ipper-filter-select__listbox-',
  );
  protected readonly positions = SELECT_OVERLAY_POSITIONS;

  protected readonly selectedLabel = computed(() => {
    const selected = this.filters().find((filter) => filter.value === this.value());
    if (!selected) return this.placeholder();
    return selected.count === undefined
      ? selected.label
      : `${selected.label} (${selected.count})`;
  });

  protected toggle(
    popover: PopoverDirective,
    focus: PopoverOpenFocusElement = 'current',
  ): void {
    if (popover.isOpen()) {
      popover.close();
    } else {
      popover.open(focus);
    }
  }

  protected select(popover: PopoverDirective, value: V | null): void {
    if (value === null) return;
    popover.close();
    if (value !== this.value()) this.valueChange.emit(value);
  }

  protected onCreateView(popover: PopoverDirective): void {
    popover.close();
    this.createView.emit();
  }

  protected onManageViews(popover: PopoverDirective): void {
    popover.close();
    this.manageViews.emit();
  }
}
