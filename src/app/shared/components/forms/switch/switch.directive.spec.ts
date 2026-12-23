import type { Mock } from 'vitest';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { render, RenderResult, screen, within } from '@testing-library/angular';
import userEvent, { UserEvent } from '@testing-library/user-event';
import { testProviders } from '@testing/ds-test-helpers';
import { SwitchDirective } from '@shared/components/forms/switch/switch.directive';

type Mode = 'read' | 'edit';

@Component({
  selector: 'actee-test-host',
  imports: [SwitchDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button">Before</button>
    <fieldset acteeSwitch [disabled]="disabled()">
      <legend>Mode</legend>
      <label>
        <input
          type="radio"
          name="mode"
          value="read"
          [checked]="mode() === 'read'"
          (change)="mode.set('read')"
        />
        Read
      </label>
      <label>
        <input
          type="radio"
          name="mode"
          value="edit"
          [checked]="mode() === 'edit'"
          (change)="mode.set('edit')"
        />
        Edit
      </label>
    </fieldset>
  `,
})
class TestHostComponent {
  readonly disabled = signal(false);
  readonly mode = signal<Mode>('read');
}

describe('SwitchDirective', () => {
  let result: RenderResult<TestHostComponent>;
  let hostComponent: TestHostComponent;
  let user: UserEvent;

  beforeEach(async () => {
    user = userEvent.setup();
    result = await render(TestHostComponent, { providers: [...testProviders] });
    hostComponent = result.fixture.componentInstance;
    await result.fixture.whenStable();
  });

  describe('accessibility', () => {
    it('should expose a group named by its legend', () => {
      // Assert
      expect(
        screen.getByRole('group', { name: 'Mode' }),
        'fieldset should be a group named by its <legend>',
      ).toBeVisible();
    });

    it('should expose two radios named by their labels inside the group', () => {
      // Arrange
      const group = screen.getByRole('group', { name: 'Mode' });

      // Assert
      expect(
        within(group).getAllByRole('radio').length,
        'group should contain 2 radios',
      ).toBe(2);
      expect(within(group).getByRole('radio', { name: 'Read' })).toBeVisible();
      expect(within(group).getByRole('radio', { name: 'Edit' })).toBeVisible();
    });
  });

  describe('selection', () => {
    it('should check the option bound by the parent', () => {
      // Assert
      expect(
        screen.getByRole('radio', { name: 'Read' }),
        'Read should be checked initially',
      ).toBeChecked();
      expect(screen.getByRole('radio', { name: 'Edit' })).not.toBeChecked();
    });

    it('should select an option when its label is clicked', async () => {
      // Act
      await user.click(screen.getByText('Edit'));

      // Assert
      expect(
        screen.getByRole('radio', { name: 'Edit' }),
        'Edit should be checked after click',
      ).toBeChecked();
      expect(
        screen.getByRole('radio', { name: 'Read' }),
        'Read should be unchecked',
      ).not.toBeChecked();
      expect(hostComponent.mode(), 'parent should receive the change').toBe('edit');
    });

    it('should reflect a value change made by the parent', async () => {
      // Arrange
      hostComponent.mode.set('edit');

      // Act
      await result.fixture.whenStable();

      // Assert
      expect(screen.getByRole('radio', { name: 'Edit' })).toBeChecked();
      expect(screen.getByRole('radio', { name: 'Read' })).not.toBeChecked();
    });
  });

  describe('keyboard navigation', () => {
    it('should focus the checked option on Tab', async () => {
      // Act
      screen.getByRole('button', { name: 'Before' }).focus();
      await user.tab();

      // Assert
      expect(
        screen.getByRole('radio', { name: 'Read' }),
        'checked radio should get focus',
      ).toHaveFocus();
    });

    it('should select the next option with ArrowRight', async () => {
      // Arrange
      screen.getByRole('button', { name: 'Before' }).focus();
      await user.tab();

      // Act
      await user.keyboard('{ArrowRight}');

      // Assert
      const edit = screen.getByRole('radio', { name: 'Edit' });
      expect(edit, 'Edit should be checked after ArrowRight').toBeChecked();
      expect(edit, 'Edit should be focused after ArrowRight').toHaveFocus();
      expect(hostComponent.mode()).toBe('edit');
    });
  });

  describe('disabled state', () => {
    beforeEach(async () => {
      hostComponent.disabled.set(true);
      await result.fixture.whenStable();
    });

    it('should disable both options when the fieldset is disabled', () => {
      // Assert
      expect(screen.getByRole('group', { name: 'Mode' })).toBeDisabled();
      expect(
        screen.getByRole('radio', { name: 'Read' }),
        'Read should be disabled',
      ).toBeDisabled();
      expect(
        screen.getByRole('radio', { name: 'Edit' }),
        'Edit should be disabled',
      ).toBeDisabled();
    });

    it('should not change the selection on click', async () => {
      // Act
      await user.click(screen.getByText('Edit'));

      // Assert
      expect(
        screen.getByRole('radio', { name: 'Read' }),
        'Read should stay checked',
      ).toBeChecked();
      expect(hostComponent.mode()).toBe('read');
    });

    it('should be skipped by Tab', async () => {
      // Act
      screen.getByRole('button', { name: 'Before' }).focus();
      await user.tab();

      // Assert
      expect(screen.getByRole('radio', { name: 'Read' })).not.toHaveFocus();
      expect(screen.getByRole('radio', { name: 'Edit' })).not.toHaveFocus();
    });
  });
});

describe('SwitchDirective structure warnings', () => {
  let warnSpy: Mock;

  beforeEach(() => {
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  async function renderSwitch(template: string): Promise<void> {
    const { fixture } = await render(template, {
      imports: [SwitchDirective],
      providers: [...testProviders],
    });
    await fixture.whenStable();
  }

  it('should not warn for a valid structure', async () => {
    // Act
    await renderSwitch(`
      <fieldset acteeSwitch>
        <legend>Mode</legend>
        <label><input type="radio" name="valid" /> Read</label>
        <label><input type="radio" name="valid" /> Edit</label>
      </fieldset>
    `);

    // Assert
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it('should warn when the legend is missing', async () => {
    // Act
    await renderSwitch(`
      <fieldset acteeSwitch>
        <label><input type="radio" name="no-legend" /> Read</label>
        <label><input type="radio" name="no-legend" /> Edit</label>
      </fieldset>
    `);

    // Assert
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('<legend>'));
  });

  it('should warn when there are not exactly 2 radios', async () => {
    // Act
    await renderSwitch(`
      <fieldset acteeSwitch>
        <legend>Mode</legend>
        <label><input type="radio" name="three" /> Read</label>
        <label><input type="radio" name="three" /> Edit</label>
        <label><input type="radio" name="three" /> Admin</label>
      </fieldset>
    `);

    // Assert
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('got 3'));
  });
});
