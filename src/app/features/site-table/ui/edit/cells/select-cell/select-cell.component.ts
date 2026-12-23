import { CdkOverlayOrigin } from '@angular/cdk/overlay';
import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  input,
  signal,
} from '@angular/core';
import { FieldState, FieldTree } from '@angular/forms/signals';
import { InlineSelectDirective } from '@shared/components/forms/inline-input/inline-select.directive';
import { SELECT_DEFAULT_MAX_HEIGHT_PX } from '@shared/components/forms/select-input/select-input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ListboxItemComponent } from '@shared/components/listbox/listbox-item/listbox-item.component';
import { ListboxComponent } from '@shared/components/listbox/listbox.component';
import { PopoverDirective } from '@shared/directives/popover.directive';
import { SelectOverlayDirective } from '@shared/directives/select-overlay.directive';
import { CellKey } from '@features/site-table/edit/site-table-edit.model';
import { EditCellControlDirective } from '../edit-cell/edit-cell-control.directive';
import { EditCellComponent } from '../edit-cell/edit-cell.component';
import { SelectCellOptionDirective } from './select-cell-option.directive';
import { SelectCellOption } from './select-cell.model';

let nextSelectCellId = 0;

@Component({
  selector: 'ipper-select-cell',
  imports: [
    CdkOverlayOrigin,
    EditCellComponent,
    EditCellControlDirective,
    IconComponent,
    InlineSelectDirective,
    ListboxComponent,
    ListboxItemComponent,
    NgTemplateOutlet,
    PopoverDirective,
    SelectOverlayDirective,
  ],
  templateUrl: './select-cell.component.html',
  styleUrl: './select-cell.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectCellComponent<V> {
  readonly cellKey = input.required<CellKey>();
  readonly field = input.required<FieldTree<V>>();
  readonly label = input.required<string>();
  readonly options = input.required<readonly SelectCellOption<V>[]>();
  readonly fitContent = input(false, { transform: booleanAttribute });

  private readonly _optionDirective = contentChild(SelectCellOptionDirective<V>);
  protected readonly optionTemplate = computed(
    () => this._optionDirective()?.templateRef,
  );
  protected readonly triggerWidth = signal(0);

  protected readonly labelId = `ipper-select-cell-label-${nextSelectCellId}`;
  protected readonly buttonId = `ipper-select-cell-button-${nextSelectCellId}`;
  protected readonly listboxId = `ipper-select-cell-listbox-${nextSelectCellId++}`;
  protected readonly maxHeight = SELECT_DEFAULT_MAX_HEIGHT_PX;

  protected readonly selectedIndex = computed(() => {
    const value = this.field()().value();
    return this.options().findIndex((option) => option.value === value);
  });
  protected readonly selectedOption = computed(
    () => this.options()[this.selectedIndex()] ?? null,
  );

  protected select(
    index: unknown,
    popover: PopoverDirective,
    cell: EditCellComponent,
  ): void {
    popover.close();
    const option = typeof index === 'number' ? this.options()[index] : undefined;
    if (!option) {
      return;
    }
    (this.field()() as FieldState<V>).value.set(option.value);
    void cell.commit();
  }

  protected measureTrigger(trigger: HTMLElement): void {
    this.triggerWidth.set(trigger.offsetWidth);
  }

  protected closeOnCurrentOption(index: number, popover: PopoverDirective): void {
    if (index === this.selectedIndex()) {
      popover.close();
    }
  }
}
