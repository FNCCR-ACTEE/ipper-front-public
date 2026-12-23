import {
  CdkConnectedOverlay,
  ConnectedPosition,
  OverlayModule,
} from '@angular/cdk/overlay';
import { installJsdomLayout, uninstallJsdomLayout } from '@testing/jsdom-layout';
import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { render, RenderResult, screen } from '@testing-library/angular';
import { testProviders } from '@testing/ds-test-helpers';
import { PopoverDirective } from '@shared/directives/popover.directive';
import {
  SELECT_OVERLAY_POSITIONS,
  SelectOverlayDirective,
} from '@shared/directives/select-overlay.directive';

const CUSTOM_POSITIONS: ConnectedPosition[] = [
  { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom' },
];

@Component({
  selector: 'actee-test-host',
  imports: [OverlayModule, PopoverDirective, SelectOverlayDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      #origin="cdkOverlayOrigin"
      type="button"
      cdkOverlayOrigin
      style="width: 240px"
    >
      Open
    </button>
    <ng-template acteePopover acteeSelectOverlay [cdkConnectedOverlayOrigin]="origin">
      <button type="button">Option</button>
    </ng-template>
  `,
})
class TestHostComponent {
  readonly popover = viewChild.required(PopoverDirective);
  readonly overlay = viewChild.required(CdkConnectedOverlay);
}

@Component({
  selector: 'actee-test-custom-positions-host',
  imports: [OverlayModule, PopoverDirective, SelectOverlayDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button #origin="cdkOverlayOrigin" type="button" cdkOverlayOrigin>Open</button>
    <ng-template
      acteePopover
      acteeSelectOverlay
      [cdkConnectedOverlayOrigin]="origin"
      [cdkConnectedOverlayPositions]="positions"
      [cdkConnectedOverlayWidth]="400"
    >
      <button type="button">Option</button>
    </ng-template>
  `,
})
class CustomPositionsHostComponent {
  readonly positions = CUSTOM_POSITIONS;
  readonly popover = viewChild.required(PopoverDirective);
  readonly overlay = viewChild.required(CdkConnectedOverlay);
}

describe('SelectOverlayDirective', () => {
  // `overlay.matchWidth` recopie la largeur de l'origine depuis son rect,
  // que jsdom ne calcule pas. Voir test-utils/jsdom-layout.ts.
  beforeEach(() => installJsdomLayout());
  afterEach(() => uninstallJsdomLayout());

  let result: RenderResult<TestHostComponent>;
  let hostComponent: TestHostComponent;

  const pane = (): HTMLElement | null =>
    screen.getByRole('button', { name: 'Option' }).closest('.cdk-overlay-pane');

  beforeEach(async () => {
    result = await render(TestHostComponent, { providers: [...testProviders] });
    hostComponent = result.fixture.componentInstance;
    await result.fixture.whenStable();
  });

  afterEach(() => {
    hostComponent.popover().close();
  });

  it('should open below the origin, as actee-select-input', () => {
    // Assert
    expect(hostComponent.overlay().positions).toEqual(SELECT_OVERLAY_POSITIONS);
  });

  it('should style the pane as the actee-select-input list', async () => {
    // Act
    hostComponent.popover().open();
    await result.fixture.whenStable();

    // Assert
    expect(pane()).toHaveClass('actee-select-input__dropdown');
    expect(pane(), 'popover class should be kept').toHaveClass('actee-popover');
  });

  it('should give the pane the width of the origin', () => {
    // Act
    hostComponent.popover().open();

    // Assert
    expect(pane()!.style.width).toBe('240px');
  });

  it('should close on a click on the transparent backdrop', () => {
    // Arrange
    hostComponent.popover().open();
    const backdrop = document.querySelector<HTMLElement>('.actee-select-input__backdrop');

    // Act
    backdrop!.click();

    // Assert
    expect(hostComponent.popover().isOpen()).toBe(false);
    expect(screen.queryByRole('button', { name: 'Option' })).toBeNull();
  });
});

describe('SelectOverlayDirective with explicit bindings', () => {
  it('should let the explicit bindings take precedence', async () => {
    // Arrange
    const result = await render(CustomPositionsHostComponent, {
      providers: [...testProviders],
    });
    await result.fixture.whenStable();
    const host = result.fixture.componentInstance;

    // Act
    host.popover().open();

    // Assert
    expect(host.overlay().positions).toEqual(CUSTOM_POSITIONS);
    expect(
      screen
        .getByRole('button', { name: 'Option' })
        .closest<HTMLElement>('.cdk-overlay-pane')!.style.width,
    ).toBe('400px');
    host.popover().close();
  });
});
