import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { render, RenderResult, screen } from '@testing-library/angular';
import userEvent, { UserEvent } from '@testing-library/user-event';
import { PopoverDirective } from '@shared/directives/popover.directive';
import { testProviders } from '@testing/ds-test-helpers';
import { ListboxItemComponent } from '@shared/components/listbox/listbox-item/listbox-item.component';
import { ListboxComponent } from '@shared/components/listbox/listbox.component';
import { InlineSelectDirective } from '@shared/components/forms/inline-input/inline-select.directive';

/** PopoverDirective gives the focus back after a `delay(0)`. */
const nextMacrotask = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0));

const OPTIONS = [
  { value: 'solar', label: 'Solaire' },
  { value: 'wind', label: 'Éolien' },
  { value: 'hydro', label: 'Hydraulique' },
];

@Component({
  selector: 'actee-test-host',
  imports: [
    CdkConnectedOverlay,
    CdkOverlayOrigin,
    PopoverDirective,
    ListboxComponent,
    ListboxItemComponent,
    InlineSelectDirective,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      #origin="cdkOverlayOrigin"
      type="button"
      aria-label="Filière"
      cdkOverlayOrigin
      listboxId="energy-list"
      [acteeInlineSelect]="pop"
      [disabled]="disabled()"
    >
      {{ label() }}
    </button>
    <ng-template
      #pop="acteePopover"
      acteePopover
      cdkConnectedOverlay
      [cdkConnectedOverlayHasBackdrop]="true"
      [cdkConnectedOverlayOrigin]="origin"
      (backdropClick)="pop.close()"
    >
      <actee-listbox
        id="energy-list"
        aria-label="Filière"
        role="listbox"
        [value]="value()"
        (valueChange)="value.set($event); pop.close()"
      >
        @for (option of options; track option.value) {
          <button
            type="button"
            acteeListboxItem
            role="option"
            aria-selected="false"
            [value]="option.value"
          >
            {{ option.label }}
          </button>
        }
      </actee-listbox>
    </ng-template>
  `,
})
class TestHostComponent {
  readonly options = OPTIONS;
  readonly value = signal<string | null>('wind');
  readonly disabled = signal(false);

  label(): string {
    return OPTIONS.find((option) => option.value === this.value())?.label ?? '';
  }
}

describe('InlineSelectDirective', () => {
  let result: RenderResult<TestHostComponent>;
  let hostComponent: TestHostComponent;
  let user: UserEvent;
  let trigger: HTMLButtonElement;

  beforeEach(async () => {
    user = userEvent.setup();
    result = await render(TestHostComponent, { providers: [...testProviders] });
    hostComponent = result.fixture.componentInstance;
    await result.fixture.whenStable();
    trigger = screen.getByRole<HTMLButtonElement>('button', { name: 'Filière' });
  });

  describe('accessibility', () => {
    it('should expose a collapsed listbox trigger', () => {
      // Assert
      expect(trigger).toHaveAttribute('type', 'button');
      expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(trigger, 'the listbox is not in the DOM yet').not.toHaveAttribute(
        'aria-controls',
      );
      expect(trigger).toHaveClass('actee-inline-input');
      expect(trigger).toHaveClass('actee-inline-select');
    });
  });

  describe('opening', () => {
    it('should open the listbox on click and expose the expanded state', async () => {
      // Act
      await user.click(trigger);
      await result.fixture.whenStable();

      // Assert
      expect(screen.getByRole('listbox', { name: 'Filière' })).toBeVisible();
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(trigger).toHaveAttribute('aria-controls', 'energy-list');
    });

    it('should open on ArrowDown and focus the first option', async () => {
      // Act
      trigger.focus();
      await user.keyboard('{ArrowDown}');
      await result.fixture.whenStable();

      // Assert
      expect(screen.getByRole('option', { name: 'Solaire' })).toHaveFocus();
    });

    it('should open on ArrowUp and focus the last option', async () => {
      // Act
      trigger.focus();
      await user.keyboard('{ArrowUp}');
      await result.fixture.whenStable();

      // Assert
      expect(screen.getByRole('option', { name: 'Hydraulique' })).toHaveFocus();
    });
  });

  describe('closing', () => {
    it('should close on Escape and give the focus back to the trigger', async () => {
      // Arrange
      await user.click(trigger);
      await result.fixture.whenStable();

      // Act: the CDK overlay reads `keyCode`, which user-event does not set.
      (document.activeElement ?? document.body).dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }),
      );
      await result.fixture.whenStable();

      // Assert
      expect(screen.queryByRole('listbox')).toBeNull();
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      await nextMacrotask();
      expect(trigger, 'focus should return to the trigger').toHaveFocus();
    });

    it('should select an option and close', async () => {
      // Arrange
      await user.click(trigger);
      await result.fixture.whenStable();

      // Act
      await user.click(screen.getByRole('option', { name: 'Hydraulique' }));
      await result.fixture.whenStable();

      // Assert
      expect(hostComponent.value()).toBe('hydro');
      expect(screen.queryByRole('listbox')).toBeNull();
      expect(trigger).toHaveTextContent('Hydraulique');
    });
  });

  describe('disabled', () => {
    it('should not open', async () => {
      // Arrange
      hostComponent.disabled.set(true);
      await result.fixture.whenStable();

      // Act
      await user.click(trigger);
      await result.fixture.whenStable();

      // Assert
      expect(trigger).toBeDisabled();
      expect(screen.queryByRole('listbox')).toBeNull();
    });
  });
});
