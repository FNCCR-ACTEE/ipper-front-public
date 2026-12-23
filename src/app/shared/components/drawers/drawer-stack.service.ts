import { afterRenderEffect, computed, inject, Injectable, signal } from '@angular/core';
import {
  OverlayHandle,
  OverlayStackService,
} from '@shared/services/overlay-stack.service';

export interface DrawerRegistration {
  id: string;
  zIndex: string;
  backdropZIndex: string;
}

interface DrawerEntry {
  id: string;
  overlayHandle: OverlayHandle;
  zIndex: string;
  backdropZIndex: string;
}

const DRAWER_Z_INDEX_BASE_VAR = 'var(--drawer-z-index-base)';
const Z_INDEX_INCREMENT = 2; // +2 pour backdrop + drawer

@Injectable({
  providedIn: 'root',
})
export class DrawerStackService {
  private static nextId = 0;
  private readonly overlayStack = inject(OverlayStackService);
  private readonly _stack = signal<DrawerEntry[]>([]);

  readonly stack = this._stack.asReadonly();
  readonly hasOpenDrawers = computed(() => this._stack().length > 0);
  readonly topDrawerId = computed(() => this._stack().at(-1)?.id ?? null);

  constructor() {
    // Escape key handling is delegated to OverlayStackService.
    // DrawerStackService only manages body overflow and z-index.
    afterRenderEffect({
      write: () => {
        document.body.style.overflow = this.hasOpenDrawers() ? 'hidden' : 'auto';
      },
    });
  }

  register(closeCallback: () => void): DrawerRegistration {
    const id = `drawer-${DrawerStackService.nextId++}`;
    const currentStack = this._stack();
    const zIndex = `calc(${DRAWER_Z_INDEX_BASE_VAR} + (${currentStack.length} * ${Z_INDEX_INCREMENT}))`;
    const backdropZIndex = `calc(${DRAWER_Z_INDEX_BASE_VAR} + (${currentStack.length} * ${Z_INDEX_INCREMENT}) - 1)`;

    const overlayHandle = this.overlayStack.register(closeCallback);

    const entry: DrawerEntry = { id, overlayHandle, zIndex, backdropZIndex };
    this._stack.update((stack) => [...stack, entry]);

    return { id, zIndex, backdropZIndex };
  }

  unregister(id: string): void {
    const entry = this._stack().find((e) => e.id === id);
    if (entry) {
      // Unregister from overlay stack without re-calling the close callback
      // (the component has already handled its visual close).
      entry.overlayHandle.unregister();
    }
    this._stack.update((stack) => stack.filter((entry) => entry.id !== id));
  }

  closeTopDrawer(): boolean {
    const stack = this._stack();
    if (stack.length === 0) return false;

    const top = stack[stack.length - 1];
    // Delegates to OverlayHandle: calls close callback + unregisters from overlay stack.
    // The DrawerComponent's afterRenderEffect will then call unregister() to clean up
    // the drawer stack entry.
    top.overlayHandle.close();
    return true;
  }

  isTopDrawer(id: string): boolean {
    return this.topDrawerId() === id;
  }

  getZIndexById(id: string): string | null {
    const entry = this._stack().find((e) => e.id === id);
    return entry?.zIndex ?? null;
  }

  getBackdropZIndexById(id: string): string | null {
    const entry = this._stack().find((e) => e.id === id);
    return entry?.backdropZIndex ?? null;
  }
}
