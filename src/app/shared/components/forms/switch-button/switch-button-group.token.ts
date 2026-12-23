import { InjectionToken } from '@angular/core';

/**
 * Injection token used by SwitchButtonComponent to access its parent group
 * without creating a circular import dependency.
 */
export interface SwitchButtonGroup<T = unknown> {
  value(): T | undefined;
  isDisabled(): boolean;
  readonly(): boolean;
  select(value: T): void;
}

export const SWITCH_BUTTON_GROUP = new InjectionToken<SwitchButtonGroup>(
  'SWITCH_BUTTON_GROUP',
);

/**
 * Minimal interface exposed by each SwitchButtonComponent so the group
 * can query its children without importing the component class directly.
 */
export interface SwitchButton {
  value(): unknown;
}

export const SWITCH_BUTTON = new InjectionToken<SwitchButton>('SWITCH_BUTTON');
