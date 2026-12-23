import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  afterRenderEffect,
  booleanAttribute,
  effect,
  forwardRef,
  inject,
  input,
  model,
} from '@angular/core';

import { _IdGenerator } from '@angular/cdk/a11y';
import { NgTemplateOutlet } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { Subject, debounceTime, map, merge, scan } from 'rxjs';
import { FocusHelper } from '@shared/tools/focus-helper.utils';
import { normalizeString } from '@shared/tools/string.utils';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { SelectOptionValue } from '@shared/components/forms/select-input/select-input.component';
import { ACTEE_LISTBOX_TOKEN, Listbox } from '@shared/components/listbox/listbox.token';
import { SelectListboxValue } from '@shared/components/listbox/listbox.types';

const TYPEAHEAD_RESET_DELAY_MS = 800;

/**
 * This component provides basic listbox capabilities. It is meant to be used with the PopoverDirective for styles and focus capabilities as well as the CdkConnectedOverlay for displaying above content.
 *
 * Providing a value to the listbox will activate automatic synchronization with the children listbox items.
 */
@Component({
  selector: 'actee-listbox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'actee-listbox',
    '[attr.id]': 'id()',
    '[attr.aria-multiselectable]': 'multiple() || null',
    '[class.actee-listbox--readonly]': 'readonly()',
    '(keydown)': 'handleKeyDown($event)',
    '[style.maxHeight.px]': 'maxHeight()',
  },
  templateUrl: './listbox.component.html',
  styleUrls: ['./listbox.component.less'],
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet, InputComponent],
  providers: [
    {
      provide: ACTEE_LISTBOX_TOKEN,
      useExisting: forwardRef(() => ListboxComponent),
    },
  ],
})
export class ListboxComponent<V extends SelectListboxValue> implements Listbox<V> {
  private readonly _nativeElement = inject(ElementRef).nativeElement;

  readonly id = input(inject(_IdGenerator).getId('actee-listbox'));
  readonly maxHeight = input<number>();
  readonly searchPlaceholder = input<string>('Filtrer');
  readonly value = model<V | null>(null);
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly searchable = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly search = model('');

  protected readonly listboxItemsId = inject(_IdGenerator).getId('actee-listbox__items');
  protected readonly focusHelper = new FocusHelper(this._nativeElement);

  private get _hasFocusedItem(): boolean {
    return !!this._nativeElement.querySelector(`#${this.listboxItemsId}:focus-within`);
  }

  private readonly _normalizedTypedChar$ = new Subject<string>();

  private readonly _resetTypeahead$ = this._normalizedTypedChar$.pipe(
    debounceTime(TYPEAHEAD_RESET_DELAY_MS),
    map(() => ''),
  );

  private readonly typeaheadCurrentQuery$ = merge(
    this._normalizedTypedChar$,
    this._resetTypeahead$,
  ).pipe(scan((acc, value) => (value === '' ? '' : acc + value), ''));
  readonly typeaheadCurrentQuery = toSignal(this.typeaheadCurrentQuery$, {
    initialValue: '',
  });

  constructor() {
    effect(() => {
      if (!this.readonly()) return;
      if (this.multiple()) {
        throw new Error('actee-listbox: readonly cannot be combined with multiple');
      }
      const value = this.value();
      if (value !== null && value !== undefined) {
        throw new Error('actee-listbox: a readonly listbox cannot hold a value');
      }
    });

    afterRenderEffect({
      write: () => {
        const query = this.typeaheadCurrentQuery();
        if (!query) return;

        const focusableItems = this.focusHelper.focusableItems;
        const matchingItem = focusableItems.find((item) => {
          const label = normalizeString(item.textContent?.trim() || '');
          return label.startsWith(query);
        });

        if (matchingItem) {
          matchingItem.focus();
        }
      },
    });
  }

  isSelected(value: V): boolean {
    if (this.multiple()) {
      const currentValue = this.value();
      if (currentValue === null) return false;
      if (!Array.isArray(currentValue)) return currentValue === value;
      return currentValue.includes(value as SelectOptionValue);
    } else {
      return this.value() === value;
    }
  }

  select(value: V): void {
    if (this.multiple()) {
      this.value.update((currentValue) => {
        let newValue: unknown;
        if (currentValue === null) {
          newValue = [value];
        } else if (!Array.isArray(currentValue)) {
          newValue = currentValue === value ? [] : [value, currentValue];
        } else {
          const indexOfValue = currentValue.indexOf(value as SelectOptionValue);
          newValue =
            indexOfValue > -1
              ? [
                  ...currentValue.slice(0, indexOfValue),
                  ...currentValue.slice(indexOfValue + 1),
                ]
              : [...currentValue, value];
        }
        return newValue as V;
      });
    } else {
      this.value.set(value);
    }
  }

  /**
   * Handle keyboard navigation
   */
  protected handleKeyDown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.focusHelper.focusNext();
        break;

      case 'ArrowUp':
        event.preventDefault();
        this.focusHelper.focusPrevious();
        break;

      case 'Tab':
        event.preventDefault();
        if (event.shiftKey) {
          this.focusHelper.focusPrevious();
        } else {
          this.focusHelper.focusNext();
        }
        break;

      default:
        if (this._hasFocusedItem) {
          this.handleTypeahead(event.key);
        }
        break;
    }
  }

  /**
   * Typeahead management (typing characters directly on an option to focus the corresponding one)
   */
  private handleTypeahead(key: string): void {
    // Only accept printable characters
    if (key.length !== 1 || !key.match(/[\p{L}\p{N}]/u)) {
      return;
    }

    this._normalizedTypedChar$.next(normalizeString(key));
  }
}
