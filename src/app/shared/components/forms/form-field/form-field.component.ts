import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  effect,
} from '@angular/core';

import { InputStateDirective } from '@shared/components/forms/directives/input.directives';
import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';

@Component({
  selector: 'actee-form-field',

  templateUrl: './form-field.component.html',
  styleUrls: ['./form-field.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormFieldComponent {
  readonly labelId = computed(() => this._label()?.labelId());

  private readonly _label = contentChild(FieldLabelComponent);
  private readonly _inputStateDirective = contentChild(InputStateDirective, {
    descendants: true,
  });
  private readonly _errorMessage = contentChild(ErrorMessageComponent, {
    descendants: true,
  });

  constructor() {
    effect(() => {
      const state = this._inputStateDirective();
      if (state) {
        const hasError = !!this._errorMessage();
        state.value.set(hasError ? 'error' : 'default');
      }
    });
  }
}
