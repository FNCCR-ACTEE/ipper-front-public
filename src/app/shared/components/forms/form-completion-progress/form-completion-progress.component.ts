import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type FormCompletionState = 'mandatory' | 'complete' | 'optional';

@Component({
  selector: 'actee-form-completion-progress',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './form-completion-progress.component.html',
  styleUrls: ['./form-completion-progress.component.less'],
})
export class FormCompletionProgressComponent {
  readonly completedValue = input.required<number>();
  readonly totalValue = input.required<number>();
  readonly state = input<FormCompletionState>('mandatory');

  readonly progressPercentage = computed(() => {
    const totalValue = this.totalValue();
    const completedValue = this.completedValue();

    if (totalValue === 0) return 0;
    return Math.min(100, (completedValue / totalValue) * 100);
  });
}
