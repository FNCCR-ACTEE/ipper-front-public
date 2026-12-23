import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  getAllByRole,
  getByAriaLabel,
  getByRoleOrFail,
  getInputOrFail,
  testProviders,
} from '@testing/ds-test-helpers';
import {
  ChipsInputComponent,
  ChipsInputType,
} from '@shared/components/forms/chips-input/chips-input.component';

// Helper spécifique au composant ChipsInput
function getRemoveButton(
  fixture: ComponentFixture<unknown>,
  chipValue: string,
): HTMLButtonElement | null {
  return getByAriaLabel(fixture, `Supprimer ${chipValue}`);
}

function getRemoveButtonOrFail(
  fixture: ComponentFixture<unknown>,
  chipValue: string,
): HTMLButtonElement {
  const button = getRemoveButton(fixture, chipValue);
  if (!button) {
    throw new Error(
      `Expected button with aria-label="Supprimer ${chipValue}" to exist but it was not found`,
    );
  }
  return button;
}

// Test host component with signals for reactive binding
@Component({
  selector: 'ipper-test-host',
  imports: [ChipsInputComponent, ReactiveFormsModule],
  template: `
    <actee-chips-input
      [type]="type()"
      [placeholder]="placeholder()"
      [readonly]="readonly()"
      [ariaLabel]="ariaLabel()"
      [formControl]="formControl"
      [unique]="unique()"
      (chipAdded)="onChipAdded($event)"
      (chipRemoved)="onChipRemoved($event)"
      (invalidInputChange)="invalidInputStates.push($event)"
      (duplicatesIgnored)="ignoredDuplicates.push($event)"
    />
  `,
})
class TestHostComponent {
  readonly type = signal<ChipsInputType>('text');
  readonly placeholder = signal('');
  readonly readonly = signal(false);
  readonly ariaLabel = signal('');
  readonly unique = signal(false);

  formControl = new FormControl<string[]>([], { nonNullable: true });

  addedChips: string[] = [];
  removedChips: { value: string; index: number }[] = [];
  invalidInputStates: boolean[] = [];
  ignoredDuplicates: string[][] = [];

  onChipAdded(value: string): void {
    this.addedChips.push(value);
  }

  onChipRemoved(event: { value: string; index: number }): void {
    this.removedChips.push(event);
  }

  reset(): void {
    this.addedChips = [];
    this.removedChips = [];
  }
}

