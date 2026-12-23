import { OverlayModule } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { render, RenderResult, screen } from '@testing-library/angular';
import userEvent, { UserEvent } from '@testing-library/user-event';
import { testProviders } from '@testing/ds-test-helpers';
import { PopoverDirective } from '@shared/directives/popover.directive';

/** Focus return is deferred to the next macrotask by the directive. */
const nextMacrotask = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0));

@Component({
  selector: 'actee-test-host',
  imports: [OverlayModule, PopoverDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button #origin="cdkOverlayOrigin" type="button" cdkOverlayOrigin>Open</button>
    <ng-template
      acteePopover
      cdkConnectedOverlay
      cdkConnectedOverlayPanelClass="test-panel"
      [acteePopoverRestoreFocus]="restoreFocus()"
      [cdkConnectedOverlayOrigin]="origin"
    >
      <button type="button">First</button>
      <button type="button">Second</button>
      <button aria-selected="true" type="button">Last</button>
    </ng-template>
  `,
})
class TestHostComponent {
  readonly popover = viewChild.required(PopoverDirective);
  readonly restoreFocus = signal<boolean | string>(true);
}

@Component({
  selector: 'actee-test-open-on-init-host',
  imports: [OverlayModule, PopoverDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button #origin="cdkOverlayOrigin" type="button" cdkOverlayOrigin>Open</button>
    <ng-template
      acteePopover
      cdkConnectedOverlay
      [cdkConnectedOverlayOpen]="true"
      [cdkConnectedOverlayOrigin]="origin"
    >
      <span>Opened on init</span>
    </ng-template>
  `,
})
class OpenOnInitHostComponent {}

describe('PopoverDirective', () => {
  let result: RenderResult<TestHostComponent>;
  let hostComponent: TestHostComponent;
  let user: UserEvent;

  const trigger = (): HTMLElement => screen.getByRole('button', { name: 'Open' });
  const pane = (): HTMLElement | null =>
    screen.getByRole('button', { name: 'First' }).closest('.cdk-overlay-pane');

  beforeEach(async () => {
    user = userEvent.setup();
    result = await render(TestHostComponent, { providers: [...testProviders] });
    hostComponent = result.fixture.componentInstance;
    await result.fixture.whenStable();
  });

  afterEach(() => {
    hostComponent.popover().close();
  });

  describe('open and close', () => {
    it('should render the content and expose isOpen when opened', () => {
      // Act
      hostComponent.popover().open();

      // Assert
      expect(
        screen.getByRole('button', { name: 'First' }),
        'content should be rendered',
      ).toBeVisible();
      expect(hostComponent.popover().isOpen()).toBe(true);
    });

    it('should remove the content and reset isOpen when closed', () => {
      // Arrange
      hostComponent.popover().open();

      // Act
      hostComponent.popover().close();

      // Assert
      expect(
        screen.queryByRole('button', { name: 'First' }),
        'content should be removed',
      ).toBeNull();
      expect(hostComponent.popover().isOpen()).toBe(false);
    });
  });

  describe('styling', () => {
    it('should style the overlay pane as a popover, keeping the consumer panel classes', () => {
      // Act
      hostComponent.popover().open();

      // Assert
      expect(pane()).toHaveClass('actee-popover');
      expect(pane(), 'consumer panelClass should be preserved').toHaveClass('test-panel');
    });
  });

  describe('focus on open', () => {
    it('should focus the aria-selected item by default', () => {
      // Act
      hostComponent.popover().open();

      // Assert
      expect(screen.getByRole('button', { name: 'Last' })).toHaveFocus();
    });

    it('should focus the first item with "first"', () => {
      // Act
      hostComponent.popover().open('first');

      // Assert
      expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();
    });

    it('should focus the last item with "last"', () => {
      // Act
      hostComponent.popover().open('last');

      // Assert
      expect(screen.getByRole('button', { name: 'Last' })).toHaveFocus();
    });
  });

  describe('focus on close', () => {
    it('should give the focus back to the origin by default', async () => {
      // Arrange
      await user.click(trigger());
      hostComponent.popover().open();

      // Act
      hostComponent.popover().close();
      await nextMacrotask();

      // Assert
      expect(trigger(), 'focus should return to the origin').toHaveFocus();
    });

    it('should not give the focus back when acteePopoverRestoreFocus is false', async () => {
      // Arrange
      hostComponent.restoreFocus.set(false);
      await result.fixture.whenStable();
      hostComponent.popover().open();

      // Act
      hostComponent.popover().close();
      await nextMacrotask();

      // Assert
      expect(trigger(), 'focus should not return to the origin').not.toHaveFocus();
    });

    it('should coerce the "false" string of acteePopoverRestoreFocus', async () => {
      // Arrange
      hostComponent.restoreFocus.set('false');
      await result.fixture.whenStable();
      hostComponent.popover().open();

      // Act
      hostComponent.popover().close();
      await nextMacrotask();

      // Assert
      expect(trigger()).not.toHaveFocus();
    });
  });
});

describe('PopoverDirective opened on init', () => {
  it('should style the overlay pane as a popover', async () => {
    // Arrange
    const result = await render(OpenOnInitHostComponent, {
      providers: [...testProviders],
    });
    await result.fixture.whenStable();

    // Assert
    expect(
      screen.getByText('Opened on init').closest('.cdk-overlay-pane'),
      'the overlay is created before the panelClass merge',
    ).toHaveClass('actee-popover');
  });
});
