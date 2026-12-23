import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import {
  afterEveryRender,
  afterRenderEffect,
  booleanAttribute,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { delay, filter, map, take, tap } from 'rxjs';
import { FocusHelper } from '@shared/tools/focus-helper.utils';

export type PopoverOpenFocusElement = 'first' | 'last' | 'current';

@Directive({
  selector: '[acteePopover]',
  exportAs: 'acteePopover',
})
export class PopoverDirective {
  private readonly _cssClass = 'actee-popover';
  private readonly _cdkConnectedOverlay = inject(CdkConnectedOverlay);
  private readonly _destroyRef = inject(DestroyRef);

  private readonly _isOpen = signal(false);
  readonly isOpen = this._isOpen.asReadonly();

  readonly restoreFocus = input(true, {
    alias: 'acteePopoverRestoreFocus',
    transform: booleanAttribute,
  });

  constructor() {
    this._cdkConnectedOverlay.attach
      .pipe(
        tap(() => this._isOpen.set(true)),
        // An overlay opened on init is created before the panelClass merge below.
        tap(() => this._cdkConnectedOverlay.overlayRef.addPanelClass(this._cssClass)),
        takeUntilDestroyed(this._destroyRef),
      )
      .subscribe();

    /** Focus popover trigger when closing */
    this._cdkConnectedOverlay.detach
      .pipe(
        tap(() => this._isOpen.set(false)),
        filter(() => this.restoreFocus()),
        map(() => this._getOriginElement()),
        filter((origin): origin is HTMLElement => !!origin),
        delay(0), // This delay is to ensure that the click event has fully bubbled out of the view before we focus the origin
        tap((origin) => origin.focus()),
        takeUntilDestroyed(this._destroyRef),
      )
      .subscribe();

    /** Combine custom panel classes with 'actee-popover' class */
    afterRenderEffect(() => {
      const overlayPanelClass = this._cdkConnectedOverlay.panelClass;
      const classes = Array.isArray(overlayPanelClass)
        ? overlayPanelClass
        : overlayPanelClass
          ? [overlayPanelClass]
          : [];

      if (!classes.includes(this._cssClass)) {
        this._cdkConnectedOverlay.panelClass = [this._cssClass, ...classes];
      }
    });

    afterEveryRender({
      write: () => {
        if (this._isOpen()) this._cdkConnectedOverlay.overlayRef?.updatePosition();
      },
    });
  }

  /**
   * Open the popover. By default, will try to focus the `aria-selected` or `aria-current` element.
   * Otherwise, focuses the first element.
   *
   * Giving 'first' or 'last' will help with keyboard ArrowUp and ArrowDown events to open on the first or last focusable element.
   *
   * @param posToFocus Position of the element we want to focus
   */
  open(posToFocus: PopoverOpenFocusElement = 'current'): void {
    this._cdkConnectedOverlay.attach
      .pipe(
        take(1),
        map(() => this._cdkConnectedOverlay.overlayRef.overlayElement),
        map((popoverEl) => new FocusHelper(popoverEl)),
        tap((focusHelper) => {
          switch (posToFocus) {
            case 'current':
              focusHelper.focusCurrent();
              break;
            case 'first':
              focusHelper.focusFirst();
              break;
            case 'last':
              focusHelper.focusLast();
              break;
          }
        }),
      )
      .subscribe();

    this._cdkConnectedOverlay.attachOverlay();
  }

  close(): void {
    this._cdkConnectedOverlay.detachOverlay();
  }

  private _getOriginElement(): HTMLElement | undefined {
    const origin = this._cdkConnectedOverlay.origin;
    if (origin instanceof CdkOverlayOrigin)
      return origin.elementRef.nativeElement as HTMLElement;
    if (origin instanceof ElementRef) return origin.nativeElement as HTMLElement;
    if (origin instanceof HTMLElement) return origin;
    return undefined;
  }
}
