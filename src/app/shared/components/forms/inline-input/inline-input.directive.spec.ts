import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { disabled, form, FormField, readonly, required } from '@angular/forms/signals';
import { render, RenderResult, screen } from '@testing-library/angular';
import userEvent, { UserEvent } from '@testing-library/user-event';
import { testProviders } from '@testing/ds-test-helpers';
import { InlineInputDirective } from '@shared/components/forms/inline-input/inline-input.directive';

@Component({
  selector: 'actee-test-host',
  imports: [InlineInputDirective, FormField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(keydown.escape)': 'parentEscapes.set(parentEscapes() + 1)' },
  template: `
    <span id="col-name">Nom</span>
    <input
      acteeInlineInput
      aria-labelledby="col-name"
      [aria-invalid]="siteForm.name().invalid() || null"
      [formField]="siteForm.name"
      (committed)="committed.set(committed() + 1)"
      (cancelled)="onCancelled($event)"
    />
    <button type="button">Suivant</button>
  `,
})
class TestHostComponent {
  readonly isDisabled = signal(false);
  readonly isReadonly = signal(false);
  readonly stopsCancelledEscape = signal(false);
  readonly committed = signal(0);
  readonly cancelled = signal(0);
  readonly parentEscapes = signal(0);
  readonly inlineInput = viewChild.required(InlineInputDirective);
  readonly model = signal({ name: 'Site A' });
  readonly siteForm = form(this.model, (site) => {
    required(site.name);
    disabled(site.name, () => this.isDisabled());
    readonly(site.name, () => this.isReadonly());
  });

  onCancelled(event: KeyboardEvent): void {
    this.cancelled.set(this.cancelled() + 1);
    if (this.stopsCancelledEscape()) {
      event.stopPropagation();
    }
  }
}

describe('InlineInputDirective', () => {
  let result: RenderResult<TestHostComponent>;
  let hostComponent: TestHostComponent;
  let user: UserEvent;

  beforeEach(async () => {
    user = userEvent.setup();
    result = await render(TestHostComponent, { providers: [...testProviders] });
    hostComponent = result.fixture.componentInstance;
    await result.fixture.whenStable();
  });

  it('should style the native input as an inline input', () => {
    // Assert
    expect(screen.getByRole('textbox', { name: 'Nom' })).toHaveClass(
      'actee-inline-input',
    );
  });

  describe('forms', () => {
    it('should display the field value', () => {
      // Assert
      expect(screen.getByRole('textbox', { name: 'Nom' })).toHaveValue('Site A');
    });

    it('should write the typed value to the model', async () => {
      // Arrange
      const input = screen.getByRole('textbox', { name: 'Nom' });

      // Act
      await user.clear(input);
      await user.type(input, 'Site B');

      // Assert
      expect(hostComponent.model().name).toBe('Site B');
    });

    it('should be disabled by the disabled rule', async () => {
      // Act
      hostComponent.isDisabled.set(true);
      await result.fixture.whenStable();

      // Assert
      expect(screen.getByRole('textbox', { name: 'Nom' })).toBeDisabled();
    });
  });

  describe('Enter', () => {
    const COMMITTED = 'actee-inline-input--committed';

    it('should validate the field, keep the focus on it and emit committed', async () => {
      // Arrange
      const input = screen.getByRole('textbox', { name: 'Nom' });
      await user.clear(input);

      // Act
      await user.type(input, 'Site B{Enter}');

      // Assert
      expect(input).toHaveFocus();
      expect(input).toHaveClass(COMMITTED);
      expect(hostComponent.model().name).toBe('Site B');
      expect(hostComponent.committed()).toBe(1);
    });

    it('should disable the spell checking until the next edit', async () => {
      // Arrange
      const input = screen.getByRole('textbox', { name: 'Nom' });

      // Act
      await user.type(input, '{Enter}');

      // Assert
      expect(input).toHaveAttribute('spellcheck', 'false');
      await user.type(input, 'B');
      expect(input).not.toHaveAttribute('spellcheck');
    });

    it('should edit again when a character is typed', async () => {
      // Arrange
      const input = screen.getByRole('textbox', { name: 'Nom' });
      await user.type(input, '{Enter}');

      // Act
      await user.type(input, 'B');

      // Assert
      expect(input).not.toHaveClass(COMMITTED);
    });

    it('should edit again when the caret is moved', async () => {
      // Arrange
      const input = screen.getByRole('textbox', { name: 'Nom' });
      await user.type(input, '{Enter}');

      // Act
      await user.keyboard('{ArrowLeft}');

      // Assert
      expect(input).toHaveFocus();
      expect(input).not.toHaveClass(COMMITTED);
    });

    it('should stay validated when a modifier key alone is pressed', async () => {
      // Arrange
      const input = screen.getByRole('textbox', { name: 'Nom' });
      await user.type(input, '{Enter}');

      // Act
      await user.keyboard('{Shift}');

      // Assert
      expect(input).toHaveClass(COMMITTED);
    });

    it('should edit again on click', async () => {
      // Arrange
      const input = screen.getByRole('textbox', { name: 'Nom' });
      await user.type(input, '{Enter}');

      // Act
      await user.click(input);

      // Assert
      expect(input).not.toHaveClass(COMMITTED);
    });

    it('should edit again when the field gets the focus back', async () => {
      // Arrange
      const input = screen.getByRole('textbox', { name: 'Nom' });
      await user.type(input, '{Enter}');
      await user.tab();

      // Act
      await user.tab({ shift: true });

      // Assert
      expect(input).toHaveFocus();
      expect(input).not.toHaveClass(COMMITTED);
    });

    it('should edit again when the consumer asks for it', async () => {
      // Arrange
      const input = screen.getByRole('textbox', { name: 'Nom' });
      await user.type(input, '{Enter}');

      // Act
      hostComponent.inlineInput().edit();
      await result.fixture.whenStable();

      // Assert
      expect(input).not.toHaveClass(COMMITTED);
      expect(input).not.toHaveAttribute('spellcheck');
    });

    it('should not validate the field during an IME composition', async () => {
      // Arrange
      const input = screen.getByRole('textbox', { name: 'Nom' });
      input.focus();

      // Act
      input.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true }),
      );
      await result.fixture.whenStable();

      // Assert
      expect(input).not.toHaveClass(COMMITTED);
      expect(hostComponent.committed()).toBe(0);
    });

    it('should clear the text selection', async () => {
      // Arrange
      const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Nom' });
      input.focus();
      input.select();

      // Act
      await user.keyboard('{Enter}');
      await result.fixture.whenStable();

      // Assert
      expect(input.selectionStart).toBe('Site A'.length);
      expect(input.selectionEnd).toBe('Site A'.length);
    });

    it('should not validate a read only field', async () => {
      // Arrange
      hostComponent.isReadonly.set(true);
      await result.fixture.whenStable();
      const input = screen.getByRole('textbox', { name: 'Nom' });

      // Act
      await user.type(input, '{Enter}');

      // Assert
      expect(input).not.toHaveClass(COMMITTED);
      expect(hostComponent.committed()).toBe(0);
    });
  });

  describe('Escape', () => {
    const COMMITTED = 'actee-inline-input--committed';

    it('should emit cancelled and leave the value to the consumer', async () => {
      // Arrange
      const input = screen.getByRole('textbox', { name: 'Nom' });
      await user.type(input, ' B');

      // Act
      await user.keyboard('{Escape}');

      // Assert
      expect(input).toHaveFocus();
      expect(input).toHaveClass(COMMITTED);
      expect(input).toHaveValue('Site A B');
      expect(hostComponent.model().name).toBe('Site A B');
      expect(hostComponent.cancelled()).toBe(1);
    });

    it('should let the consumer keep a cancelling Escape from the parents', async () => {
      // Arrange
      hostComponent.stopsCancelledEscape.set(true);
      const input = screen.getByRole('textbox', { name: 'Nom' });
      await user.type(input, ' B');

      // Act
      await user.keyboard('{Escape}');

      // Assert
      expect(hostComponent.cancelled()).toBe(1);
      expect(hostComponent.parentEscapes()).toBe(0);
    });

    it('should let Escape reach the parents when the consumer does not stop it', async () => {
      // Arrange
      const input = screen.getByRole('textbox', { name: 'Nom' });
      await user.type(input, ' B');

      // Act
      await user.keyboard('{Escape}');

      // Assert
      expect(hostComponent.cancelled()).toBe(1);
      expect(hostComponent.parentEscapes()).toBe(1);
    });

    it('should clear the text selection', async () => {
      // Arrange
      const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Nom' });
      input.focus();
      input.select();

      // Act
      await user.keyboard('{Escape}');
      await result.fixture.whenStable();

      // Assert
      expect(input.selectionStart).toBe('Site A'.length);
      expect(input.selectionEnd).toBe('Site A'.length);
    });

    it('should not emit cancelled during an IME composition', async () => {
      // Arrange
      const input = screen.getByRole('textbox', { name: 'Nom' });
      await user.type(input, ' B');

      // Act
      input.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', isComposing: true, bubbles: true }),
      );
      await result.fixture.whenStable();

      // Assert
      expect(input).not.toHaveClass(COMMITTED);
      expect(hostComponent.cancelled()).toBe(0);
    });

    it('should not emit cancelled on a read only field', async () => {
      // Arrange
      hostComponent.isReadonly.set(true);
      await result.fixture.whenStable();
      const input = screen.getByRole('textbox', { name: 'Nom' });

      // Act
      await user.type(input, '{Escape}');

      // Assert
      expect(input).not.toHaveClass(COMMITTED);
      expect(hostComponent.cancelled()).toBe(0);
    });
  });

  describe('accessibility', () => {
    it('should expose the error state set by the consumer', async () => {
      // Act
      await user.clear(screen.getByRole('textbox', { name: 'Nom' }));

      // Assert
      expect(screen.getByRole('textbox', { name: 'Nom' })).toBeInvalid();
    });
  });
});
