import { DestroyRef, DOCUMENT, inject, Injectable } from '@angular/core';
import { Dispatcher } from '@ngrx/signals/events';
import { analyticsEvents } from './analytics.events';

@Injectable({ providedIn: 'root' })
export class TooltipTracker {
  private readonly _document = inject(DOCUMENT);
  private readonly _dispatcher = inject(Dispatcher);
  private readonly _destroyRef = inject(DestroyRef);

  constructor() {
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of Array.from(mutation.addedNodes)) {
          if (node instanceof HTMLElement && node.matches('[role="tooltip"]')) {
            this._dispatcher.dispatch(
              analyticsEvents.track({
                event: 'tooltip_opened',
                params: this.readParams(node),
              }),
            );
          }
        }
      }
    });

    observer.observe(this._document.body, { childList: true });
    this._destroyRef.onDestroy(() => observer.disconnect());
  }

  private readParams(tooltip: HTMLElement): Record<string, string> {
    const body = tooltip.querySelector('.actee-tooltip__body');
    const title = this.readText(tooltip.querySelector('.actee-tooltip__title'));

    return {
      ...(title ? { title } : {}),
      content: this.readText(body) || this.readText(tooltip),
    };
  }

  private readText(element: Element | null): string {
    return (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
  }
}
