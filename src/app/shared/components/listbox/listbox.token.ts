import { InjectionToken, Signal } from '@angular/core';

export const ACTEE_LISTBOX_TOKEN = new InjectionToken<Listbox<string | number | null>>(
  'LISTBOX',
);

export interface Listbox<T extends string | number | null | (string | number | null)[]> {
  id: Signal<string>;
  isSelected(value: T): boolean;
  select(value: T): void;
  multiple: Signal<boolean>;
  readonly: Signal<boolean>;
}