describe('ChipsInputComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let hostComponent: TestHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    hostComponent = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(hostComponent).toBeTruthy();
  });

  describe('default state', () => {
    it('should have role list on container', () => {
      // Arrange & Act
      const container = getByRoleOrFail(fixture, 'list');

      // Assert
      expect(container, 'Container should have role="list"').toBeTruthy();
    });

    it('should render input element', () => {
      // Arrange & Act
      const input = getInputOrFail(fixture);

      // Assert
      expect(input, 'Input should be present').toBeTruthy();
    });

    it('should have text type by default', () => {
      // Arrange & Act
      const input = getInputOrFail(fixture);

      // Assert
      expect(input.type, 'Input should have type="text" by default').toBe('text');
    });

    it('should have empty value by default', () => {
      // Assert
      expect(
        hostComponent.formControl.value,
        'Form control should have empty array by default',
      ).toEqual([]);
    });
  });

  describe('chip rendering', () => {
    it('should render chips from values', async () => {
      // Arrange
      hostComponent.formControl.setValue(['chip1', 'chip2', 'chip3']);

      // Act
      await fixture.whenStable();
      const chips = getAllByRole(fixture, 'listitem');

      // Assert
      expect(chips.length, 'Should render 3 chips').toBe(3);
    });

    it('should display chip values correctly', async () => {
      // Arrange
      hostComponent.formControl.setValue(['test@example.com']);

      // Act
      await fixture.whenStable();
      const chips = getAllByRole(fixture, 'listitem');

      // Assert
      expect(chips[0].textContent?.trim(), 'Chip should display the value').toContain(
        'test@example.com',
      );
    });

    it('should show delete button when not readonly or disabled', async () => {
      // Arrange
      hostComponent.formControl.setValue(['chip1']);

      // Act
      await fixture.whenStable();
      const deleteButton = getRemoveButton(fixture, 'chip1');

      // Assert
      expect(deleteButton, 'Delete button should be visible').toBeTruthy();
    });

    it('should hide delete button when readonly', async () => {
      // Arrange
      hostComponent.readonly.set(true);
      hostComponent.formControl.setValue(['chip1']);

      // Act
      await fixture.whenStable();
      const deleteButton = getRemoveButton(fixture, 'chip1');

      // Assert
      expect(deleteButton, 'Delete button should be hidden when readonly').toBeNull();
    });
  });

  describe('adding chips', () => {
    it('should add chip on Enter key', async () => {
      // Arrange
      const input = getInputOrFail(fixture);

      // Act
      input.value = 'new chip';
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();

      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
      await fixture.whenStable();

      // Assert
      expect(
        hostComponent.formControl.value,
        'Form control should contain the new chip',
      ).toEqual(['new chip']);
      expect(
        hostComponent.addedChips,
        'chipAdded event should have been emitted',
      ).toContain('new chip');
    });

    it('should add chip on separator key (comma)', async () => {
      // Arrange
      const input = getInputOrFail(fixture);

      // Act
      input.value = 'new chip';
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();

      input.dispatchEvent(new KeyboardEvent('keydown', { key: ',' }));
      await fixture.whenStable();

      // Assert
      expect(
        hostComponent.formControl.value,
        'Form control should contain the new chip',
      ).toEqual(['new chip']);
      expect(
        hostComponent.addedChips,
        'chipAdded event should have been emitted',
      ).toContain('new chip');
    });

    it('should clear input after adding chip', async () => {
      // Arrange
      const input = getInputOrFail(fixture);

      // Act
      input.value = 'new chip';
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();

      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
      await fixture.whenStable();

      // Assert
      expect(input.value, 'Input should be cleared after adding chip').toBe('');
    });

    it('should not add empty chip', async () => {
      // Arrange
      const input = getInputOrFail(fixture);

      // Act
      input.value = '   ';
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();

      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
      await fixture.whenStable();

      // Assert
      expect(
        hostComponent.formControl.value,
        'Form control should not contain empty chip',
      ).toEqual([]);
    });
  });

  describe('unique mode', () => {
    beforeEach(async () => {
      hostComponent.unique.set(true);
      hostComponent.formControl.setValue(['chip1']);
      await fixture.whenStable();
    });

    function paste(text: string): void {
      const event = new Event('paste', { cancelable: true });
      Object.defineProperty(event, 'clipboardData', {
        value: { getData: () => text },
      });
      getInputOrFail(fixture).dispatchEvent(event);
    }

    it('should ignore a typed duplicate and emit duplicatesIgnored', async () => {
      // Arrange
      const input = getInputOrFail(fixture);

      // Act
      input.value = 'chip1';
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
      await fixture.whenStable();

      // Assert
      expect(hostComponent.formControl.value).toEqual(['chip1']);
      expect(hostComponent.ignoredDuplicates).toEqual([['chip1']]);
    });

    it('should emit all pasted duplicates at once', async () => {
      // Act
      paste('chip1,chip2,chip2');
      await fixture.whenStable();

      // Assert
      expect(hostComponent.formControl.value).toEqual(['chip1', 'chip2']);
      expect(hostComponent.ignoredDuplicates).toEqual([['chip1', 'chip2']]);
    });

    it('should not emit duplicatesIgnored when nothing is ignored', async () => {
      // Act
      paste('chip2,chip3');
      await fixture.whenStable();

      // Assert
      expect(hostComponent.formControl.value).toEqual(['chip1', 'chip2', 'chip3']);
      expect(hostComponent.ignoredDuplicates).toEqual([]);
    });
  });

  describe('removing chips', () => {
    it('should remove chip on delete button click', async () => {
      // Arrange
      hostComponent.formControl.setValue(['chip1', 'chip2']);
      await fixture.whenStable();

      // Act
      const deleteButton = getRemoveButtonOrFail(fixture, 'chip1');
      deleteButton.click();
      await fixture.whenStable();

      // Assert
      expect(
        hostComponent.formControl.value,
        'Form control should not contain removed chip',
      ).toEqual(['chip2']);
      expect(
        hostComponent.removedChips,
        'chipRemoved event should have been emitted',
      ).toEqual(
        expect.arrayContaining([expect.objectContaining({ value: 'chip1', index: 0 })]),
      );
    });

    it('should remove last chip on Backspace when input is empty', async () => {
      // Arrange
      hostComponent.formControl.setValue(['chip1', 'chip2']);
      await fixture.whenStable();

      const input = getInputOrFail(fixture);

      // Act
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace' }));
      await fixture.whenStable();

      // Assert
      expect(hostComponent.formControl.value, 'Last chip should be removed').toEqual([
        'chip1',
      ]);
      expect(
        hostComponent.removedChips,
        'chipRemoved event should have been emitted',
      ).toEqual(
        expect.arrayContaining([expect.objectContaining({ value: 'chip2', index: 1 })]),
      );
    });

    it('should not remove chip on Backspace when input has value', async () => {
      // Arrange
      hostComponent.formControl.setValue(['chip1', 'chip2']);
      await fixture.whenStable();

      const input = getInputOrFail(fixture);
      input.value = 'some text';
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();

      // Act
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace' }));
      await fixture.whenStable();

      // Assert
      expect(
        hostComponent.formControl.value,
        'Chips should not be removed when input has value',
      ).toEqual(['chip1', 'chip2']);
    });
  });

  describe('email validation', () => {
    beforeEach(async () => {
      hostComponent.type.set('email');
      await fixture.whenStable();
    });

    it('should not add invalid email', async () => {
      // Arrange
      const input = getInputOrFail(fixture);

      // Act
      input.value = 'invalid-email';
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();

      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
      await fixture.whenStable();

      // Assert
      expect(
        hostComponent.formControl.value,
        'Invalid email should not be added',
      ).toEqual([]);
      expect(
        hostComponent.addedChips.length,
        'chipAdded event should not have been emitted',
      ).toBe(0);
    });

    it('should add valid email', async () => {
      // Arrange
      const input = getInputOrFail(fixture);

      // Act
      input.value = 'valid@example.com';
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();

      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
      await fixture.whenStable();

      // Assert
      expect(hostComponent.formControl.value, 'Valid email should be added').toEqual([
        'valid@example.com',
      ]);
      expect(
        hostComponent.addedChips,
        'chipAdded event should have been emitted',
      ).toContain('valid@example.com');
    });

    it('should report an invalid typed value once it is submitted, then its correction', async () => {
      const input = getInputOrFail(fixture);

      input.value = 'invalid-email';
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();
      expect(hostComponent.invalidInputStates).not.toContain(true);

      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
      await fixture.whenStable();
      expect(hostComponent.invalidInputStates.at(-1)).toBe(true);

      input.value = 'valid@example.com';
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();
      expect(hostComponent.invalidInputStates.at(-1)).toBe(false);
    });

    it('should use email type on input', () => {
      // Arrange & Act
      const input = getInputOrFail(fixture);

      // Assert
      expect(input.type, 'Input should have type="email"').toBe('email');
    });
  });

  describe('states', () => {
    it('should apply focused class when input focused', async () => {
      // Arrange
      const input = getInputOrFail(fixture);
      const container = getByRoleOrFail(fixture, 'list');

      // Act
      input.dispatchEvent(new Event('focus'));
      await fixture.whenStable();

      // Assert
      expect(
        container.classList.contains('actee-chips-input-container--focused'),
        'Container should have focused class',
      ).toBe(true);
    });

    it('should remove focused class when input blurred', async () => {
      // Arrange
      const input = getInputOrFail(fixture);
      const container = getByRoleOrFail(fixture, 'list');

      input.dispatchEvent(new Event('focus'));
      await fixture.whenStable();

      // Act
      input.dispatchEvent(new Event('blur'));
      await fixture.whenStable();

      // Assert
      expect(
        container.classList.contains('actee-chips-input-container--focused'),
        'Container should not have focused class after blur',
      ).toBe(false);
    });

    it('should apply disabled styling when disabled', async () => {
      // Arrange
      hostComponent.formControl.disable();

      // Act
      await fixture.whenStable();
      const container = getByRoleOrFail(fixture, 'list');

      // Assert
      expect(
        container.classList.contains('actee-chips-input-container--disabled'),
        'Container should have disabled class',
      ).toBe(true);
    });

    it('should apply readonly styling when readonly', async () => {
      // Arrange
      hostComponent.readonly.set(true);

      // Act
      await fixture.whenStable();
      const container = getByRoleOrFail(fixture, 'list');

      // Assert
      expect(
        container.classList.contains('actee-chips-input-container--readonly'),
        'Container should have readonly class',
      ).toBe(true);
    });

    it('should hide input when readonly', async () => {
      // Arrange
      hostComponent.readonly.set(true);

      // Act
      await fixture.whenStable();
      const input = fixture.nativeElement.querySelector('input');

      // Assert
      expect(input, 'Input should be hidden when readonly').toBeNull();
    });
  });

  describe('ControlValueAccessor', () => {
    it('should update chips when form control value changes', async () => {
      // Arrange & Act
      hostComponent.formControl.setValue(['chip1', 'chip2']);
      await fixture.whenStable();

      const chips = getAllByRole(fixture, 'listitem');

      // Assert
      expect(chips.length, 'Should render chips from form control').toBe(2);
    });

    it('should handle null value', async () => {
      // Arrange & Act
      hostComponent.formControl.setValue(null as unknown as string[]);
      await fixture.whenStable();

      const chips = getAllByRole(fixture, 'listitem');

      // Assert
      expect(chips.length, 'Should handle null value gracefully').toBe(0);
    });

    it('should disable input when form control is disabled', async () => {
      // Arrange & Act
      hostComponent.formControl.disable();
      await fixture.whenStable();

      const input = getInputOrFail(fixture);

      // Assert
      expect(input.disabled, 'Input should be disabled').toBe(true);
    });

    it('should enable input when form control is enabled', async () => {
      // Arrange
      hostComponent.formControl.disable();
      await fixture.whenStable();

      // Act
      hostComponent.formControl.enable();
      await fixture.whenStable();

      const input = getInputOrFail(fixture);

      // Assert
      expect(input.disabled, 'Input should be enabled').toBe(false);
    });
  });

  describe('placeholder', () => {
    it('should show placeholder on input', async () => {
      // Arrange
      hostComponent.placeholder.set('Enter values...');

      // Act
      await fixture.whenStable();
      const input = getInputOrFail(fixture);

      // Assert
      expect(input.placeholder, 'Input should have placeholder').toBe('Enter values...');
    });
  });

  describe('ARIA attributes', () => {
    it('should have role list on container', () => {
      // Arrange & Act
      const container = getByRoleOrFail(fixture, 'list');

      // Assert
      expect(container.getAttribute('role'), 'Container should have role="list"').toBe(
        'list',
      );
    });

    it('should have aria-label from ariaLabel input', async () => {
      // Arrange
      hostComponent.ariaLabel.set('Liste des emails');

      // Act
      await fixture.whenStable();
      const container = getByRoleOrFail(fixture, 'list');

      // Assert
      expect(
        container.getAttribute('aria-label'),
        'Container should have aria-label from input',
      ).toBe('Liste des emails');
    });

    it('should fallback to placeholder for aria-label', async () => {
      // Arrange
      hostComponent.placeholder.set('Saisissez des valeurs');

      // Act
      await fixture.whenStable();
      const container = getByRoleOrFail(fixture, 'list');

      // Assert
      expect(
        container.getAttribute('aria-label'),
        'Container should use placeholder as aria-label fallback',
      ).toBe('Saisissez des valeurs');
    });

    it('should have default aria-label when no ariaLabel or placeholder', () => {
      // Arrange & Act
      const container = getByRoleOrFail(fixture, 'list');

      // Assert
      expect(
        container.getAttribute('aria-label'),
        'Container should have default aria-label',
      ).toBe('Liste de valeurs');
    });

    it('should have aria-label on input', async () => {
      // Arrange
      hostComponent.ariaLabel.set('Ajouter un email');

      // Act
      await fixture.whenStable();
      const input = getInputOrFail(fixture);

      // Assert
      expect(input.getAttribute('aria-label'), 'Input should have aria-label').toBe(
        'Ajouter un email',
      );
    });
  });

  describe('keyboard navigation', () => {
    beforeEach(async () => {
      hostComponent.formControl.setValue(['chip1', 'chip2', 'chip3']);
      await fixture.whenStable();
    });

    it('should mark last chip as focusable on ArrowLeft from empty input', async () => {
      // Arrange
      const input = getInputOrFail(fixture);

      // Act
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
      await fixture.whenStable();

      const chips = getAllByRole(fixture, 'listitem');

      // Assert - The focusable chip has tabindex="0"
      expect(
        chips[2].getAttribute('tabindex'),
        'Last chip should be focusable (tabindex="0")',
      ).toBe('0');
      expect(
        chips[0].getAttribute('tabindex'),
        'Other chips should not be focusable',
      ).toBe('-1');
      expect(
        chips[1].getAttribute('tabindex'),
        'Other chips should not be focusable',
      ).toBe('-1');
    });

    it('should not mark chip as focusable on ArrowLeft when input has value', async () => {
      // Arrange
      const input = getInputOrFail(fixture);
      input.value = 'some text';
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();

      // Act
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
      await fixture.whenStable();

      const chips = getAllByRole(fixture, 'listitem');

      // Assert - No chip should be focusable
      expect(
        chips[0].getAttribute('tabindex'),
        'No chip should be focusable when input has value',
      ).toBe('-1');
      expect(
        chips[1].getAttribute('tabindex'),
        'No chip should be focusable when input has value',
      ).toBe('-1');
      expect(
        chips[2].getAttribute('tabindex'),
        'No chip should be focusable when input has value',
      ).toBe('-1');
    });

    it('should navigate to previous chip with ArrowLeft', async () => {
      // Arrange - First, make the last chip focusable via ArrowLeft from input
      const input = getInputOrFail(fixture);
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
      await fixture.whenStable();

      // Get fresh reference to chips
      const chips = getAllByRole(fixture, 'listitem');
      const lastChip = chips[2];

      // Act - Navigate left from last chip
      lastChip.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
      await fixture.whenStable();

      // Assert - Middle chip should now be focusable
      expect(
        chips[1].getAttribute('tabindex'),
        'Previous chip should be focusable (tabindex="0")',
      ).toBe('0');
      expect(
        chips[2].getAttribute('tabindex'),
        'Last chip should no longer be focusable',
      ).toBe('-1');
    });

    it('should navigate to next chip with ArrowRight', async () => {
      // Arrange - First, make the last chip focusable, then navigate to first
      const input = getInputOrFail(fixture);
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
      await fixture.whenStable();

      const chips = getAllByRole(fixture, 'listitem');

      // Navigate to first chip
      chips[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
      await fixture.whenStable();
      chips[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
      await fixture.whenStable();

      // Act - Navigate right from first chip
      chips[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
      await fixture.whenStable();

      // Assert - Second chip should now be focusable
      expect(
        chips[1].getAttribute('tabindex'),
        'Next chip should be focusable (tabindex="0")',
      ).toBe('0');
      expect(
        chips[0].getAttribute('tabindex'),
        'First chip should no longer be focusable',
      ).toBe('-1');
    });

    it('should return focus to input on ArrowRight from last chip', async () => {
      // Arrange - Make last chip focusable
      const input = getInputOrFail(fixture);
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
      await fixture.whenStable();

      const chips = getAllByRole(fixture, 'listitem');

      // Act - Navigate right from last chip (should go to input)
      chips[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
      await fixture.whenStable();

      // Assert - No chip should be focusable (focus returned to input)
      expect(
        chips[0].getAttribute('tabindex'),
        'No chip should be focusable after returning to input',
      ).toBe('-1');
      expect(
        chips[1].getAttribute('tabindex'),
        'No chip should be focusable after returning to input',
      ).toBe('-1');
      expect(
        chips[2].getAttribute('tabindex'),
        'No chip should be focusable after returning to input',
      ).toBe('-1');
    });

    it('should remove chip on Delete key', async () => {
      // Arrange
      const chips = getAllByRole(fixture, 'listitem');
      const middleChip = chips[1];
      middleChip.focus();
      await fixture.whenStable();

      // Act
      middleChip.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete' }));
      await fixture.whenStable();

      // Assert
      expect(hostComponent.formControl.value, 'Chip should be removed').toEqual([
        'chip1',
        'chip3',
      ]);
      expect(
        hostComponent.removedChips,
        'chipRemoved event should have been emitted',
      ).toEqual(
        expect.arrayContaining([expect.objectContaining({ value: 'chip2', index: 1 })]),
      );
    });

    it('should remove chip on Backspace key when chip is focused', async () => {
      // Arrange
      const chips = getAllByRole(fixture, 'listitem');
      const middleChip = chips[1];
      middleChip.focus();
      await fixture.whenStable();

      // Act
      middleChip.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace' }));
      await fixture.whenStable();

      // Assert
      expect(hostComponent.formControl.value, 'Chip should be removed').toEqual([
        'chip1',
        'chip3',
      ]);
    });
  });
});
