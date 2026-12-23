import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
  TemplateRef,
} from '@angular/core';
import {
  AccordeonComponent,
  AccordeonContent,
  AccordeonHeader,
} from '@shared/components/accordeon/accordeon.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

@Component({
  selector: 'actee-form-accordeon',
  imports: [
    IconComponent,
    NgTemplateOutlet,
    AccordeonComponent,
    AccordeonHeader,
    AccordeonContent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './form-accordeon.component.html',
  styleUrls: ['./form-accordeon.component.less'],
})
export class FormAccordeonComponent<T> {
  readonly accordeonContent = input.required<TemplateRef<T>>();
  readonly context = input<T>();
  readonly title = input.required<string>();
  readonly isMandatory = input<boolean>(true);
  readonly isComplete = input<boolean>(false);
  readonly opened = model<boolean>(false);

  readonly color = computed(() => {
    const isComplete = this.isComplete();
    const isMandatory = this.isMandatory();
    if (!isMandatory) {
      return undefined;
    }
    return isComplete ? 'var(--stroke-success)' : 'var(--stroke-error)';
  });

  readonly backgroundColor = computed(() => {
    const isComplete = this.isComplete();
    const isMandatory = this.isMandatory();
    if (!isMandatory) {
      return 'var(--surface-background-empty)';
    }
    return isComplete ? 'var(--signal-success-95)' : 'var(--signal-error-95)';
  });
}
