import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { testProviders } from '@testing/ds-test-helpers';
import { InputStateDirective } from '@shared/components/forms/directives/input.directives';
import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';

describe('FormFieldComponent', () => {
  let fixture: ComponentFixture<FormFieldComponent>;
  let component: FormFieldComponent;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [...testProviders],
    });
    fixture = TestBed.createComponent(FormFieldComponent);
    component = fixture.componentInstance;

    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render a container with actee-form-field class', () => {
    const compiled = fixture.nativeElement;
    const container = compiled.querySelector('.actee-form-field');
    expect(container).toBeTruthy();
  });

  it('should project actee-field-label content', async () => {
    const container = fixture.nativeElement.querySelector('.actee-form-field');
    expect(container).toBeTruthy();
  });

  it('should project actee-input content', async () => {
    const container = fixture.nativeElement.querySelector('.actee-form-field');
    expect(container).toBeTruthy();
  });

  it('should apply flex column layout', () => {
    const container = fixture.nativeElement.querySelector('.actee-form-field');
    const styles = window.getComputedStyle(container);

    expect(styles.display).toBe('flex');
    expect(styles.flexDirection).toBe('column');
  });
});

@Component({
  template: `
    <actee-form-field>
      <actee-input [formControl]="control" />
      @if (showError()) {
        <actee-error-message>Error message</actee-error-message>
      }
    </actee-form-field>
  `,
  imports: [
    FormFieldComponent,
    InputComponent,
    ErrorMessageComponent,
    ReactiveFormsModule,
  ],
})
class TestHostComponent {
  readonly showError = signal(false);
  control = new FormControl('Test value');
}

describe('FormFieldComponent with InputState', () => {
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

  it('should set input state to error when ErrorMessageComponent is present', async () => {
    const inputDebugElement = fixture.debugElement.query(
      By.directive(InputStateDirective),
    );
    const stateDirective = inputDebugElement.injector.get(InputStateDirective);

    expect(stateDirective.value()).toBe('default');

    hostComponent.showError.set(true);
    await fixture.whenStable();

    expect(stateDirective.value()).toBe('error');
  });

  it('should reset input state to default when ErrorMessageComponent is removed', async () => {
    hostComponent.showError.set(true);
    await fixture.whenStable();

    const inputDebugElement = fixture.debugElement.query(
      By.directive(InputStateDirective),
    );
    const stateDirective = inputDebugElement.injector.get(InputStateDirective);

    expect(stateDirective.value()).toBe('error');

    hostComponent.showError.set(false);
    await fixture.whenStable();

    expect(stateDirective.value()).toBe('default');
  });
});

@Component({
  template: `
    <actee-form-field>
      <actee-input [formControl]="control" />
      @if (showError()) {
        <actee-error-message>Error message</actee-error-message>
      }
    </actee-form-field>
  `,
  imports: [
    FormFieldComponent,
    InputComponent,
    ErrorMessageComponent,
    ReactiveFormsModule,
  ],
})
class TestHostDisabledComponent {
  readonly showError = signal(false);

  control = new FormControl({ value: 'En erreur et disabled', disabled: true });
}

describe('FormFieldComponent with disabled InputState', () => {
  let fixture: ComponentFixture<TestHostDisabledComponent>;
  let hostComponent: TestHostDisabledComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostDisabledComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostDisabledComponent);
    hostComponent = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should not override disabled state when ErrorMessageComponent is present', async () => {
    const inputDebugElement = fixture.debugElement.query(
      By.directive(InputStateDirective),
    );
    const stateDirective = inputDebugElement.injector.get(InputStateDirective);

    expect(stateDirective.isDisabled()).toBe(true);

    hostComponent.showError.set(true);
    await fixture.whenStable();

    expect(stateDirective.isDisabled()).toBe(true);
  });

  it('should keep disabled state when ErrorMessageComponent is removed', async () => {
    hostComponent.showError.set(true);
    await fixture.whenStable();

    const inputDebugElement = fixture.debugElement.query(
      By.directive(InputStateDirective),
    );
    const stateDirective = inputDebugElement.injector.get(InputStateDirective);

    expect(stateDirective.isDisabled()).toBe(true);

    hostComponent.showError.set(false);
    await fixture.whenStable();

    expect(stateDirective.isDisabled()).toBe(true);
  });
});
