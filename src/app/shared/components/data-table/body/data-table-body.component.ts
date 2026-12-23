import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  input,
  TemplateRef,
  ViewEncapsulation,
} from '@angular/core';
import {
  ActeeDataTableDataConfiguration,
  ActeeDataTableRowRenderContext,
} from '@shared/components/data-table/data-table.model';

@Component({
  selector: 'tbody[acteeDataTableBody]',
  imports: [NgTemplateOutlet],
  templateUrl: './data-table-body.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class ActeeDataTableBodyComponent {
  readonly rows = input.required<ActeeDataTableDataConfiguration<unknown>[]>();

  readonly rowRenderer = input.required<TemplateRef<ActeeDataTableRowRenderContext>>();

  readonly emptyRowRenderer = input.required<TemplateRef<unknown>>();
}
