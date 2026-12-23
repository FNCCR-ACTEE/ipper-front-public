import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { TunnelStep, TunnelStepState } from './tunnel-step.model';

interface TunnelStepItem {
  number: number;
  label: string;
  state: TunnelStepState;
  tooltipTitle: string | undefined;
  tooltipDescription: string;
  hasTooltip: boolean;
}

@Component({
  selector: 'ipper-tunnel-stepper',
  imports: [IconComponent, TooltipDirective],
  templateUrl: './tunnel-stepper.component.html',
  styleUrl: './tunnel-stepper.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TunnelStepperComponent {
  readonly steps = input.required<readonly TunnelStep[]>();
  readonly currentStep = input.required<number>();
  readonly stepSelected = output<number>();

  private readonly _isLabelHidden = signal(false);

  protected readonly items = computed<TunnelStepItem[]>(() => {
    const current = this.currentStep();
    const isLabelHidden = this._isLabelHidden();
    return this.steps().map((step, index) => {
      const number = index + 1;
      const state: TunnelStepState =
        number < current ? 'done' : number === current ? 'current' : 'todo';
      return {
        number,
        label: step.label,
        state,
        tooltipTitle: isLabelHidden ? step.label : step.tooltip?.title,
        tooltipDescription: step.tooltip?.description ?? '',
        hasTooltip: state !== 'current' && (isLabelHidden || !!step.tooltip),
      };
    });
  });

  protected measureLabel(label: HTMLElement): void {
    this._isLabelHidden.set(getComputedStyle(label).display === 'none');
  }

  protected selectStep(item: TunnelStepItem): void {
    if (item.state === 'done') {
      this.stepSelected.emit(item.number);
    }
  }
}
