import { afterRenderEffect, computed, Injectable, signal } from '@angular/core';

/**
 * Options passed to OverlayStackService.register().
 */
export interface OverlayOptions {
  clickOutsideElement?: HTMLElement;
}

export interface OverlayHandle {
  close: () => void;
  unregister: () => void;
}

interface OverlayEntry {
  id: string;
  close: () => void;
  clickOutsideElement?: HTMLElement;
}

@Injectable({ providedIn: 'root' })
export class OverlayStackService {
  private static nextId = 0;
  private readonly _stack = signal<OverlayEntry[]>([]);
  public readonly hasOpenOverlays = computed(() => this._stack().length > 0);

  constructor() {
    afterRenderEffect({
      write: () => {
        if (this.hasOpenOverlays()) {
          window.addEventListener('keydown', this.escapeHandler, { capture: true });
          document.addEventListener('click', this.clickOutsideHandler);
        } else {
          window.removeEventListener('keydown', this.escapeHandler, { capture: true });
          document.removeEventListener('click', this.clickOutsideHandler);
        }
      },
    });
  }

  register(closeCallback: () => void, options?: OverlayOptions): OverlayHandle {
    const id = `overlay-${OverlayStackService.nextId++}`;
    let unregistered = false;

    const doUnregister = (): void => {
      if (unregistered) return;
      unregistered = true;
      this._stack.update((s) => s.filter((e) => e.id !== id));
    };

    const handle: OverlayHandle = {
      close: () => {
        if (unregistered) return;
        doUnregister();
        closeCallback();
      },
      unregister: doUnregister,
    };

    this._stack.update((s) => [
      ...s,
      { id, close: handle.close, clickOutsideElement: options?.clickOutsideElement },
    ]);

    return handle;
  }

  private readonly escapeHandler = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') {
      const closed = this.closeTop();
      if (closed) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
  };

  private readonly clickOutsideHandler = (event: MouseEvent): void => {
    const top = this._stack().at(-1);
    if (!top?.clickOutsideElement) return;

    const target = event.target as Node;
    if (!top.clickOutsideElement.contains(target)) {
      top.close();
    }
  };

  private closeTop(): boolean {
    const top = this._stack().at(-1);
    if (!top) return false;
    top.close();
    return true;
  }
}
