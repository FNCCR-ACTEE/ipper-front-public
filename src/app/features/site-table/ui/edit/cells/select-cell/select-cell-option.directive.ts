import { Directive, inject, input, TemplateRef } from '@angular/core';
import { SelectCellOption, SelectCellTemplateContext } from './select-cell.model';

@Directive({ selector: 'ng-template[ipperSelectCellOption]' })
export class SelectCellOptionDirective<V> {
  readonly ipperSelectCellOption = input.required<readonly SelectCellOption<V>[]>();
  readonly templateRef = inject<TemplateRef<SelectCellTemplateContext<V>>>(TemplateRef);

  static ngTemplateContextGuard<V>(
    _directive: SelectCellOptionDirective<V>,
    context: unknown,
  ): context is SelectCellTemplateContext<V> {
    return typeof context === 'object' && context !== null && '$implicit' in context;
  }
}
