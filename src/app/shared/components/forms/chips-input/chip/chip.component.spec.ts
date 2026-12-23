import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { getByAriaLabel, getByRoleOrFail, testProviders } from '@testing/ds-test-helpers';
import { ChipComponent } from '@shared/components/forms/chips-input/chip/chip.component';

// Helper spécifique au composant Chip
function getRemoveButton(
  fixture: ComponentFixture<unknown>,
  label: string,
): HTMLButtonElement | null {
  return getByAriaLabel(fixture, `Supprimer ${label}`);
}

function getRemoveButtonOrFail(
  fixture: ComponentFixture<unknown>,
  label: string,
): HTMLButtonElement {
  const button = getRemoveButton(fixture, label);
  if (!button) {
    throw new Error(
      `Expected button with aria-label="Supprimer ${label}" to exist but it was not found`,
    );
  }
  return button;
}

// Test host component with signals for reactive binding
@Component({
  selector: 'ipper-test-host',
  imports: [ChipComponent],
  template: `
    <actee-chip
      [label]="label()"
      [disabled]="disabled()"
      [readonly]="readonly()"
      [removable]="removable()"
      [focusable]="focusable()"
      (removed)="onRemoved()"
    >
      {{ content() }}
    </actee-chip>
  `,
})
class TestHostComponent {
  readonly label = signal('Test Chip');
  readonly content = signal('Test Chip');
  readonly disabled = signal(false);
  readonly readonly = signal(false);
  readonly removable = signal(true);
  readonly focusable = signal(false);
  removed = false;

  onRemoved(): void {
    this.removed = true;
  }
}

