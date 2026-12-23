import type { Mock } from 'vitest';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { getInputOrFail, testProviders } from '@testing/ds-test-helpers';
import { InputComponent } from '@shared/components/forms/input/input.component';
import {
  AllowedPatternDirective,
  InputMaxLengthDirective,
  InputMinLengthDirective,
  TypeInputDirective,
} from '@shared/components/forms/directives/input.directives';

@Component({
  template: `<actee-input maxlength="50" />`,
  imports: [InputComponent, InputMaxLengthDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestHostComponent {}

@Component({
  template: `<actee-input maxlength="invalid" />`,
  imports: [InputComponent, InputMaxLengthDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestHostInvalidMaxLengthComponent {}

@Component({
  template: `<actee-input minlength="5" />`,
  imports: [InputComponent, InputMinLengthDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestHostMinLengthComponent {}

@Component({
  template: `<actee-input minlength="invalid" />`,
  imports: [InputComponent, InputMinLengthDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestHostInvalidMinLengthComponent {}

describe('InputMaxLengthDirective', () => {
  describe('with valid maxlength', () => {
    let fixture: ComponentFixture<TestHostComponent>;

    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [TestHostComponent],
        providers: [...testProviders],
      }).compileComponents();

      fixture = TestBed.createComponent(TestHostComponent);
      await fixture.whenStable();
    });

    it('should set maxlength attribute on the native input', () => {
      const inputElement = getInputOrFail(fixture);
      expect(inputElement.getAttribute('maxlength')).toBe('50');
    });
  });

  describe('with invalid maxlength', () => {
    let fixture: ComponentFixture<TestHostInvalidMaxLengthComponent>;
    let warnSpy: Mock;

    beforeEach(async () => {
      warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

      await TestBed.configureTestingModule({
        imports: [TestHostInvalidMaxLengthComponent],
        providers: [...testProviders],
      }).compileComponents();

      fixture = TestBed.createComponent(TestHostInvalidMaxLengthComponent);
      await fixture.whenStable();
    });

    it('should not set maxlength attribute', () => {
      const inputElement = getInputOrFail(fixture);
      expect(inputElement.getAttribute('maxlength')).toBeNull();
      expect(warnSpy).toHaveBeenCalled();
    });
  });
});

describe('InputMinLengthDirective', () => {
  describe('with valid minlength', () => {
    let fixture: ComponentFixture<TestHostMinLengthComponent>;

    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [TestHostMinLengthComponent],
        providers: [...testProviders],
      }).compileComponents();

      fixture = TestBed.createComponent(TestHostMinLengthComponent);
      await fixture.whenStable();
    });

    it('should set minlength attribute on the native input', () => {
      const inputElement = getInputOrFail(fixture);
      expect(inputElement.getAttribute('minlength')).toBe('5');
    });
  });

  describe('with invalid minlength', () => {
    let fixture: ComponentFixture<TestHostInvalidMinLengthComponent>;
    let warnSpy: Mock;

    beforeEach(async () => {
      warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

      await TestBed.configureTestingModule({
        imports: [TestHostInvalidMinLengthComponent],
        providers: [...testProviders],
      }).compileComponents();

      fixture = TestBed.createComponent(TestHostInvalidMinLengthComponent);
      await fixture.whenStable();
    });

    it('should not set minlength attribute', () => {
      const inputElement = getInputOrFail(fixture);
      expect(inputElement.getAttribute('minlength')).toBeNull();
      expect(warnSpy).toHaveBeenCalled();
    });
  });
});

describe('TypeInputDirective / AllowedPatternDirective on a native <input> host', () => {
  it('should filter a numeric input set directly on the <input>', async () => {
    // Arrange
    const user = userEvent.setup();
    await render(`<input aria-label="Puissance" acteeInputType="number" />`, {
      imports: [TypeInputDirective],
      providers: [...testProviders],
    });
    const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Puissance' });

    // Act
    await user.type(input, '12a,5,x');

    // Assert
    expect(input.type, 'a number input is rendered as text').toBe('text');
    expect(input.inputMode).toBe('decimal');
    expect(input.value, 'letters and a second separator are rejected').toBe('12,5');
  });

  it('should keep a decimal-comma value bound on a native <input>', async () => {
    // Arrange
    await render(
      `<input aria-label="Puissance" acteeInputType="number" [value]="power" />`,
      {
        imports: [TypeInputDirective],
        providers: [...testProviders],
        componentProperties: { power: '48,5' },
      },
    );

    // Assert
    expect(screen.getByRole('textbox', { name: 'Puissance' })).toHaveValue('48,5');
  });

  it('should apply an allowed pattern set directly on the <input>', async () => {
    // Arrange
    const user = userEvent.setup();
    await render(`<input aria-label="Année" [acteeAllowedPattern]="digits" />`, {
      imports: [AllowedPatternDirective],
      providers: [...testProviders],
      componentProperties: { digits: /[0-9]/ },
    });
    const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Année' });

    // Act
    await user.type(input, '20a2-4');

    // Assert
    expect(input.value).toBe('2024');
  });
});
