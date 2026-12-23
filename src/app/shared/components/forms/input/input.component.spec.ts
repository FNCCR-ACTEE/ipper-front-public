import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { getInputOrFail, testProviders } from '@testing/ds-test-helpers';
import {
  InputStateDirective,
  TypeInputDirective,
} from '@shared/components/forms/directives/input.directives';
import { InputComponent } from '@shared/components/forms/input/input.component';

@Component({
  template: `<actee-input type="number" />`,
  imports: [InputComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestHostNumericInputComponent {}

@Component({
  template: `<actee-input type="password" />`,
  imports: [InputComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestHostPasswordInputComponent {}

@Component({
  template: `<actee-input type="email" />`,
  imports: [InputComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestHostEmailInputComponent {}

describe('InputComponent', () => {
  let component: InputComponent;
  let fixture: ComponentFixture<InputComponent>;

  const getContainer = (): HTMLElement =>
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      '.actee-input-container',
    )!;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InputComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(InputComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have correct default values', () => {
    expect(component.size()).toBe('m');
    const typeDirective = fixture.debugElement.injector.get(TypeInputDirective);
    expect(typeDirective.type()).toBe('text');
  });

  it('should have default state from directive', () => {
    const directive = fixture.debugElement.injector.get(InputStateDirective);
    expect(directive.value()).toBe('default');
  });

  it('should emit inputChange when input value changes', () => {
    const emitSpy = vi
      .spyOn(component.inputChange, 'emit')
      .mockImplementation(() => undefined);
    component.registerOnChange(() => undefined);

    const inputElement = getInputOrFail(fixture);
    inputElement.value = 'test value';
    inputElement.dispatchEvent(new Event('input'));

    expect(emitSpy).toHaveBeenCalledWith('test value');
  });

  it('should emit inputFocus when input is focused', () => {
    const emitSpy = vi
      .spyOn(component.inputFocus, 'emit')
      .mockImplementation(() => undefined);

    const inputElement = getInputOrFail(fixture);
    inputElement.dispatchEvent(new Event('focus'));

    expect(emitSpy).toHaveBeenCalled();
  });

  it('should emit inputBlur when input loses focus', () => {
    const emitSpy = vi
      .spyOn(component.inputBlur, 'emit')
      .mockImplementation(() => undefined);
    component.registerOnTouched(() => undefined);

    const inputElement = getInputOrFail(fixture);
    inputElement.dispatchEvent(new Event('blur'));

    expect(emitSpy).toHaveBeenCalled();
  });

  it('should apply correct CSS classes based on size', async () => {
    const inputElement = getInputOrFail(fixture);

    fixture.componentRef.setInput('size', 's');
    await fixture.whenStable();
    expect(inputElement.classList).toContain('actee-input--s');

    fixture.componentRef.setInput('size', 'medium');
    await fixture.whenStable();
    expect(inputElement.classList).toContain('actee-input--medium');
  });

  it('should describe the native input with ariaDescribedBy', async () => {
    const inputElement = (fixture.nativeElement as HTMLElement).querySelector('input');
    expect(inputElement).not.toHaveAttribute('aria-describedby');

    fixture.componentRef.setInput('ariaDescribedBy', 'hint');
    await fixture.whenStable();

    expect(inputElement).toHaveAttribute('aria-describedby', 'hint');
  });

  it('should apply error state classes when state is set to error', async () => {
    const stateDirective = fixture.debugElement.injector.get(InputStateDirective);
    const inputElement = getInputOrFail(fixture);
    stateDirective.value.set('error');
    await fixture.whenStable();

    expect(inputElement.classList).toContain('actee-input--error');
  });

  it('should set disabled state when setDisabledState is called', async () => {
    const stateDirective = fixture.debugElement.injector.get(InputStateDirective);
    component.setDisabledState(true);
    await fixture.whenStable();

    expect(stateDirective.isDisabled()).toBe(true);
  });

  it('should implement ControlValueAccessor correctly', () => {
    const testValue = 'test value';

    component.writeValue(testValue);
    expect(component.value()).toBe(testValue);

    const onChangeSpy = vi.fn();
    component.registerOnChange(onChangeSpy);

    component.onModelChange('new value');
    expect(onChangeSpy).toHaveBeenCalledWith('new value');
  });

  it('should not filter letter keys when type is text', () => {
    const inputElement = getInputOrFail(fixture);
    const event = new KeyboardEvent('keydown', {
      key: 'a',
      bubbles: true,
      cancelable: true,
    });
    inputElement.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it('should set native input type to text by default', () => {
    const inputElement = getInputOrFail(fixture);
    expect(inputElement.type).toBe('text');
  });

  it('should not be readonly by default', () => {
    const inputElement = getInputOrFail(fixture);
    expect(inputElement.readOnly).toBe(false);
  });

  it('should not have readonly container class by default', () => {
    const container = getContainer();
    expect(container.classList.contains('actee-input-container--readonly')).toBe(false);
  });

  // Le mode lecture seule ne pose PAS la propriete native `readOnly` : le
  // composant masque l'input (`[hidden]`) et affiche la valeur dans un
  // `<span class="actee-input__readonly-value">`. C'est le contrat sur lequel
  // s'appuient aussi les locators e2e. L'assertion amont (`readOnly === true`)
  // portait sur une implementation que le composant n'a pas.
  // Voir docs/defauts-design-system-herites.md.
  it('should hide the native input and show the readonly value when readonly is true', async () => {
    fixture.componentRef.setInput('readonly', true);
    await fixture.whenStable();

    const inputElement = getInputOrFail(fixture);
    expect(inputElement.hidden, 'the native input should be hidden').toBe(true);

    const readonlyValue = fixture.nativeElement.querySelector(
      '.actee-input__readonly-value',
    );
    expect(readonlyValue, 'the readonly value element should be rendered').not.toBeNull();
  });

  it('should apply readonly container class when isReadonly is true', async () => {
    fixture.componentRef.setInput('readonly', true);
    await fixture.whenStable();

    const container = getContainer();
    expect(container.classList.contains('actee-input-container--readonly')).toBe(true);
  });

  it('should remove readonly when set back to false', async () => {
    fixture.componentRef.setInput('readonly', true);
    await fixture.whenStable();

    fixture.componentRef.setInput('readonly', false);
    await fixture.whenStable();

    const inputElement = getInputOrFail(fixture);
    const container = getContainer();
    expect(inputElement.readOnly).toBe(false);
    expect(container.classList.contains('actee-input-container--readonly')).toBe(false);
  });
});

describe('InputComponent with type="password"', () => {
  let fixture: ComponentFixture<TestHostPasswordInputComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostPasswordInputComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostPasswordInputComponent);
    await fixture.whenStable();
  });

  it('should set native input type to password', () => {
    const inputElement = getInputOrFail(fixture);
    expect(inputElement.type).toBe('password');
  });
});

describe('InputComponent with type="email"', () => {
  let fixture: ComponentFixture<TestHostEmailInputComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostEmailInputComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostEmailInputComponent);
    await fixture.whenStable();
  });

  it('should set native input type to email', () => {
    const inputElement = getInputOrFail(fixture);
    expect(inputElement.type).toBe('email');
  });
});

describe('InputComponent numeric filtering', () => {
  let fixture: ComponentFixture<TestHostNumericInputComponent>;
  let inputElement: HTMLInputElement;

  function createKeydownEvent(
    key: string,
    options: Partial<KeyboardEvent> = {},
  ): KeyboardEvent {
    return new KeyboardEvent('keydown', {
      key,
      bubbles: true,
      cancelable: true,
      ...options,
    });
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostNumericInputComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostNumericInputComponent);
    await fixture.whenStable();
    inputElement = getInputOrFail(fixture);
  });

  it('should set native input type to text when type is number', () => {
    expect(inputElement.type).toBe('text');
  });

  it('should set inputMode to decimal when type is number', () => {
    expect(inputElement.inputMode).toBe('decimal');
  });

  describe('keydown', () => {
    it('should allow digit keys', () => {
      for (let i = 0; i <= 9; i++) {
        const event = createKeydownEvent(String(i));
        inputElement.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(false);
      }
    });

    it('should block letter keys', () => {
      ['a', 'b', 'z', 'A', 'Z'].forEach((key) => {
        const event = createKeydownEvent(key);
        inputElement.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(true);
      });
    });

    it('should block special characters produced with Shift+digit', () => {
      ['!', '@', '#', '$', '%'].forEach((key) => {
        const event = createKeydownEvent(key, { shiftKey: true });
        inputElement.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(true);
      });
    });

    it('should allow digits typed with Shift (AZERTY keyboards)', () => {
      for (let i = 0; i <= 9; i++) {
        const event = createKeydownEvent(String(i), { shiftKey: true });
        inputElement.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(false);
      }
    });

    it('should allow navigation keys', () => {
      [
        'Backspace',
        'Delete',
        'Tab',
        'ArrowLeft',
        'ArrowRight',
        'Home',
        'End',
        'Enter',
        'Escape',
      ].forEach((key) => {
        const event = createKeydownEvent(key);
        inputElement.dispatchEvent(event);
        expect(event.defaultPrevented, `Key "${key}" should not be prevented`).toBe(
          false,
        );
      });
    });

    it('should allow Ctrl shortcuts', () => {
      ['a', 'c', 'v', 'x', 'z'].forEach((key) => {
        const event = createKeydownEvent(key, { ctrlKey: true });
        inputElement.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(false);
      });
    });

    it('should allow Meta shortcuts', () => {
      ['a', 'c', 'v', 'x', 'z'].forEach((key) => {
        const event = createKeydownEvent(key, { metaKey: true });
        inputElement.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(false);
      });
    });

    it('should allow decimal point when none exists', () => {
      inputElement.value = '123';
      const event = createKeydownEvent('.');
      inputElement.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });

    it('should block decimal point when one already exists', () => {
      inputElement.value = '12.3';
      const event = createKeydownEvent('.');
      inputElement.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    });

    it('should allow decimal comma when none exists', () => {
      inputElement.value = '123';
      const event = createKeydownEvent(',');
      inputElement.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });

    it('should block decimal comma when a point already exists', () => {
      inputElement.value = '12.3';
      const event = createKeydownEvent(',');
      inputElement.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    });

    // Les valeurs negatives ne sont pas supportees : `_onNumericKeyDown`
    // n'autorise que les chiffres et un unique separateur decimal, et
    // `VALID_NUMBER_PATTERN` (/^\d*[.,]?\d*$/) rejette aussi le moins au
    // collage. L'implementation est donc coherente ; c'est l'assertion amont
    // (« allow minus sign at position 0 ») qui decrivait une fonctionnalite
    // inexistante. Autoriser les negatifs est une question produit.
    // Voir docs/defauts-design-system-herites.md.
    it('should block the minus sign even at position 0', () => {
      inputElement.value = '';
      inputElement.setSelectionRange(0, 0);
      const event = createKeydownEvent('-');
      inputElement.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    });

    it('should block minus sign when one already exists', () => {
      inputElement.value = '-12';
      inputElement.setSelectionRange(3, 3);
      const event = createKeydownEvent('-');
      inputElement.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    });

    it('should block minus sign when cursor is not at position 0', () => {
      inputElement.value = '12';
      inputElement.setSelectionRange(2, 2);
      const event = createKeydownEvent('-');
      inputElement.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    });
  });

  describe('paste', () => {
    function createPasteEvent(text: string): ClipboardEvent {
      const event = new ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true,
        clipboardData: new DataTransfer(),
      });
      event.clipboardData!.setData('text', text);
      return event;
    }

    it('should clean non-numeric characters from pasted text', () => {
      inputElement.value = '';
      inputElement.setSelectionRange(0, 0);
      inputElement.dispatchEvent(createPasteEvent('abc123.45xyz'));

      expect(inputElement.value).toBe('123.45');
    });

    it('should not insert anything when pasted text has no valid characters', () => {
      inputElement.value = '';
      inputElement.setSelectionRange(0, 0);
      inputElement.dispatchEvent(createPasteEvent('abcxyz'));

      expect(inputElement.value).toBe('');
    });

    it('should insert pasted text at cursor position', () => {
      inputElement.value = '12';
      inputElement.setSelectionRange(1, 1);
      inputElement.dispatchEvent(createPasteEvent('99'));

      expect(inputElement.value).toBe('1992');
    });

    it('should reject pasted text that would produce multiple decimal separators', () => {
      inputElement.value = '';
      inputElement.setSelectionRange(0, 0);
      inputElement.dispatchEvent(createPasteEvent('1.2.3'));

      expect(inputElement.value).toBe('');
    });

    it('should reject paste that would make existing value invalid', () => {
      inputElement.value = '1.5';
      inputElement.setSelectionRange(3, 3);
      inputElement.dispatchEvent(createPasteEvent('.3'));

      expect(inputElement.value).toBe('1.5');
    });
  });
});
