import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { testProviders } from '@testing/ds-test-helpers';
import { InputStateDirective } from '@shared/components/forms/directives/input.directives';
import { TextareaInputComponent } from '@shared/components/forms/textarea-input/textarea-input.component';

describe('TextareaInputComponent', () => {
  let fixture: ComponentFixture<TextareaInputComponent>;
  let component: TextareaInputComponent;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [...testProviders],
    });
    fixture = TestBed.createComponent(TextareaInputComponent);
    component = fixture.componentInstance;

    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have default size as m', () => {
    expect(component.size()).toBe('m');
  });

  it('should have default placeholder', () => {
    expect(component.placeholder()).toBe('');
  });

  it('should be resizable by default', () => {
    expect(component.resizable()).toBe(true);
  });

  it('should have empty value initially', () => {
    expect(component['value']()).toBe('');
  });

  it('should not be focused initially', () => {
    expect(component['isFocused']()).toBe(false);
  });

  it('should update value on input', async () => {
    component.writeValue('Test value');
    await fixture.whenStable();
    expect(component['value']()).toBe('Test value');
  });

  it('should have default state from directive', () => {
    const directive = fixture.debugElement.injector.get(InputStateDirective);
    expect(directive.value()).toBe('default');
  });

  it('should show error when state is error', async () => {
    fixture.componentRef.setInput('state', 'error');
    await fixture.whenStable();
    expect(component.hasError()).toBe(true);
  });

  it('should not show error when state is default', async () => {
    fixture.componentRef.setInput('state', 'default');
    await fixture.whenStable();
    expect(component.hasError()).toBe(false);
  });

  it('should have error classes when state is error', async () => {
    fixture.componentRef.setInput('state', 'error');
    await fixture.whenStable();
    expect(component.wrapperClasses()).toContain('actee-textarea-input--error');
  });

  it('should have disabled classes when disabled', async () => {
    component.setDisabledState(true);
    await fixture.whenStable();
    expect(component.wrapperClasses()).toContain('actee-textarea-input--disabled');
  });

  it('should have focused classes when focused', async () => {
    component['isFocused'].set(true);
    await fixture.whenStable();
    expect(component.wrapperClasses()).toContain('actee-textarea-input--focused');
  });

  it('should have resizable class by default', () => {
    expect(component.textareaClasses()).toContain(
      'actee-textarea-input__textarea--resizable',
    );
  });

  it('should have no-resize class when resizable is false', async () => {
    fixture.componentRef.setInput('resizable', false);
    await fixture.whenStable();
    expect(component.textareaClasses()).toContain(
      'actee-textarea-input__textarea--no-resize',
    );
  });

  // Focus and Blur
  describe('Focus and Blur', () => {
    it('should set focused state on focus', () => {
      component['handleFocus']();
      expect(component['isFocused']()).toBe(true);
    });
  });

  // Input handling
  describe('Input handling', () => {
    it('should call onChange callback on input', () => {
      const onChangeSpy = vi.fn();
      component.registerOnChange(onChangeSpy);

      const event = new Event('input');
      const textareaElement = document.createElement('textarea');
      textareaElement.value = 'Test';
      Object.defineProperty(event, 'target', { value: textareaElement });

      component['handleInput'](event);
      expect(onChangeSpy).toHaveBeenCalledWith('Test');
    });
  });

  // ControlValueAccessor tests
  describe('ControlValueAccessor', () => {
    it('should write value via writeValue', () => {
      component.writeValue('Value 1');
      expect(component['value']()).toBe('Value 1');

      component.writeValue('Value 2');
      expect(component['value']()).toBe('Value 2');
    });

    it('should handle null/undefined writeValue', () => {
      component.writeValue(null as unknown as string);
      expect(component['value']()).toBe('');

      component.writeValue(undefined as unknown as string);
      expect(component['value']()).toBe('');
    });

    it('should register onChange callback', () => {
      const onChangeSpy = vi.fn();
      component.registerOnChange(onChangeSpy);

      const event = new Event('input');
      const textareaElement = document.createElement('textarea');
      textareaElement.value = 'Changed';
      Object.defineProperty(event, 'target', { value: textareaElement });

      component['handleInput'](event);
      expect(onChangeSpy).toHaveBeenCalledWith('Changed');
    });

    it('should register onTouched callback', () => {
      const onTouchedSpy = vi.fn();
      component.registerOnTouched(onTouchedSpy);

      component['handleBlur']();
      expect(onTouchedSpy).toHaveBeenCalled();
    });

    it('should work with FormControl', () => {
      const control = new FormControl('');

      component.registerOnChange((value) =>
        control.setValue(value, { emitEvent: false }),
      );
      component.writeValue(control.value ?? '');

      const event = new Event('input');
      const textareaElement = document.createElement('textarea');
      textareaElement.value = 'Form value';
      Object.defineProperty(event, 'target', { value: textareaElement });

      component['handleInput'](event);

      expect(control.value).toBe('Form value');
    });
  });

  // Character counter
  describe('Character counter', () => {
    const counter = (): HTMLElement | null =>
      (fixture.nativeElement as HTMLElement).querySelector(
        '.actee-textarea-input__counter',
      );

    it('should not render the counter without maxlength', async () => {
      component['handleFocus']();
      await fixture.whenStable();
      expect(counter()).toBeNull();
    });

    it('should show "current / max" only while the textarea is focused', async () => {
      fixture.componentRef.setInput('maxlength', 300);
      component.writeValue('Hello');
      await fixture.whenStable();
      expect(counter()).toBeNull();

      component['handleFocus']();
      await fixture.whenStable();
      expect(counter()!.textContent?.trim()).toBe('5 / 300');
    });
  });
});
