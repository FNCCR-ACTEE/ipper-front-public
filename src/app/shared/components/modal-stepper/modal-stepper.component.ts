import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
} from '@angular/core';

@Component({
  selector: 'actee-modal-stepper',

  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './modal-stepper.component.html',
  styleUrls: ['./modal-stepper.component.less'],
})
export class ModalStepperComponent {
  readonly currentStep = model.required<number>();
  readonly totalSteps = input.required<number>();

  protected readonly steps = computed(() => {
    return Array.from({ length: this.totalSteps() }, (_, i) => i + 1);
  });

  protected readonly stepLabel = computed(() => {
    return `Étape ${this.currentStep()} sur ${this.totalSteps()}`;
  });

  protected handleStepClick(step: number): void {
    if (step !== this.currentStep()) {
      this.currentStep.set(step);
    }
  }

  protected isActive(step: number): boolean {
    return step === this.currentStep();
  }
}
