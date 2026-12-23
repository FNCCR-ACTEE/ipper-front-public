import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  numberAttribute,
  output,
  ViewEncapsulation,
} from '@angular/core';

import { NgTemplateOutlet } from '@angular/common';
import { cssClasses } from '@shared/tools/css-classes.utils';
import { CheckboxComponent } from '@shared/components/forms/checkbox/checkbox.component';
import { SelectOptionValue } from '@shared/components/forms/select-input/select-input.component';
import { ACTEE_LISTBOX_TOKEN } from '@shared/components/listbox/listbox.token';

export type ListboxItemVariant = 'default' | 'favorite';

/**
 * This component represents an item of a listbox. They can be plugged to the parent listbox automatically if a value is provided in both.
 * This component should be used as a directive whenever possible, providing the correct semantic tags and roles.
 *
 * @example
 * ```html
 * <button type="button" role="option" acteeListboxItem value="option-1">Option 1</button>
 * ```
 */
@Component({
  selector: 'actee-listbox-item, [acteeListboxItem]',
  imports: [CheckboxComponent, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './listbox-item.component.html',
  styleUrls: ['./listbox-item.component.less'],
  host: {
    '[class]': 'hostClass()',
    '[attr.disabled]': 'disabled() || null',
    '[attr.aria-selected]': 'computedSelected()',
    '[attr.tabindex]': 'computedTabindex()',
    '(keydown.enter)': 'handleClick($event)',
    '(keydown.space)': 'handleClick($event)',
    '(click)': 'handleClick($event)',
  },
  encapsulation: ViewEncapsulation.None,
})
export class ListboxItemComponent {
  private readonly _listbox = inject(ACTEE_LISTBOX_TOKEN, { optional: true });

  readonly disabled = input(false, { transform: booleanAttribute });
  readonly selected = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string>();
  readonly tabindex = input<number | undefined, unknown>(undefined, {
    transform: (t) => (t === undefined ? undefined : numberAttribute(t)),
  });
  readonly value = input<SelectOptionValue>(null);

  readonly clicked = output<void>();
  readonly isListboxMultiple = computed(() => this._listbox?.multiple() ?? false);
  protected readonly isReadonly = computed(
    () => this.readonly() || (this._listbox?.readonly() ?? false),
  );

  protected readonly computedSelected = computed(() => {
    // Un item en lecture seule ne participe pas a la selection : l'attribut
    // aria-selected doit etre absent, pas a "false".
    if (this.isReadonly()) return undefined;
    // Sans `value`, l'item n'est pas affilie au listbox et seule l'entree
    // `selected` fait foi. On ne consulte surtout pas le listbox ici : en mode
    // simple, isSelected(null) vaut `true` quand rien n'est selectionne.
    if (this.value() === null) return this.selected();
    return this._listbox?.isSelected(this.value()) || this.selected();
  });

  /** When the item has a checkbox, focus the checkbox directly instead of the item itself */
  protected readonly computedTabindex = computed(
    () => this.tabindex() ?? (this.isListboxMultiple() ? -1 : null),
  );

  protected readonly hostClass = computed(() =>
    cssClasses('actee-listbox-item', {
      selected: !!this.computedSelected(),
      readonly: this.isReadonly(),
    }),
  );

  protected handleClick(event: Event): void {
    if (this.isReadonly()) {
      event.preventDefault();
      return;
    }
    if (this.disabled()) return;
    this.clicked.emit();
    if (this.value() !== undefined) {
      this._listbox?.select(this.value());
    }
  }
}
