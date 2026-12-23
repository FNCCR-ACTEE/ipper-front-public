import { CdkConnectedOverlay, ConnectedPosition } from '@angular/cdk/overlay';
import { Directive, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

export const SELECT_OVERLAY_POSITIONS: ConnectedPosition[] = [
  {
    originX: 'start',
    originY: 'bottom',
    overlayX: 'start',
    overlayY: 'top',
    offsetY: 4,
  },
  {
    originX: 'start',
    originY: 'top',
    overlayX: 'start',
    overlayY: 'bottom',
    offsetY: -4,
  },
  {
    originX: 'end',
    originY: 'bottom',
    overlayX: 'end',
    overlayY: 'top',
    offsetY: 4,
  },
];

/**
 * Gives a select list overlay the look and behaviour of `actee-select-input`: positions,
 * transparent backdrop closing the list, panel class, width of the trigger.
 *
 * To put on the `ng-template` holding `acteePopover`, for example with `button[acteeInlineSelect]`.
 * Carries `CdkConnectedOverlay` as a host directive: do not add `cdkConnectedOverlay`. Only the
 * exposed `cdkConnectedOverlay*` inputs can be bound, and they take precedence over the defaults.
 */
@Directive({
  selector: 'ng-template[acteeSelectOverlay]',
  hostDirectives: [
    {
      directive: CdkConnectedOverlay,
      inputs: [
        'cdkConnectedOverlayOrigin',
        'cdkConnectedOverlayOpen',
        'cdkConnectedOverlayPositions',
        'cdkConnectedOverlayWidth',
        'cdkConnectedOverlayMinWidth',
        'cdkConnectedOverlayDisableClose',
      ],
      outputs: [
        'backdropClick',
        'attach',
        'detach',
        'overlayKeydown',
        'overlayOutsideClick',
        'positionChange',
      ],
    },
  ],
})
export class SelectOverlayDirective {
  constructor() {
    const overlay = inject(CdkConnectedOverlay);
    overlay.positions = SELECT_OVERLAY_POSITIONS;
    overlay.matchWidth = true;
    overlay.hasBackdrop = true;
    overlay.backdropClass = 'actee-select-input__backdrop';
    overlay.panelClass = 'actee-select-input__dropdown';

    overlay.backdropClick
      .pipe(takeUntilDestroyed())
      .subscribe(() => overlay.detachOverlay());
  }
}
