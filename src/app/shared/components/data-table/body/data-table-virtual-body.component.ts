import { CdkScrollable } from '@angular/cdk/scrolling';
import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  TemplateRef,
  ViewEncapsulation,
} from '@angular/core';
import { injectVirtualizer } from '@tanstack/angular-virtual';
import {
  ActeeDataTableDataConfiguration,
  ActeeDataTableRowRenderContext,
  ActeeDataTableRowSizeFn,
} from '@shared/components/data-table/data-table.model';

const OVERSCAN = 8;

@Component({
  selector: 'tbody[acteeDataTableVirtualBody]',
  imports: [NgTemplateOutlet],
  templateUrl: './data-table-virtual-body.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class ActeeDataTableVirtualBodyComponent<T = unknown> {
  readonly rows = input.required<ActeeDataTableDataConfiguration<T>[]>();

  readonly rowRenderer = input.required<TemplateRef<ActeeDataTableRowRenderContext>>();

  readonly emptyRowRenderer = input.required<TemplateRef<unknown>>();

  readonly estimatedRowSize = input.required<number | ActeeDataTableRowSizeFn<T>>();

  readonly colspan = input.required<number>();

  readonly scrollToRowIndex = input<number | null>(null);

  readonly scrollElement = input<HTMLElement | null>(null);

  private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly _scrollable = inject(CdkScrollable, { optional: true });

  protected readonly resolvedScrollElement = computed(
    () =>
      this.scrollElement() ??
      this._scrollable?.getElementRef().nativeElement ??
      undefined,
  );

  protected readonly virtualizer = injectVirtualizer(() => {
    const estimatedRowSize = this.estimatedRowSize();
    const rows = this.rows();
    return {
      scrollElement: this.resolvedScrollElement(),
      count: rows.length,
      estimateSize: (index: number) => {
        if (typeof estimatedRowSize === 'function') {
          const row = rows[index];
          return row ? estimatedRowSize(row, index) : 0;
        }
        return estimatedRowSize;
      },
      overscan: OVERSCAN,
    };
  });

  protected readonly virtualItems = computed(() => this.virtualizer.getVirtualItems());

  protected readonly paddingTop = computed(() => this.virtualItems()[0]?.start ?? 0);

  protected readonly paddingBottom = computed(() => {
    const items = this.virtualItems();
    const last = items[items.length - 1];
    return last ? this.virtualizer.getTotalSize() - last.end : 0;
  });

  constructor() {
    afterRenderEffect(() => {
      this.virtualItems();
      const rows = this._host.nativeElement.querySelectorAll<HTMLElement>(
        ':scope > tr[data-index]',
      );
      for (const row of rows) {
        this.virtualizer.measureElement(row);
      }
    });

    effect(() => {
      const index = this.scrollToRowIndex();
      if (index === null) {
        return;
      }
      this.virtualizer.scrollToIndex(index, { align: 'center' });
    });
  }
}
