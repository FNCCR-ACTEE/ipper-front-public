import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
  viewChild,
} from '@angular/core';
import { outputFromObservable, toObservable } from '@angular/core/rxjs-interop';
import {
  CdkConnectedOverlay,
  CdkOverlayOrigin,
  ConnectedPosition,
} from '@angular/cdk/overlay';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ListboxItemComponent } from '@shared/components/listbox/listbox-item/listbox-item.component';
import { ListboxComponent } from '@shared/components/listbox/listbox.component';
import { PopoverDirective } from '@shared/directives/popover.directive';
import { ColumnFilterOption, ColumnFilterValue } from './column-filter.model';

let nextId = 0;

@Component({
  selector: 'ipper-column-filter',
  imports: [
    ButtonDirective,
    CdkConnectedOverlay,
    CdkOverlayOrigin,
    IconComponent,
    ListboxComponent,
    ListboxItemComponent,
    PopoverDirective,
  ],
  templateUrl: './column-filter.component.html',
  styleUrl: './column-filter.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ColumnFilterComponent<T extends ColumnFilterValue> {
  public readonly label = input.required<string>();
  public readonly options = input.required<ColumnFilterOption<T>[]>();
  public readonly selected = model.required<T[]>();

  protected readonly origin = viewChild.required(CdkOverlayOrigin);
  private readonly _popover = viewChild(PopoverDirective);

  public readonly openChange = outputFromObservable(
    toObservable(computed(() => this._popover()?.isOpen() ?? false)),
  );

  protected readonly listboxId = `ipper-column-filter-listbox-${nextId}`;
  protected readonly titleId = `ipper-column-filter-title-${nextId++}`;

  protected readonly count = computed(() => this.selected().length);
  protected readonly triggerLabel = computed(() => {
    const label = `Filtrer par ${this.label().toLocaleLowerCase('fr-FR')}`;
    const count = this.count();
    if (count === 0) {
      return label;
    }
    return `${label}, ${count} ${count > 1 ? 'filtres actifs' : 'filtre actif'}`;
  });

  protected readonly positions: ConnectedPosition[] = [
    {
      originX: 'start',
      originY: 'bottom',
      overlayX: 'start',
      overlayY: 'top',
      offsetY: 4,
    },
    {
      originX: 'start',
      originY: 'top',
      overlayX: 'start',
      overlayY: 'bottom',
      offsetY: -4,
    },
    { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 4 },
  ];

  protected toggle(popover: PopoverDirective): void {
    if (popover.isOpen()) {
      popover.close();
    } else {
      popover.open('first');
    }
  }

  protected onValueChange(value: T[] | null): void {
    this.selected.set(value ?? []);
  }

  protected clear(): void {
    this.selected.set([]);
  }
}
