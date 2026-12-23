/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, ComponentRef, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { testProviders } from '@testing/ds-test-helpers';
import {
  SelectInputComponent,
  SelectOption,
} from '@shared/components/forms/select-input/select-input.component';

@Component({
  standalone: true,
  imports: [SelectInputComponent],
  template: `
    <actee-select-input [options]="options">
      @if (showHeader()) {
        <div acteeSelectInputHeader class="test-header">Header content</div>
      }
      <ng-template #optionTemplate let-option>
        <div class="custom-option">
          <span class="custom-label">{{ option.label }}</span>
          <span class="custom-value">{{ option.value }}</span>
        </div>
      </ng-template>
    </actee-select-input>
  `,
})
class CustomTemplateHostComponent {
  options: SelectOption[] = [
    { value: 'test1', label: 'Test 1' },
    { value: 'test2', label: 'Test 2' },
  ];
  readonly showHeader = signal(false);
  readonly selectComponent = viewChild(SelectInputComponent);
}

describe('SelectInputComponent', () => {
  let fixture: ComponentFixture<SelectInputComponent<unknown, any>>;
  let component: SelectInputComponent<unknown, any>;
  let componentRef: ComponentRef<SelectInputComponent<unknown, any>>;
  let compiled: HTMLElement;

  const mockOptions: SelectOption[] = [
    { value: 'option1', label: 'Option 1' },
    { value: 'option2', label: 'Option 2' },
    { value: 'option3', label: 'Option 3', disabled: true },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SelectInputComponent, CustomTemplateHostComponent],
      providers: [...testProviders, provideNoopAnimations()],
    }).compileComponents();

    fixture = TestBed.createComponent(SelectInputComponent);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
    compiled = fixture.nativeElement;

    componentRef.setInput('options', mockOptions);
    await fixture.whenStable();
  });

  afterEach(() => {
    component['closeDropdown']();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Inputs', () => {
    it('should have default size "m"', () => {
      expect(component.size()).toBe('m');
    });

    it('should accept size "s"', async () => {
      componentRef.setInput('size', 's');
      await fixture.whenStable();
      expect(component.size()).toBe('s');
    });

    it('should have default placeholder', () => {
      expect(component.placeholder()).toBe('Veuillez choisir une option');
    });

    it('should accept custom placeholder', async () => {
      componentRef.setInput('placeholder', 'Select an option');
      await fixture.whenStable();
      expect(component.placeholder()).toBe('Select an option');
    });

    it('should accept options', () => {
      expect(component.options()).toEqual(mockOptions);
    });
  });

  describe('Computed properties', () => {
    describe('hasError', () => {
      it('should return false when state is default', () => {
        expect(component.hasError()).toBe(false);
      });

      it('should return true when state is error', async () => {
        componentRef.setInput('state', 'error');
        await fixture.whenStable();
        expect(component.hasError()).toBe(true);
      });
    });

    describe('hostClass', () => {
      it('should contain base class', () => {
        expect(component.hostClass()).toContain('actee-select-input');
      });

      it('should contain size class "actee-select-input--size-m" by default', () => {
        expect(component.hostClass()).toContain('actee-select-input--size-m');
      });

      it('should contain size class "actee-select-input--size-s" when size is "s"', async () => {
        componentRef.setInput('size', 's');
        await fixture.whenStable();
        expect(component.hostClass()).toContain('actee-select-input--size-s');
      });

      it('should contain error class when state is error', async () => {
        componentRef.setInput('state', 'error');
        await fixture.whenStable();
        expect(component.hostClass()).toContain('actee-select-input--error');
      });

      it('should contain disabled class when disabled', async () => {
        component.setDisabledState(true);
        await fixture.whenStable();
        expect(component.hostClass()).toContain('actee-select-input--disabled');
      });

      it('should contain open class when dropdown is open', async () => {
        component['toggleDropdown']();
        await fixture.whenStable();
        expect(component.hostClass()).toContain('actee-select-input--open');
      });
    });

    describe('selectTriggerClasses', () => {
      it('should contain base class', () => {
        expect(component.selectTriggerClasses()).toContain('actee-select-input__trigger');
      });

      it('should contain error class when state is error', async () => {
        componentRef.setInput('state', 'error');
        await fixture.whenStable();
        expect(component.selectTriggerClasses()).toContain(
          'actee-select-input__trigger--error',
        );
      });

      it('should contain disabled class when disabled', async () => {
        component.setDisabledState(true);
        await fixture.whenStable();
        expect(component.selectTriggerClasses()).toContain(
          'actee-select-input__trigger--disabled',
        );
      });

      it('should contain open class when dropdown is open', async () => {
        component['toggleDropdown']();
        await fixture.whenStable();
        expect(component.selectTriggerClasses()).toContain(
          'actee-select-input__trigger--open',
        );
      });
    });

    describe('selectedLabel', () => {
      it('should return placeholder when no value is set', () => {
        expect(component.selectedLabel()).toBe('Veuillez choisir une option');
      });

      it('should return placeholder when value is empty string', async () => {
        component.writeValue('');
        await fixture.whenStable();
        expect(component.selectedLabel()).toBe('Veuillez choisir une option');
      });

      it('should return placeholder when value is null', async () => {
        component.writeValue(null);
        await fixture.whenStable();
        expect(component.selectedLabel()).toBe('Veuillez choisir une option');
      });

      it('should return option label when value matches an option', async () => {
        component.writeValue('option1');
        await fixture.whenStable();
        expect(component.selectedLabel()).toBe('Option 1');
      });

      it('should return placeholder when value does not match any option', async () => {
        component.writeValue('nonexistent');
        await fixture.whenStable();
        expect(component.selectedLabel()).toBe('Veuillez choisir une option');
      });
    });

    describe('hasValue', () => {
      it('should return false when no value is set', () => {
        expect(component.hasValue()).toBe(false);
      });

      it('should return false when value is null', async () => {
        component.writeValue(null);
        await fixture.whenStable();
        expect(component.hasValue()).toBe(false);
      });

      it('should return false when value is empty string', async () => {
        component.writeValue('');
        await fixture.whenStable();
        expect(component.hasValue()).toBe(false);
      });

      it('should return true when value is set', async () => {
        component.writeValue('option1');
        await fixture.whenStable();
        expect(component.hasValue()).toBe(true);
      });
    });
  });

  describe('ControlValueAccessor implementation', () => {
    it('should write value', () => {
      component.writeValue('option2');
      expect(component['value']()).toBe('option2');
    });

    it('should register onChange callback', () => {
      const fn = vi.fn();
      component.registerOnChange(fn);
      expect(component['onChange']).toBe(fn);
    });

    it('should register onTouched callback', () => {
      const fn = vi.fn();
      component.registerOnTouched(fn);
      expect(component['onTouched']).toBe(fn);
    });

    it('should set disabled state', () => {
      component.setDisabledState(true);
      expect(component['disabled']()).toBe(true);

      component.setDisabledState(false);
      expect(component['disabled']()).toBe(false);
    });
  });

  describe('Dropdown behaviour', () => {
    describe('toggleDropdown', () => {
      it('should open dropdown when closed', async () => {
        expect(component['isOpen']()).toBe(false);
        component['toggleDropdown']();
        await fixture.whenStable();
        expect(component['isOpen']()).toBe(true);
      });

      it('should close dropdown when open', async () => {
        component['toggleDropdown']();
        await fixture.whenStable();
        component['toggleDropdown']();
        await fixture.whenStable();
        expect(component['isOpen']()).toBe(false);
      });

      it('should not toggle when disabled', async () => {
        component.setDisabledState(true);
        component['toggleDropdown']();
        await fixture.whenStable();
        expect(component['isOpen']()).toBe(false);
      });

      it('should call onTouched when closing dropdown', async () => {
        const onTouchedSpy = vi.fn();
        component.registerOnTouched(onTouchedSpy);

        component['toggleDropdown']();
        await fixture.whenStable();

        component['toggleDropdown']();
        expect(onTouchedSpy).toHaveBeenCalled();
      });

      it('should not call onTouched when opening dropdown', async () => {
        const onTouchedSpy = vi.fn();
        component.registerOnTouched(onTouchedSpy);

        component['toggleDropdown']();
        expect(onTouchedSpy).not.toHaveBeenCalled();
      });
    });

    describe('onFocusOut', () => {
      it('should call onTouched when focus leaves while closed', () => {
        const onTouchedSpy = vi.fn();
        component.registerOnTouched(onTouchedSpy);

        component['onFocusOut']();

        expect(onTouchedSpy).toHaveBeenCalled();
      });

      it('should not call onTouched when the dropdown is open', async () => {
        const onTouchedSpy = vi.fn();
        component.registerOnTouched(onTouchedSpy);

        component['toggleDropdown']();
        await fixture.whenStable();
        onTouchedSpy.mockClear();

        component['onFocusOut']();

        expect(onTouchedSpy).not.toHaveBeenCalled();
      });
    });

    describe('closeDropdown', () => {
      it('should close an open dropdown', async () => {
        component['toggleDropdown']();
        await fixture.whenStable();
        component['closeDropdown']();
        await fixture.whenStable();
        expect(component['isOpen']()).toBe(false);
      });

      it('should remain closed when called while already closed', async () => {
        component['closeDropdown']();
        await fixture.whenStable();
        expect(component['isOpen']()).toBe(false);
      });
    });

    it('should close the dropdown after selecting an option in single mode', async () => {
      component['toggleDropdown']();
      await fixture.whenStable();

      const item = document.body.querySelector(
        'actee-listbox button[type="button"]',
      ) as HTMLButtonElement;
      item.click();
      await fixture.whenStable();

      expect(component['isOpen']()).toBe(false);
    });
  });

  describe('Backdrop click behaviour', () => {
    it('should close dropdown when backdrop is clicked', async () => {
      component['toggleDropdown']();
      await fixture.whenStable();

      component['onBackdropClick']();
      await fixture.whenStable();

      expect(component['isOpen']()).toBe(false);
    });

    it('should call onTouched when backdrop is clicked', async () => {
      const onTouchedSpy = vi.fn();
      component.registerOnTouched(onTouchedSpy);

      component['toggleDropdown']();
      await fixture.whenStable();

      component['onBackdropClick']();
      await fixture.whenStable();

      expect(onTouchedSpy).toHaveBeenCalled();
    });
  });

  describe('DOM rendering', () => {
    it('should render trigger button', () => {
      expect(compiled.querySelector('.actee-select-input__trigger')).toBeTruthy();
    });

    it('should display placeholder when no value', () => {
      const selectedText = compiled.querySelector('.actee-select-input__selected-text');
      expect(selectedText?.textContent?.trim()).toBe('Veuillez choisir une option');
    });

    it('should display selected option label', async () => {
      component.writeValue('option2');
      await fixture.whenStable();

      const selectedText = compiled.querySelector('.actee-select-input__selected-text');
      expect(selectedText?.textContent?.trim()).toBe('Option 2');
    });

    it('should add placeholder class when no value', () => {
      const selectedText = compiled.querySelector('.actee-select-input__selected-text');
      expect(
        selectedText?.classList.contains(
          'actee-select-input__selected-text--placeholder',
        ),
      ).toBe(true);
    });

    it('should not add placeholder class when value is set', async () => {
      component.writeValue('option1');
      await fixture.whenStable();

      const selectedText = compiled.querySelector('.actee-select-input__selected-text');
      expect(
        selectedText?.classList.contains(
          'actee-select-input__selected-text--placeholder',
        ),
      ).toBe(false);
    });

    it('should render icon', () => {
      expect(compiled.querySelector('actee-icon')).toBeTruthy();
    });

    it('should show listbox when opened', async () => {
      expect(document.body.querySelector('actee-listbox')).toBeFalsy();

      const button = compiled.querySelector(
        '.actee-select-input__trigger',
      ) as HTMLButtonElement;
      button.click();
      await fixture.whenStable();

      expect(document.body.querySelector('actee-listbox')).toBeTruthy();
    });

    it('should disable button when component is disabled', async () => {
      component.setDisabledState(true);
      await fixture.whenStable();

      const button = compiled.querySelector(
        '.actee-select-input__trigger',
      ) as HTMLButtonElement;
      expect(button.disabled).toBe(true);
    });

    it('should reflect open state in aria-expanded', async () => {
      const button = compiled.querySelector(
        '.actee-select-input__trigger',
      ) as HTMLButtonElement;
      expect(button.getAttribute('aria-expanded')).toBe('false');

      button.click();
      await fixture.whenStable();
      expect(button.getAttribute('aria-expanded')).toBe('true');
    });

    it('should set aria-haspopup to "listbox"', () => {
      const button = compiled.querySelector('.actee-select-input__trigger');
      expect(button?.getAttribute('aria-haspopup')).toBe('listbox');
    });

    it('should render one listbox item per option when opened', async () => {
      const button = compiled.querySelector(
        '.actee-select-input__trigger',
      ) as HTMLButtonElement;
      button.click();
      await fixture.whenStable();

      const listbox = document.body.querySelector('actee-listbox') as HTMLElement;
      const items = listbox.querySelectorAll('button[type="button"]');
      expect(items.length).toBe(mockOptions.length);
    });

    it('should render option labels in the default template', async () => {
      const button = compiled.querySelector(
        '.actee-select-input__trigger',
      ) as HTMLButtonElement;
      button.click();
      await fixture.whenStable();

      const listbox = document.body.querySelector('actee-listbox') as HTMLElement;
      const items = listbox.querySelectorAll('button[type="button"]');
      expect(items[0].textContent?.trim()).toBe('Option 1');
      expect(items[1].textContent?.trim()).toBe('Option 2');
      expect(items[2].textContent?.trim()).toBe('Option 3');
    });

    it('should set the disabled attribute on disabled options', async () => {
      const button = compiled.querySelector(
        '.actee-select-input__trigger',
      ) as HTMLButtonElement;
      button.click();
      await fixture.whenStable();

      const listbox = document.body.querySelector('actee-listbox') as HTMLElement;
      const items = listbox.querySelectorAll('button[type="button"]');
      expect(items[2].hasAttribute('disabled')).toBe(true);
    });
  });

  describe('Searchable, search and searchPlaceholder forwarding', () => {
    it('should not render the search input when searchable is false', async () => {
      component['toggleDropdown']();
      await fixture.whenStable();
      expect(document.body.querySelector('actee-listbox actee-input')).toBeFalsy();
    });

    it('should render the search input in the listbox when searchable is true', async () => {
      componentRef.setInput('searchable', true);
      component['toggleDropdown']();
      await fixture.whenStable();
      expect(document.body.querySelector('actee-listbox actee-input')).toBeTruthy();
    });

    it('should forward searchPlaceholder to the listbox search input', async () => {
      componentRef.setInput('searchable', true);
      componentRef.setInput('searchPlaceholder', 'Rechercher...');
      component['toggleDropdown']();
      await fixture.whenStable();
      const input = document.body.querySelector(
        'actee-listbox input',
      ) as HTMLInputElement;
      expect(input.placeholder).toBe('Rechercher...');
    });

    it('should forward the search value down to the listbox search input', async () => {
      componentRef.setInput('searchable', true);
      component.search.set('query');
      component['toggleDropdown']();
      await fixture.whenStable();
      const input = document.body.querySelector(
        'actee-listbox input',
      ) as HTMLInputElement;
      expect(input.value).toBe('query');
    });

    it('should update the search model when the listbox search input changes', async () => {
      componentRef.setInput('searchable', true);
      component['toggleDropdown']();
      await fixture.whenStable();
      const input = document.body.querySelector(
        'actee-listbox input',
      ) as HTMLInputElement;
      input.value = 'new query';
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();
      expect(component.search()).toBe('new query');
    });
  });

  describe('Multiple selection', () => {
    it('should default multiple to false', () => {
      expect(component.multiple()).toBe(false);
    });

    it('should keep the dropdown open after selecting an option in multiple mode', async () => {
      componentRef.setInput('multiple', true);
      component['toggleDropdown']();
      await fixture.whenStable();

      const item = document.body.querySelector(
        'actee-listbox button[type="button"]',
      ) as HTMLButtonElement;
      item.click();
      await fixture.whenStable();

      expect(component['isOpen']()).toBe(true);
    });

    it('should return placeholder as selectedLabel when no options are selected', async () => {
      componentRef.setInput('multiple', true);
      component.value.set([]);
      await fixture.whenStable();
      expect(component.selectedLabel()).toBe('Veuillez choisir une option');
    });

    it('should return joined option labels as selectedLabel when multiple values are selected', async () => {
      componentRef.setInput('multiple', true);
      component.value.set(['option1', 'option2']);
      await fixture.whenStable();
      expect(component.selectedLabel()).toBe('Option 1, Option 2');
    });
  });

  describe('labelId', () => {
    it('should return undefined when not nested inside a FormField', () => {
      expect(component.labelId()).toBeUndefined();
    });

    it('should not set aria-labelledby on the listbox when labelId is undefined', async () => {
      component['toggleDropdown']();
      await fixture.whenStable();
      const listbox = document.body.querySelector('actee-listbox');
      expect(listbox?.getAttribute('aria-labelledby')).toBeNull();
    });
  });

  describe('User interactions', () => {
    it('should toggle dropdown on trigger click', async () => {
      const button = compiled.querySelector(
        '.actee-select-input__trigger',
      ) as HTMLButtonElement;

      expect(component['isOpen']()).toBe(false);
      button.click();
      await fixture.whenStable();
      expect(component['isOpen']()).toBe(true);

      button.click();
      await fixture.whenStable();
      expect(component['isOpen']()).toBe(false);
    });

    it('should not open dropdown when clicking a disabled trigger', async () => {
      component.setDisabledState(true);
      await fixture.whenStable();

      const button = compiled.querySelector(
        '.actee-select-input__trigger',
      ) as HTMLButtonElement;
      button.click();
      await fixture.whenStable();

      expect(component['isOpen']()).toBe(false);
    });
  });

  describe('Edge cases', () => {
    it('should handle options with the same label but different values', async () => {
      componentRef.setInput('options', [
        { value: 'val1', label: 'Same Label' },
        { value: 'val2', label: 'Same Label' },
      ]);
      await fixture.whenStable();

      component.writeValue('val2');
      await fixture.whenStable();

      expect(component.selectedLabel()).toBe('Same Label');
    });

    it('should handle numeric values', async () => {
      componentRef.setInput('options', [
        { value: 1, label: 'One' },
        { value: 2, label: 'Two' },
      ]);
      await fixture.whenStable();

      component.writeValue(1);
      await fixture.whenStable();

      expect(component.selectedLabel()).toBe('One');
    });

    it('should handle an empty options array', async () => {
      componentRef.setInput('options', []);
      await fixture.whenStable();

      component.writeValue('anything');
      await fixture.whenStable();

      expect(component.selectedLabel()).toBe('Veuillez choisir une option');
    });

    it('should handle very long option labels', async () => {
      const longLabel = 'A'.repeat(200);
      componentRef.setInput('options', [{ value: 'long', label: longLabel }]);
      await fixture.whenStable();

      component.writeValue('long');
      await fixture.whenStable();

      expect(component.selectedLabel()).toBe(longLabel);
    });
  });

  describe('Readonly mode', () => {
    it('should contain readonly class on wrapper', async () => {
      componentRef.setInput('readonly', true);
      await fixture.whenStable();
      expect(component.hostClass()).toContain('actee-select-input--readonly');
    });

    it('should contain readonly class on trigger', async () => {
      componentRef.setInput('readonly', true);
      await fixture.whenStable();
      expect(component.selectTriggerClasses()).toContain(
        'actee-select-input__trigger--readonly',
      );
    });

    it('should not open dropdown when readonly', async () => {
      componentRef.setInput('readonly', true);
      await fixture.whenStable();

      const button = compiled.querySelector(
        '.actee-select-input__trigger',
      ) as HTMLButtonElement;
      button.click();
      await fixture.whenStable();

      expect(component['isOpen']()).toBe(false);
    });

    it('should not render the icon when readonly', async () => {
      componentRef.setInput('readonly', true);
      await fixture.whenStable();

      expect(compiled.querySelector('actee-icon')).toBeFalsy();
    });

    it('should display a dash when readonly with no value', async () => {
      componentRef.setInput('readonly', true);
      await fixture.whenStable();

      const selectedText = compiled.querySelector('.actee-select-input__selected-text');
      expect(selectedText?.textContent?.trim()).toBe('-');
    });

    it('should display the option label when readonly with a value', async () => {
      componentRef.setInput('readonly', true);
      component.writeValue('option1');
      await fixture.whenStable();

      const selectedText = compiled.querySelector('.actee-select-input__selected-text');
      expect(selectedText?.textContent?.trim()).toBe('Option 1');
    });

    it('should remove readonly classes when readonly is set back to false', async () => {
      componentRef.setInput('readonly', true);
      await fixture.whenStable();

      componentRef.setInput('readonly', false);
      await fixture.whenStable();

      expect(component.hostClass()).not.toContain('actee-select-input--readonly');
      expect(component.selectTriggerClasses()).not.toContain(
        'actee-select-input__trigger--readonly',
      );
    });
  });

  describe('Custom template', () => {
    let hostFixture: ComponentFixture<CustomTemplateHostComponent>;
    let hostCompiled: HTMLElement;

    beforeEach(async () => {
      hostFixture = TestBed.createComponent(CustomTemplateHostComponent);
      hostCompiled = hostFixture.nativeElement;
      await hostFixture.whenStable();
    });

    afterEach(() => {
      hostFixture.componentInstance.selectComponent()?.['closeDropdown']();
    });

    it('should render custom template content when opened', async () => {
      const button = hostCompiled.querySelector(
        '.actee-select-input__trigger',
      ) as HTMLButtonElement;
      button.click();
      await hostFixture.whenStable();

      const customOptions = document.body.querySelectorAll('.custom-option');
      expect(customOptions.length).toBe(2);
    });

    it('should pass option data to the custom template', async () => {
      const button = hostCompiled.querySelector(
        '.actee-select-input__trigger',
      ) as HTMLButtonElement;
      button.click();
      await hostFixture.whenStable();

      const customLabels = document.body.querySelectorAll('.custom-label');
      const customValues = document.body.querySelectorAll('.custom-value');

      expect(customLabels[0].textContent?.trim()).toBe('Test 1');
      expect(customValues[0].textContent?.trim()).toBe('test1');
      expect(customLabels[1].textContent?.trim()).toBe('Test 2');
      expect(customValues[1].textContent?.trim()).toBe('test2');
    });

    it('should wrap the custom template in a listbox item', async () => {
      const button = hostCompiled.querySelector(
        '.actee-select-input__trigger',
      ) as HTMLButtonElement;
      button.click();
      await hostFixture.whenStable();

      const listbox = document.body.querySelector('actee-listbox') as HTMLElement;
      const items = listbox.querySelectorAll('button[type="button"]');
      expect(items.length).toBe(2);

      const customOption = items[0].querySelector('.custom-option');
      expect(customOption).toBeTruthy();
    });
  });

  describe('Header slot', () => {
    let hostFixture: ComponentFixture<CustomTemplateHostComponent>;
    let hostCompiled: HTMLElement;
    let hostComponent: CustomTemplateHostComponent;

    beforeEach(async () => {
      hostFixture = TestBed.createComponent(CustomTemplateHostComponent);
      hostCompiled = hostFixture.nativeElement;
      hostComponent = hostFixture.componentInstance;
      hostComponent.showHeader.set(true);
      await hostFixture.whenStable();
    });

    afterEach(() => {
      hostComponent.selectComponent()?.['closeDropdown']();
    });

    it('should project content with acteeSelectInputHeader into the dropdown when open', async () => {
      const button = hostCompiled.querySelector(
        '.actee-select-input__trigger',
      ) as HTMLButtonElement;
      button.click();
      await hostFixture.whenStable();

      const header = document.body.querySelector('.test-header') as HTMLElement;
      expect(header).not.toBeNull();
      expect(header.textContent?.trim()).toBe('Header content');
    });

    it('should not show header content before the dropdown is opened', () => {
      expect(document.body.querySelector('.test-header')).toBeNull();
    });
  });
});
