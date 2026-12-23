import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { TypeInputDirective } from '@shared/components/forms/directives/input.directives';
import { InlineInputDirective } from '@shared/components/forms/inline-input/inline-input.directive';
import { CellKey } from '@features/site-table/edit/site-table-edit.model';
import { EditCellControlDirective } from '../edit-cell/edit-cell-control.directive';
import { EditCellComponent } from '../edit-cell/edit-cell.component';

@Component({
  selector: 'ipper-text-cell',
  imports: [
    EditCellComponent,
    EditCellControlDirective,
    FormField,
    InlineInputDirective,
    TypeInputDirective,
  ],
  templateUrl: './text-cell.component.html',
  styleUrl: './text-cell.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.text-cell--number]': "type() === 'number'",
    '[class.text-cell--suffixed]': '!!displayedSuffix()',
    '[style.--text-cell-suffix-width]': 'suffixWidth()',
  },
})
export class TextCellComponent {
  readonly cellKey = input.required<CellKey>();
  readonly field = input.required<FieldTree<string>>();
  readonly label = input.required<string>();
  readonly type = input<'text' | 'number'>('text');
  readonly suffix = input<string>();

  protected readonly displayedSuffix = computed(() =>
    this.field()().value() === '' ? undefined : this.suffix(),
  );
  protected readonly suffixWidth = computed(() => {
    const suffix = this.displayedSuffix();
    return suffix ? `${suffix.length}ch` : null;
  });
}