describe('ChipComponent', () => {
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
    it('should render the chip with listitem role', () => {
      // Arrange & Act
      const chip = getByRoleOrFail(fixture, 'listitem');

      // Assert
      expect(chip, 'Chip should have role="listitem"').toBeTruthy();
    });

    it('should show remove button by default', () => {
      // Arrange & Act
      const removeButton = getRemoveButton(fixture, 'Test Chip');

      // Assert
      expect(removeButton, 'Remove button should be visible by default').toBeTruthy();
    });

    it('should not have aria-disabled by default', () => {
      // Arrange & Act
      const chip = getByRoleOrFail(fixture, 'listitem');

      // Assert
      expect(
        chip.getAttribute('aria-disabled'),
        'Chip should not have aria-disabled by default',
      ).toBeNull();
    });

    it('should have tabindex -1 by default', () => {
      // Arrange & Act
      const chip = getByRoleOrFail(fixture, 'listitem');

      // Assert
      expect(
        chip.getAttribute('tabindex'),
        'Chip should have tabindex="-1" by default',
      ).toBe('-1');
    });
  });

  describe('disabled state', () => {
    beforeEach(async () => {
      hostComponent.disabled.set(true);
      await fixture.whenStable();
    });

    it('should have disabled class', () => {
      // Arrange & Act
      const chip = getByRoleOrFail(fixture, 'listitem');

      // Assert
      expect(
        chip.classList.contains('actee-chip--disabled'),
        'Chip should have disabled class when disabled',
      ).toBe(true);
    });

    it('should hide remove button', () => {
      // Arrange & Act
      const removeButton = getRemoveButton(fixture, 'Test Chip');

      // Assert
      expect(removeButton, 'Remove button should be hidden when disabled').toBeNull();
    });

    it('should have aria-disabled attribute', () => {
      // Arrange & Act
      const chip = getByRoleOrFail(fixture, 'listitem');

      // Assert
      expect(
        chip.getAttribute('aria-disabled'),
        'Chip should have aria-disabled="true" when disabled',
      ).toBe('true');
    });

    it('should not emit removed event when trying to remove', () => {
      // Arrange
      hostComponent.removed = false;

      // Act - simulate a programmatic remove attempt (no button visible)
      const chip = getByRoleOrFail(fixture, 'listitem');
      chip.click();

      // Assert
      expect(
        hostComponent.removed,
        'Removed event should not be emitted when disabled',
      ).toBe(false);
    });
  });

  describe('readonly state', () => {
    beforeEach(async () => {
      hostComponent.readonly.set(true);
      await fixture.whenStable();
    });

    it('should have readonly class', () => {
      // Arrange & Act
      const chip = getByRoleOrFail(fixture, 'listitem');

      // Assert
      expect(
        chip.classList.contains('actee-chip--readonly'),
        'Chip should have readonly class when readonly',
      ).toBe(true);
    });

    it('should hide remove button', () => {
      // Arrange & Act
      const removeButton = getRemoveButton(fixture, 'Test Chip');

      // Assert
      expect(removeButton, 'Remove button should be hidden when readonly').toBeNull();
    });

    it('should not emit removed event when trying to remove', () => {
      // Arrange
      hostComponent.removed = false;

      // Act - simulate a programmatic remove attempt (no button visible)
      const chip = getByRoleOrFail(fixture, 'listitem');
      chip.click();

      // Assert
      expect(
        hostComponent.removed,
        'Removed event should not be emitted when readonly',
      ).toBe(false);
    });
  });

  describe('removable input', () => {
    it('should hide remove button when removable is false', async () => {
      // Arrange
      hostComponent.removable.set(false);

      // Act
      await fixture.whenStable();
      const removeButton = getRemoveButton(fixture, 'Test Chip');

      // Assert
      expect(
        removeButton,
        'Remove button should be hidden when removable is false',
      ).toBeNull();
    });

    it('should show remove button when removable is true', async () => {
      // Arrange
      hostComponent.removable.set(true);

      // Act
      await fixture.whenStable();
      const removeButton = getRemoveButton(fixture, 'Test Chip');

      // Assert
      expect(
        removeButton,
        'Remove button should be visible when removable is true',
      ).toBeTruthy();
    });
  });

  describe('remove event', () => {
    it('should emit removed event when remove button is clicked', async () => {
      // Arrange
      const removeButton = getRemoveButtonOrFail(fixture, 'Test Chip');

      // Act
      removeButton.click();
      await fixture.whenStable();

      // Assert
      expect(
        hostComponent.removed,
        'Removed event should be emitted on button click',
      ).toBe(true);
    });
  });

  describe('content projection', () => {
    it('should display projected content', () => {
      // Arrange & Act
      const chip = getByRoleOrFail(fixture, 'listitem');

      // Assert
      expect(chip.textContent, 'Chip should display projected content').toContain(
        'Test Chip',
      );
    });

    it('should update content when signal changes', async () => {
      // Arrange
      hostComponent.content.set('Updated Content');

      // Act
      await fixture.whenStable();
      const chip = getByRoleOrFail(fixture, 'listitem');

      // Assert
      expect(chip.textContent, 'Chip should display updated content').toContain(
        'Updated Content',
      );
    });
  });

  describe('label input', () => {
    it('should use label in aria-label of remove button', async () => {
      // Arrange
      hostComponent.label.set('my-chip-value');

      // Act
      await fixture.whenStable();
      const removeButton = getRemoveButton(fixture, 'my-chip-value');

      // Assert
      expect(
        removeButton,
        'Remove button should have aria-label with chip label',
      ).toBeTruthy();
      expect(
        removeButton?.getAttribute('aria-label'),
        'aria-label should include the chip label',
      ).toBe('Supprimer my-chip-value');
    });

    it('should use default aria-label when label is empty', async () => {
      // Arrange
      hostComponent.label.set('');

      // Act
      await fixture.whenStable();
      const removeButton = getByAriaLabel<HTMLButtonElement>(fixture, 'Supprimer');

      // Assert
      expect(removeButton, 'Remove button should have default aria-label').toBeTruthy();
    });
  });

  describe('focusable input', () => {
    it('should have tabindex -1 when not focusable', () => {
      // Arrange & Act
      const chip = getByRoleOrFail(fixture, 'listitem');

      // Assert
      expect(
        chip.getAttribute('tabindex'),
        'Chip should have tabindex="-1" when not focusable',
      ).toBe('-1');
    });

    it('should have tabindex 0 when focusable', async () => {
      // Arrange
      hostComponent.focusable.set(true);

      // Act
      await fixture.whenStable();
      const chip = getByRoleOrFail(fixture, 'listitem');

      // Assert
      expect(
        chip.getAttribute('tabindex'),
        'Chip should have tabindex="0" when focusable',
      ).toBe('0');
    });
  });

  describe('accessibility', () => {
    it('should have role listitem', () => {
      // Arrange & Act
      const chip = getByRoleOrFail(fixture, 'listitem');

      // Assert
      expect(chip.getAttribute('role'), 'Chip should have role="listitem"').toBe(
        'listitem',
      );
    });

    it('should have accessible remove button with aria-label', () => {
      // Arrange & Act
      const removeButton = getRemoveButtonOrFail(fixture, 'Test Chip');

      // Assert
      expect(
        removeButton.getAttribute('aria-label'),
        'Remove button should have accessible label',
      ).toBe('Supprimer Test Chip');
    });

    it('should have button type on remove button', () => {
      // Arrange & Act
      const removeButton = getRemoveButtonOrFail(fixture, 'Test Chip');

      // Assert
      expect(
        removeButton.getAttribute('type'),
        'Remove button should have type="button"',
      ).toBe('button');
    });

    it('should have tabindex -1 on remove button to exclude from tab navigation', () => {
      // Arrange & Act
      const removeButton = getRemoveButtonOrFail(fixture, 'Test Chip');

      // Assert
      expect(
        removeButton.getAttribute('tabindex'),
        'Remove button should have tabindex="-1" to be excluded from tab navigation',
      ).toBe('-1');
    });
  });
});
