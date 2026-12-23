import { Directive, input } from '@angular/core';

@Directive()
export abstract class CommonPopoverComponent<T = Record<string, unknown>, E = unknown> {
  data = input<T>();
  onEmit = input<(value: unknown) => void>();

  protected emit(value: E): void {
    const emitFn = this.onEmit();
    if (emitFn) {
      emitFn(value);
    }
  }
}
