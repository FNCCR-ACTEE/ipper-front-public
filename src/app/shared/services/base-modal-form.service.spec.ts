import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MockStore, provideMockStore } from '@ngrx/store/testing';
import { Action } from '@ngrx/store';
import { BaseModalFormService } from './base-modal-form.service';

// Mock form interface for testing
interface TestForm {
  name: FormControl<string | null>;
  email: FormControl<string | null>;
  age: FormControl<number | null>;
}

// Mock submit value interface
interface TestSubmitValue {
  name: string;
  email: string;
  age: number;
}

// Concrete implementation for testing
class TestModalFormService extends BaseModalFormService<TestForm, TestSubmitValue> {
  public readonly form = new FormGroup<TestForm>({
    name: new FormControl('', [Validators.required, Validators.minLength(2)]),
    email: new FormControl('', [Validators.required, Validators.email]),
    age: new FormControl(null, [
      Validators.required,
      Validators.min(0),
      Validators.max(120),
    ]),
  });

  private _createSubmitActionSpy = vi.fn();

  public init(): void {
    // Mock initialization - could populate form from store
    this.form.patchValue({
      name: 'Default Name',
      email: 'default@test.com',
      age: 25,
    });
  }

  protected override createSubmitAction(formValue: TestSubmitValue): Action {
    return this._createSubmitActionSpy(formValue);
  }

  // Expose spy for testing
  public get createSubmitActionSpy() {
    return this._createSubmitActionSpy;
  }

  // Reset spy for clean tests
  public resetSpy() {
    this._createSubmitActionSpy.mockClear();
  }
}

// Test service that throws error in createSubmitAction (to test default behavior)
class ErrorTestModalFormService extends BaseModalFormService<TestForm, TestSubmitValue> {
  public readonly form = new FormGroup<TestForm>({
    name: new FormControl('Test Name'),
    email: new FormControl('test@example.com'),
    age: new FormControl(30),
  });

  public init(): void {
    // Empty init for testing
  }
}

// Test service that overrides submit method
class CustomSubmitModalFormService extends BaseModalFormService<
  TestForm,
  TestSubmitValue
> {
  public readonly form = new FormGroup<TestForm>({
    name: new FormControl('Custom Test', [Validators.required]),
    email: new FormControl('custom@test.com', [Validators.required, Validators.email]),
    age: new FormControl(35, [Validators.required, Validators.min(0)]),
  });

  private _customSubmitSpy = vi.fn();

  public init(): void {
    this.form.patchValue({
      name: 'Custom Initialized',
      email: 'custom.init@test.com',
      age: 40,
    });
  }

  public override submit(): void {
    // Custom submission logic
    if (this.form.valid) {
      this._customSubmitSpy(this.form.value);
    } else {
      this._customSubmitSpy('invalid');
    }
  }

  public get customSubmitSpy() {
    return this._customSubmitSpy;
  }

  public resetSpy() {
    this._customSubmitSpy.mockClear();
  }
}

