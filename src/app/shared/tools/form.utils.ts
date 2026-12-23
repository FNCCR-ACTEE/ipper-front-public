import { ValidationError } from '@angular/forms/signals';

export function hasError(errors: readonly ValidationError[], kind: string): boolean {
  return errors.some((e) => e.kind === kind);
}

export function parseInputNumber(value: string): number {
  return Number(value.replace(/[.,]$/, '')) || 0;
}

export function parseOptionalInputNumber(value: string): number | null {
  return value.trim() === '' ? null : parseInputNumber(value);
}
