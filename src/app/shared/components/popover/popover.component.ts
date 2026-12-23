import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Signal,
  signal,
  viewChild,
} from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { PopoverService } from '@shared/components/popover/popover.service';
import { ElementPositionning } from '@shared/tools/element-positionning';
import { OverlayStackService } from '@shared/services/overlay-stack.service';
import type { OverlayHandle } from '@shared/services/overlay-stack.service';

const FOCUSABLE_SELECTOR =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

interface PopoverPosition {
  left: string;
  top: string;
}

@Component({
  selector: 'ipper-popover',
  imports: [NgComponentOutlet],
  templateUrl: './popover.component.html',
  styleUrl: './popover.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PopoverComponent {
  private readonly _service = inject(PopoverService);
  private readonly _elementRef = inject(ElementRef);
  private readonly _overlayStack = inject(OverlayStackService);

  private readonly _popoverRef = viewChild<ElementRef<HTMLElement>>('popoverRef');
  private readonly _position = signal<PopoverPosition | null>(null);

  private _overlayHandle: OverlayHandle | undefined;
  private _openedTarget: HTMLElement | null = null;

  protected readonly request = this._service.request;
  protected readonly position = this._position.asReadonly();
  protected readonly componentInputs = computed<Record<string, unknown>>(() => {
    const request = this.request();
    if (request === null) {
      return {};
    }

    return {
      ...(request.data ? { data: request.data } : {}),
      ...(request.onEmit ? { onEmit: request.onEmit } : {}),
    };
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this._unregisterOverlay());

    effect(() => {
      const request = this.request();

      this._unregisterOverlay();
      this._position.set(null);

      if (request === null) {
        this._openedTarget?.focus();
      }
      this._openedTarget = request?.target ?? null;
    });

    afterRenderEffect({
      write: () => {
        const request = this.request();

        if (request === null || this._overlayHandle !== undefined) {
          return;
        }

        this._overlayHandle = this._overlayStack.register(() => this._service.close(), {
          clickOutsideElement: this._elementRef.nativeElement,
        });
      },
    });

    afterRenderEffect({
      earlyRead: () => this._measure(),
      write: (position: Signal<PopoverPosition | null>) => {
        if (position() === null) {
          return;
        }

        this._position.set(position());
        this._focusFirstElement();
      },
    });
  }

  private _unregisterOverlay(): void {
    this._overlayHandle?.unregister();
    this._overlayHandle = undefined;
  }

  private _measure(): PopoverPosition | null {
    const request = this.request();
    const element = this._popoverRef()?.nativeElement;

    if (request === null || element === undefined) {
      return null;
    }

    return ElementPositionning.setUpPosition(
      request.targetBoundingRect,
      element.getBoundingClientRect(),
      request.position,
    );
  }

  private _focusFirstElement(): void {
    const element = this._popoverRef()?.nativeElement;

    if (element === undefined || element.contains(document.activeElement)) {
      return;
    }

    element.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)?.focus();
  }
}