describe('BaseModalFormService', () => {
  let store: MockStore;
  let testService: TestModalFormService;
  let errorService: ErrorTestModalFormService;
  let customSubmitService: CustomSubmitModalFormService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideMockStore({}),
        TestModalFormService,
        ErrorTestModalFormService,
        CustomSubmitModalFormService,
      ],
    });

    store = TestBed.inject(MockStore);
    testService = TestBed.inject(TestModalFormService);
    errorService = TestBed.inject(ErrorTestModalFormService);
    customSubmitService = TestBed.inject(CustomSubmitModalFormService);

    // Reset spies before each test
    testService.resetSpy();
    customSubmitService.resetSpy();

    // Mock store dispatch
    vi.spyOn(store, 'dispatch');
  });

  describe('Service Creation and Abstract Implementation', () => {
    it('should create concrete implementation', () => {
      expect(testService).toBeTruthy();
      expect(testService.form).toBeTruthy();
    });

    // Helper type to expose the private _store property for testing
    type TestServiceWithStore = TestModalFormService & {
      _store: MockStore;
    };

    it('should inject Store dependency', () => {
      expect((testService as TestServiceWithStore)._store).toBe(store);
    });

    it('should have abstract form property implemented', () => {
      expect(testService.form).toBeInstanceOf(FormGroup);
      expect(testService.form.controls.name).toBeTruthy();
      expect(testService.form.controls.email).toBeTruthy();
      expect(testService.form.controls.age).toBeTruthy();
    });
  });

  describe('Form Initialization', () => {
    it('should initialize form with default values', () => {
      testService.init();

      expect(testService.form.value).toEqual({
        name: 'Default Name',
        email: 'default@test.com',
        age: 25,
      });
    });

    it('should allow custom initialization logic in derived classes', () => {
      customSubmitService.init();

      expect(customSubmitService.form.value).toEqual({
        name: 'Custom Initialized',
        email: 'custom.init@test.com',
        age: 40,
      });
    });

    it('should support empty initialization', () => {
      errorService.init();
      // Should not throw error even with empty init
      expect(errorService.form.value).toEqual({
        name: 'Test Name',
        email: 'test@example.com',
        age: 30,
      });
    });
  });

  describe('Form Validation', () => {
    beforeEach(() => {
      testService.init();
    });

    it('should validate required fields', () => {
      testService.form.patchValue({ name: '', email: '', age: null });

      expect(testService.form.valid).toBe(false);
      expect(testService.form.controls.name.hasError('required')).toBe(true);
      expect(testService.form.controls.email.hasError('required')).toBe(true);
      expect(testService.form.controls.age.hasError('required')).toBe(true);
    });

    it('should validate email format', () => {
      testService.form.patchValue({ email: 'invalid-email' });

      expect(testService.form.controls.email.hasError('email')).toBe(true);
      expect(testService.form.valid).toBe(false);
    });

    it('should validate minimum length', () => {
      testService.form.patchValue({ name: 'a' });

      expect(testService.form.controls.name.hasError('minlength')).toBe(true);
    });

    it('should validate age range', () => {
      testService.form.patchValue({ age: -1 });
      expect(testService.form.controls.age.hasError('min')).toBe(true);

      testService.form.patchValue({ age: 150 });
      expect(testService.form.controls.age.hasError('max')).toBe(true);
    });

    it('should pass validation with correct values', () => {
      testService.form.patchValue({
        name: 'Valid Name',
        email: 'valid@email.com',
        age: 30,
      });

      expect(testService.form.valid).toBe(true);
    });
  });

  describe('Submit Functionality', () => {
    beforeEach(() => {
      testService.init();
    });

    it('should submit valid form and dispatch action', () => {
      const mockAction: Action = { type: 'TEST_SUBMIT' };
      testService.createSubmitActionSpy.mockReturnValue(mockAction);

      const formValue = {
        name: 'Test User',
        email: 'test@user.com',
        age: 28,
      };

      testService.form.patchValue(formValue);
      expect(testService.form.valid).toBe(true);

      testService.submit();

      expect(testService.createSubmitActionSpy).toHaveBeenCalledWith(formValue);
      expect(store.dispatch).toHaveBeenCalledWith(mockAction);
    });

    it('should not submit invalid form', () => {
      testService.form.patchValue({
        name: '', // Invalid - required
        email: 'invalid-email', // Invalid - format
        age: null, // Invalid - required
      });

      expect(testService.form.valid).toBe(false);

      testService.submit();

      expect(testService.createSubmitActionSpy).not.toHaveBeenCalled();
      expect(store.dispatch).not.toHaveBeenCalled();
    });

    it('should handle partial validation errors', () => {
      testService.form.patchValue({
        name: 'Valid Name',
        email: 'valid@email.com',
        age: -5, // Invalid age
      });

      expect(testService.form.valid).toBe(false);

      testService.submit();

      expect(testService.createSubmitActionSpy).not.toHaveBeenCalled();
      expect(store.dispatch).not.toHaveBeenCalled();
    });

    it('should call createSubmitAction with form value as parameter', () => {
      const mockAction: Action = { type: 'DETAILED_TEST' };
      testService.createSubmitActionSpy.mockReturnValue(mockAction);

      const expectedFormValue = {
        name: 'Detailed Test',
        email: 'detailed@test.com',
        age: 42,
      };

      testService.form.patchValue(expectedFormValue);
      testService.submit();

      expect(testService.createSubmitActionSpy).toHaveBeenCalledTimes(1);

      expect(testService.createSubmitActionSpy).toHaveBeenCalledWith(expectedFormValue);
    });
  });

  describe('Default createSubmitAction Implementation', () => {
    it('should throw error when not implemented in derived class', () => {
      errorService.form.patchValue({
        name: 'Test',
        email: 'test@test.com',
        age: 25,
      });

      expect(() => errorService.submit()).toThrowError(
        'createSubmitAction must be implemented or submit() must be overridden',
      );
    });
  });

  describe('Custom Submit Override', () => {
    it('should allow overriding submit method in derived classes', () => {
      customSubmitService.form.patchValue({
        name: 'Override Test',
        email: 'override@test.com',
        age: 33,
      });

      customSubmitService.submit();

      expect(customSubmitService.customSubmitSpy).toHaveBeenCalledWith({
        name: 'Override Test',
        email: 'override@test.com',
        age: 33,
      });
    });

    it('should handle invalid form in custom submit', () => {
      customSubmitService.form.patchValue({
        name: '',
        email: 'invalid-email',
        age: null,
      });

      customSubmitService.submit();

      expect(customSubmitService.customSubmitSpy).toHaveBeenCalledWith('invalid');
    });
  });

  describe('Type Safety and Generics', () => {
    it('should maintain type safety for form controls', () => {
      const nameControl = testService.form.controls.name;
      const emailControl = testService.form.controls.email;
      const ageControl = testService.form.controls.age;

      expect(nameControl).toBeInstanceOf(FormControl);
      expect(emailControl).toBeInstanceOf(FormControl);
      expect(ageControl).toBeInstanceOf(FormControl);

      // Type checking - should not cause TypeScript errors
      nameControl.setValue('string value');
      emailControl.setValue('email@test.com');
      ageControl.setValue(25);
    });

    it('should provide typed form values', () => {
      testService.form.patchValue({
        name: 'Typed Test',
        email: 'typed@test.com',
        age: 35,
      });

      const formValue = testService.form.value;

      // These should be properly typed
      expect(typeof formValue.name).toBe('string');
      expect(typeof formValue.email).toBe('string');
      expect(typeof formValue.age).toBe('number');
    });
  });

  describe('Error Scenarios', () => {
    it('should handle null/undefined form values gracefully', () => {
      const mockAction: Action = { type: 'NULL_TEST' };
      testService.createSubmitActionSpy.mockReturnValue(mockAction);

      testService.form.patchValue({
        name: null,
        email: null,
        age: null,
      });

      // Form should be invalid due to required validators
      expect(testService.form.valid).toBe(false);

      testService.submit();

      // Should not submit due to validation
      expect(testService.createSubmitActionSpy).not.toHaveBeenCalled();
    });

    it('should handle exception in createSubmitAction', () => {
      testService.createSubmitActionSpy.mockImplementation(() => {
        throw new Error('Action creation failed');
      });

      testService.form.patchValue({
        name: 'Error Test',
        email: 'error@test.com',
        age: 30,
      });

      expect(() => testService.submit()).toThrowError('Action creation failed');
    });
  });

  describe('Form State Management', () => {
    it('should track form dirty state', () => {
      testService.init();
      expect(testService.form.dirty).toBe(false);

      testService.form.patchValue({ name: 'Changed Name' });
      testService.form.markAsDirty(); // Explicitly mark as dirty since patchValue doesn't always trigger it
      expect(testService.form.dirty).toBe(true);
    });

    it('should track form touched state', () => {
      testService.init();
      expect(testService.form.touched).toBe(false);

      testService.form.controls.name.markAsTouched();
      expect(testService.form.touched).toBe(true);
    });

    it('should reset form state', () => {
      testService.init();
      testService.form.patchValue({ name: 'Modified' });
      testService.form.markAsDirty();

      testService.form.reset();

      expect(testService.form.dirty).toBe(false);
      expect(testService.form.value.name).toBeNull();
    });
  });
});
