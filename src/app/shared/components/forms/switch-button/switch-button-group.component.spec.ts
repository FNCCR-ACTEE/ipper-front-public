import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { getAllByRole, getByRoleOrFail, testProviders } from '@testing/ds-test-helpers';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { SwitchButtonGroupComponent } from '@shared/components/forms/switch-button/switch-button-group.component';
import { SwitchButtonComponent } from '@shared/components/forms/switch-button/switch-button.component';

@Component({
  template: `
    <actee-form-field>
      <actee-switch-button-group [readonly]="readonly()" [formControl]="control">
        <actee-switch-button [value]="'a'"><span>Option A</span></actee-switch-button>
        <actee-switch-button [value]="'b'"><span>Option B</span></actee-switch-button>
      </actee-switch-button-group>
    </actee-form-field>
  `,
  imports: [
    SwitchButtonGroupComponent,
    SwitchButtonComponent,
    FormFieldComponent,
    ReactiveFormsModule,
  ],
})
class TestHostComponent {
  control = new FormControl('a');
  readonly readonly = signal(false);
}

describe('SwitchButtonGroupComponent', () => {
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
    const group = fixture.nativeElement.querySelector('actee-switch-button-group');
    expect(group).toBeTruthy();
  });

  it('should have radiogroup role', () => {
    const group = getByRoleOrFail(fixture, 'radiogroup');
    expect(group).toBeTruthy();
  });

  it('should project 2 child switch-buttons', () => {
    const buttons = fixture.nativeElement.querySelectorAll('actee-switch-button');
    expect(buttons.length).toBe(2);
  });

  it('should mark matching button as active', () => {
    const buttons = fixture.nativeElement.querySelectorAll(
      'actee-switch-button',
    ) as NodeListOf<HTMLElement>;
    expect(buttons[0].classList.contains('actee-switch-button--active')).toBe(true);
    expect(buttons[1].classList.contains('actee-switch-button--active')).toBe(false);
  });

  it('should update active button when formControl changes', async () => {
    host.control.setValue('b');
    await fixture.whenStable();

    const buttons = fixture.nativeElement.querySelectorAll(
      'actee-switch-button',
    ) as NodeListOf<HTMLElement>;
    expect(buttons[0].classList.contains('actee-switch-button--active')).toBe(false);
    expect(buttons[1].classList.contains('actee-switch-button--active')).toBe(true);
  });

  it('should update formControl when a button is clicked', async () => {
    const buttons = fixture.nativeElement.querySelectorAll(
      'actee-switch-button',
    ) as NodeListOf<HTMLElement>;
    buttons[1].click();
    await fixture.whenStable();

    expect(host.control.value).toBe('b');
  });

  it('should display all buttons by default', () => {
    const buttons = fixture.nativeElement.querySelectorAll(
      'actee-switch-button',
    ) as NodeListOf<HTMLElement>;
    for (const button of buttons) {
      expect(button.style.display).not.toBe('none');
    }
  });

  it('should apply readonly class when readonly is true', async () => {
    host.readonly.set(true);
    await fixture.whenStable();

    const group = fixture.nativeElement.querySelector(
      'actee-switch-button-group',
    ) as HTMLElement;
    expect(group.classList.contains('actee-switch-button-group--readonly')).toBe(true);
  });

  it('should hide unchecked button in readonly mode', async () => {
    host.readonly.set(true);
    await fixture.whenStable();

    const buttons = fixture.nativeElement.querySelectorAll(
      'actee-switch-button',
    ) as NodeListOf<HTMLElement>;
    expect(buttons[0].style.display).not.toBe('none');
    expect(buttons[1].style.display).toBe('none');
  });

  it('should restore all buttons when toggled back from readonly', async () => {
    host.readonly.set(true);
    await fixture.whenStable();

    host.readonly.set(false);
    await fixture.whenStable();

    const buttons = fixture.nativeElement.querySelectorAll(
      'actee-switch-button',
    ) as NodeListOf<HTMLElement>;
    for (const button of buttons) {
      expect(button.style.display).not.toBe('none');
    }
  });

  it('should show correct button when value changes in readonly mode', async () => {
    host.readonly.set(true);
    host.control.setValue('b');
    await fixture.whenStable();

    const buttons = fixture.nativeElement.querySelectorAll(
      'actee-switch-button',
    ) as NodeListOf<HTMLElement>;
    expect(buttons[0].style.display).toBe('none');
    expect(buttons[1].style.display).not.toBe('none');
  });

  it('should disable all buttons when formControl is disabled', async () => {
    host.control.disable();
    await fixture.whenStable();

    const buttons = fixture.nativeElement.querySelectorAll(
      'actee-switch-button',
    ) as NodeListOf<HTMLElement>;
    expect(buttons[0].classList.contains('actee-switch-button--disabled')).toBe(true);
    expect(buttons[1].classList.contains('actee-switch-button--disabled')).toBe(true);
  });

  it('should not update value when clicking a disabled button', async () => {
    host.control.disable();
    await fixture.whenStable();

    const buttons = fixture.nativeElement.querySelectorAll(
      'actee-switch-button',
    ) as NodeListOf<HTMLElement>;
    buttons[1].click();
    await fixture.whenStable();

    expect(host.control.value).toBe('a');
  });

  it('should set aria-checked on the active button', () => {
    const radios = getAllByRole<HTMLElement>(fixture, 'radio');
    expect(radios[0].getAttribute('aria-checked')).toBe('true');
    expect(radios[1].getAttribute('aria-checked')).toBe('false');
  });

  it('should support keyboard navigation with Enter', async () => {
    const buttons = fixture.nativeElement.querySelectorAll(
      'actee-switch-button',
    ) as NodeListOf<HTMLElement>;
    buttons[1].dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
    );
    await fixture.whenStable();

    expect(host.control.value).toBe('b');
  });

  it('should support keyboard navigation with Space', async () => {
    const buttons = fixture.nativeElement.querySelectorAll(
      'actee-switch-button',
    ) as NodeListOf<HTMLElement>;
    buttons[1].dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    await fixture.whenStable();

    expect(host.control.value).toBe('b');
  });

  it('should remove readonly class from group when toggled back', async () => {
    host.readonly.set(true);
    await fixture.whenStable();

    host.readonly.set(false);
    await fixture.whenStable();

    const group = fixture.nativeElement.querySelector(
      'actee-switch-button-group',
    ) as HTMLElement;
    expect(group.classList.contains('actee-switch-button-group--readonly')).toBe(false);
  });
});
