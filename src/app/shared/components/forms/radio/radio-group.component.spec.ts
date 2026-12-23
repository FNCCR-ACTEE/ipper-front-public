import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { getByRoleOrFail, testProviders } from '@testing/ds-test-helpers';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { RadioGroupComponent } from '@shared/components/forms/radio/radio-group.component';
import { RadioComponent } from '@shared/components/forms/radio/radio.component';

@Component({
  template: `
    <actee-radio-group [readonly]="readonly()" [formControl]="control">
      <actee-radio name="test" [value]="'a'">
        <actee-field-label label="Option A" />
      </actee-radio>
      <actee-radio name="test" [value]="'b'">
        <actee-field-label label="Option B" />
      </actee-radio>
    </actee-radio-group>
  `,
  imports: [
    RadioGroupComponent,
    RadioComponent,
    FieldLabelComponent,
    ReactiveFormsModule,
  ],
})
class TestHostComponent {
  control = new FormControl('a');
  readonly readonly = signal(false);
}

describe('RadioGroupComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let host: TestHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    host = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    const group = fixture.nativeElement.querySelector('.actee-radio-group');
    expect(group).toBeTruthy();
  });

  it('should have radiogroup role', () => {
    const group = getByRoleOrFail(fixture, 'radiogroup');
    expect(group).toBeTruthy();
  });

  it('should project child radios', () => {
    const radios = fixture.nativeElement.querySelectorAll('actee-radio');
    expect(radios.length).toBe(2);
  });

  it('should check the radio matching the form control value', () => {
    const radios = fixture.nativeElement.querySelectorAll(
      'input[type="radio"]',
    ) as NodeListOf<HTMLInputElement>;
    expect(radios[0].checked).toBe(true);
    expect(radios[1].checked).toBe(false);
  });

  it('should update checked radio when form control value changes', async () => {
    host.control.setValue('b');
    await fixture.whenStable();

    const radios = fixture.nativeElement.querySelectorAll(
      'input[type="radio"]',
    ) as NodeListOf<HTMLInputElement>;
    expect(radios[0].checked).toBe(false);
    expect(radios[1].checked).toBe(true);
  });

  it('should update form control when a radio is clicked', async () => {
    const radios = fixture.nativeElement.querySelectorAll(
      'input[type="radio"]',
    ) as NodeListOf<HTMLInputElement>;
    radios[1].click();
    await fixture.whenStable();

    expect(host.control.value).toBe('b');
  });

  it('should display all radios by default', () => {
    const radios = fixture.nativeElement.querySelectorAll(
      'actee-radio',
    ) as NodeListOf<HTMLElement>;
    for (const radio of radios) {
      expect(radio.style.display).not.toBe('none');
    }
  });

  it('should not be readonly by default', () => {
    const group = fixture.nativeElement.querySelector('.actee-radio-group');
    expect(group.classList.contains('actee-radio-group--readonly')).toBe(false);
  });

  it('should apply readonly class when readonly is true', async () => {
    host.readonly.set(true);
    await fixture.whenStable();

    const group = fixture.nativeElement.querySelector('.actee-radio-group');
    expect(group.classList.contains('actee-radio-group--readonly')).toBe(true);
  });

  it('should hide unchecked radios in readonly mode', async () => {
    host.readonly.set(true);
    await fixture.whenStable();

    const radios = fixture.nativeElement.querySelectorAll(
      'actee-radio',
    ) as NodeListOf<HTMLElement>;
    expect(radios[0].style.display).not.toBe('none');
    expect(radios[1].style.display).toBe('none');
  });

  it('should remove radio input from DOM on checked radio in readonly mode', async () => {
    host.readonly.set(true);
    await fixture.whenStable();

    const checkedRadio = fixture.nativeElement.querySelectorAll(
      'actee-radio',
    )[0] as HTMLElement;
    const radioInput = checkedRadio.querySelector('input[type="radio"]');
    expect(radioInput).toBeNull();
  });

  it('should keep projected content visible on checked radio in readonly mode', async () => {
    host.readonly.set(true);
    await fixture.whenStable();

    const checkedRadio = fixture.nativeElement.querySelectorAll(
      'actee-radio',
    )[0] as HTMLElement;
    const label = checkedRadio.querySelector('.actee-field-label__label') as HTMLElement;
    expect(label).toBeTruthy();
    expect(label.textContent?.trim()).toBe('Option A');
  });

  it('should show correct radio when value changes in readonly mode', async () => {
    host.readonly.set(true);
    host.control.setValue('b');
    await fixture.whenStable();

    const radios = fixture.nativeElement.querySelectorAll(
      'actee-radio',
    ) as NodeListOf<HTMLElement>;
    expect(radios[0].style.display).toBe('none');
    expect(radios[1].style.display).not.toBe('none');

    const label = radios[1].querySelector('.actee-field-label__label') as HTMLElement;
    expect(label.textContent?.trim()).toBe('Option B');
  });

  it('should restore all radios when toggled back from readonly', async () => {
    host.readonly.set(true);
    await fixture.whenStable();

    host.readonly.set(false);
    await fixture.whenStable();

    const radios = fixture.nativeElement.querySelectorAll(
      'actee-radio',
    ) as NodeListOf<HTMLElement>;
    for (const radio of radios) {
      expect(radio.style.display).not.toBe('none');
      const radioInput = radio.querySelector('input[type="radio"]');
      expect(radioInput).toBeTruthy();
    }
  });

  it('should remove readonly class from container when toggled back', async () => {
    host.readonly.set(true);
    await fixture.whenStable();

    host.readonly.set(false);
    await fixture.whenStable();

    const group = fixture.nativeElement.querySelector('.actee-radio-group');
    expect(group.classList.contains('actee-radio-group--readonly')).toBe(false);
  });

  it('should disable all radios when form control is disabled', async () => {
    host.control.disable();
    await fixture.whenStable();

    const radios = fixture.nativeElement.querySelectorAll(
      'input[type="radio"]',
    ) as NodeListOf<HTMLInputElement>;
    expect(radios[0].disabled).toBe(true);
    expect(radios[1].disabled).toBe(true);
  });

  it('should not update value when clicking a disabled radio', async () => {
    host.control.disable();
    await fixture.whenStable();

    const radios = fixture.nativeElement.querySelectorAll(
      'input[type="radio"]',
    ) as NodeListOf<HTMLInputElement>;
    radios[1].click();
    await fixture.whenStable();

    expect(host.control.value).toBe('a');
  });
});
