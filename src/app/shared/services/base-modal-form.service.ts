import { inject } from '@angular/core';
import { AbstractControl, FormGroup } from '@angular/forms';
import { Action, Store } from '@ngrx/store';

/**
 * Base service for modal forms that handles common form management patterns
 * Provides consistent structure for form creation, validation, and submission
 *
 * @template TForm - The form group type (must extend form controls structure)
 * @template TSubmitValue - The value type when submitting the form
 */
export abstract class BaseModalFormService<
  TForm extends { [K in keyof TForm]: AbstractControl<unknown, unknown> },
  TSubmitValue,
> {
  protected readonly _store = inject(Store);

  /**
   * The form group managed by this service
   * Must be implemented by derived classes
   */
  public abstract readonly form: FormGroup<TForm>;

  /**
   * Initialize the form with data (typically from store)
   * Override this method to implement specific initialization logic
   */
  public abstract init(): void;

  /**
   * Create the action to dispatch when submitting the form
   * Can be overridden by derived classes for standard NgRx action dispatch
   *
   * @param formValue - The validated form value
   * @returns The NgRx action to dispatch
   */
  protected createSubmitAction(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _formValue: TSubmitValue,
  ): Action {
    throw new Error(
      'createSubmitAction must be implemented or submit() must be overridden',
    );
  }

  /**
   * Validate and submit the form
   * Calls createSubmitAction if form is valid and dispatches the resulting action
   * Override this method for custom submission logic
   */
  public submit(): void {
    if (this.form.valid) {
      const action = this.createSubmitAction(this.form.value as TSubmitValue);
      this._store.dispatch(action);
    }
  }
}
