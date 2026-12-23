import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { render, RenderResult, screen } from '@testing-library/angular';
import userEvent, { UserEvent } from '@testing-library/user-event';
import { testProviders } from '@testing/ds-test-helpers';
import { InputComponent } from '@shared/components/forms/input/input.component';
import {
  AnchoredPopoverComponent,
  AnchoredPopoverPosition,
} from '@shared/components/anchored-popover/anchored-popover.component';
import { AnchoredPopoverAnchorDirective } from '@shared/components/anchored-popover/popover-anchor.directive';

const wait = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

@Component({
  selector: 'actee-test-host',
  imports: [AnchoredPopoverComponent, AnchoredPopoverAnchorDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button style="margin-bottom: 80px" type="button">Before</button>
    @if (withAnchor()) {
      <input
        aria-describedby="consumer-hint"
        aria-label="Name"
        [acteePopoverAnchor]="bubble"
      />
    }
    <span id="consumer-hint">Consumer hint</span>
    <input
      aria-label="Other"
      [acteePopoverAnchor]="otherBubble"
      [aria-describedby]="otherConsumerHint()"
    />
    <input aria-label="Plain" [acteePopoverAnchor]="plainBubble" />
    <button type="button">After</button>

    <actee-anchored-popover
      #bubble
      [open]="open()"
      [openDelay]="delay()"
      [position]="position()"
      [panelClass]="panelClass()"
    >
      Invalid value
    </actee-anchored-popover>
    <actee-anchored-popover #otherBubble [open]="otherOpen()">
      Other error
    </actee-anchored-popover>
    <actee-anchored-popover #plainBubble [open]="plainOpen()">
      Plain error
    </actee-anchored-popover>
  `,
})
class TestHostComponent {
  readonly withAnchor = signal(true);
  readonly open = signal(false);
  readonly delay = signal(0);
  readonly panelClass = signal('');
  readonly position = signal<AnchoredPopoverPosition>('above');
  readonly otherOpen = signal(false);
  readonly otherConsumerHint = signal<string | null>('other-consumer-hint');
  readonly plainOpen = signal(false);
}

@Component({
  selector: 'actee-test-two-anchors-host',
  imports: [AnchoredPopoverComponent, AnchoredPopoverAnchorDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (withFirst()) {
      <input aria-label="First" [acteePopoverAnchor]="bubble" />
    }
    @if (withSecond()) {
      <input aria-label="Second" [acteePopoverAnchor]="bubble" />
    }
    <actee-anchored-popover #bubble open> Shared error </actee-anchored-popover>
  `,
})
class TwoAnchorsHostComponent {
  readonly withFirst = signal(true);
  readonly withSecond = signal(false);
}

@Component({
  selector: 'actee-test-row-host',
  imports: [AnchoredPopoverComponent, AnchoredPopoverAnchorDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (withRow()) {
      <input aria-label="Name" [acteePopoverAnchor]="bubble" />
      <actee-anchored-popover #bubble open> Row error </actee-anchored-popover>
    }
  `,
})
class RowHostComponent {
  readonly withRow = signal(true);
}

@Component({
  selector: 'actee-test-wrapped-input-host',
  imports: [AnchoredPopoverComponent, AnchoredPopoverAnchorDirective, InputComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <actee-input ariaLabel="Siren" [acteePopoverAnchor]="bubble" />
    <actee-anchored-popover #bubble [open]="open()"> Siren error </actee-anchored-popover>
  `,
})
class WrappedInputHostComponent {
  readonly open = signal(true);
}

describe('AnchoredPopoverComponent', () => {
  let result: RenderResult<TestHostComponent>;
  let hostComponent: TestHostComponent;
  let user: UserEvent;

  const nameInput = (): HTMLElement => screen.getByRole('textbox', { name: 'Name' });
  const bubbleContent = (): HTMLElement => screen.getByText('Invalid value');
  const setAndRender = async (update: () => void): Promise<void> => {
    update();
    await result.fixture.whenStable();
  };

  beforeEach(async () => {
    user = userEvent.setup();
    result = await render(TestHostComponent, { providers: [...testProviders] });
    hostComponent = result.fixture.componentInstance;
    await result.fixture.whenStable();
  });

  describe('accessibility', () => {
    it('should add and remove aria-describedby on an anchor without consumer ids', async () => {
      // Arrange
      const plain = screen.getByRole('textbox', { name: 'Plain' });
      expect(plain, 'closed bubble should not describe the anchor').not.toHaveAttribute(
        'aria-describedby',
      );

      // Act
      await setAndRender(() => hostComponent.plainOpen.set(true));

      // Assert
      expect(plain, 'the bubble describes the anchor').toHaveAccessibleDescription(
        'Plain error',
      );

      // Act
      await setAndRender(() => hostComponent.plainOpen.set(false));

      // Assert
      expect(plain, 'the attribute is removed once closed').not.toHaveAttribute(
        'aria-describedby',
      );
    });

    it('should not render the bubble nor describe the anchor while closed', () => {
      // Assert
      expect(
        screen.queryByText('Invalid value'),
        'closed bubble should not be rendered',
      ).toBeNull();
      expect(nameInput()).toHaveAttribute('aria-describedby', 'consumer-hint');
    });

    it('should describe the anchor by the bubble content while open, keeping the consumer ids', async () => {
      // Act
      await setAndRender(() => hostComponent.open.set(true));

      // Assert
      expect(bubbleContent(), 'open bubble should be visible').toBeVisible();
      expect(nameInput()).toHaveAccessibleDescription('Consumer hint Invalid value');
    });

    it('should restore the consumer ids when the bubble closes', async () => {
      // Arrange
      await setAndRender(() => hostComponent.open.set(true));

      // Act
      await setAndRender(() => hostComponent.open.set(false));

      // Assert
      expect(screen.queryByText('Invalid value')).toBeNull();
      expect(nameInput(), 'only the consumer id should remain').toHaveAttribute(
        'aria-describedby',
        'consumer-hint',
      );
    });

    it('should keep describing the anchor when the consumer rebinds aria-describedby', async () => {
      // Arrange
      const other = screen.getByRole('textbox', { name: 'Other' });
      await setAndRender(() => hostComponent.otherOpen.set(true));

      // Act
      await setAndRender(() => hostComponent.otherConsumerHint.set('consumer-hint'));

      // Assert
      expect(
        other,
        'consumer binding update should not drop the bubble',
      ).toHaveAccessibleDescription('Consumer hint Other error');
    });

    it('should not expose a tooltip role', async () => {
      // Act
      await setAndRender(() => hostComponent.open.set(true));

      // Assert
      expect(screen.queryByRole('tooltip'), 'the bubble is not a tooltip').toBeNull();
    });
  });

  describe('focus and keyboard', () => {
    it('should keep the focus on the anchor when the bubble opens', async () => {
      // Arrange
      await user.click(nameInput());

      // Act
      await setAndRender(() => hostComponent.open.set(true));

      // Assert
      expect(nameInput(), 'opening must not move the focus').toHaveFocus();
    });

    it('should not close the bubble on Escape', async () => {
      // Arrange
      await user.click(nameInput());
      await setAndRender(() => hostComponent.open.set(true));

      // Act
      await user.keyboard('{Escape}');
      await result.fixture.whenStable();

      // Assert
      expect(bubbleContent(), 'only `open` drives the bubble').toBeVisible();
    });

    it('should not give the focus back to the anchor when the bubble closes', async () => {
      // Arrange
      await user.click(nameInput());
      await setAndRender(() => hostComponent.open.set(true));
      await user.click(screen.getByRole('button', { name: 'After' }));

      // Act
      await setAndRender(() => hostComponent.open.set(false));
      await wait(0);

      // Assert
      expect(
        screen.getByRole('button', { name: 'After' }),
        'focus should stay where the user put it',
      ).toHaveFocus();
    });
  });

  describe('delay', () => {
    it('should open after openDelay', async () => {
      // Arrange
      await setAndRender(() => hostComponent.delay.set(50));

      // Act
      await setAndRender(() => hostComponent.open.set(true));

      // Assert
      expect(screen.queryByText('Invalid value'), 'not open before the delay').toBeNull();
      await wait(80);
      await result.fixture.whenStable();
      expect(bubbleContent(), 'open after the delay').toBeVisible();
    });

    it('should not open when closed before the delay', async () => {
      // Arrange
      await setAndRender(() => hostComponent.delay.set(50));
      await setAndRender(() => hostComponent.open.set(true));

      // Act
      await setAndRender(() => hostComponent.open.set(false));
      await wait(80);
      await result.fixture.whenStable();

      // Assert
      expect(
        screen.queryByText('Invalid value'),
        'a short-lived error never opens the bubble',
      ).toBeNull();
    });
  });

  describe('position', () => {
    const paneRect = (): DOMRect =>
      bubbleContent().closest<HTMLElement>('.cdk-overlay-pane')!.getBoundingClientRect();

    it('should open above the anchor by default', async () => {
      // Act
      await setAndRender(() => hostComponent.open.set(true));

      // Assert
      expect(paneRect().bottom, 'bubble above the anchor').toBeLessThanOrEqual(
        nameInput().getBoundingClientRect().top,
      );
    });

    it('should open below the anchor with position="below"', async () => {
      // Act
      await setAndRender(() => {
        hostComponent.position.set('below');
        hostComponent.open.set(true);
      });

      // Assert
      expect(paneRect().top, 'bubble below the anchor').toBeGreaterThanOrEqual(
        nameInput().getBoundingClientRect().bottom,
      );
    });
  });

  describe('panelClass', () => {
    it('should add the given class to the overlay pane next to the popover class', async () => {
      // Act
      await setAndRender(() => {
        hostComponent.panelClass.set('app-error-bubble');
        hostComponent.open.set(true);
      });

      // Assert
      const pane = bubbleContent().closest<HTMLElement>('.cdk-overlay-pane');
      expect(pane).toHaveClass('actee-popover');
      expect(pane).toHaveClass('app-error-bubble');
    });
  });

  describe('anchor lifecycle', () => {
    it('should not open without an anchor', async () => {
      // Act
      await setAndRender(() => {
        hostComponent.withAnchor.set(false);
        hostComponent.open.set(true);
      });

      // Assert
      expect(screen.queryByText('Invalid value'), 'no anchor, no bubble').toBeNull();
    });

    it('should close the bubble when its anchor is destroyed', async () => {
      // Arrange
      await setAndRender(() => hostComponent.open.set(true));

      // Act
      await setAndRender(() => hostComponent.withAnchor.set(false));

      // Assert
      expect(screen.queryByText('Invalid value')).toBeNull();
    });
  });
});

describe('AnchoredPopoverComponent with several anchors', () => {
  it('should warn, use the newest anchor and keep it when the previous one is destroyed', async () => {
    // Arrange
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const result = await render(TwoAnchorsHostComponent, {
      providers: [...testProviders],
    });
    await result.fixture.whenStable();

    // Act
    result.fixture.componentInstance.withSecond.set(true);
    await result.fixture.whenStable();

    // Assert
    const second = screen.getByRole('textbox', { name: 'Second' });
    expect(warn, 'only one anchor per popover is supported').toHaveBeenCalled();
    expect(screen.getByRole('textbox', { name: 'First' })).not.toHaveAttribute(
      'aria-describedby',
    );
    expect(second).toHaveAccessibleDescription('Shared error');

    // Act
    result.fixture.componentInstance.withFirst.set(false);
    await result.fixture.whenStable();

    // Assert
    expect(
      screen.getByText('Shared error'),
      'the newest anchor stays registered',
    ).toBeVisible();
    expect(second).toHaveAccessibleDescription('Shared error');
  });
});

describe('AnchoredPopoverComponent in a destroyed row', () => {
  it('should remove the bubble with its anchor', async () => {
    // Arrange
    const result = await render(RowHostComponent, { providers: [...testProviders] });
    await result.fixture.whenStable();
    expect(screen.getByText('Row error')).toBeVisible();

    // Act
    result.fixture.componentInstance.withRow.set(false);
    await result.fixture.whenStable();

    // Assert
    expect(screen.queryByText('Row error')).toBeNull();
  });
});

describe('AnchoredPopoverComponent anchored to a component wrapping its input', () => {
  it('should describe the wrapped input, not the wrapper', async () => {
    // Arrange
    const result = await render(WrappedInputHostComponent, {
      providers: [...testProviders],
    });
    await result.fixture.whenStable();
    const wrappedInput = screen.getByRole('textbox', { name: 'Siren' });

    // Assert
    expect(
      wrappedInput,
      'the focusable control is described',
    ).toHaveAccessibleDescription('Siren error');
    expect(wrappedInput.closest('actee-input')).not.toHaveAttribute('aria-describedby');

    // Act
    result.fixture.componentInstance.open.set(false);
    await result.fixture.whenStable();

    // Assert
    expect(wrappedInput, 'the id is removed once closed').not.toHaveAttribute(
      'aria-describedby',
    );
  });
});
