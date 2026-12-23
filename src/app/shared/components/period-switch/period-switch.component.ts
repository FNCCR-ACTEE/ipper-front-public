import {
  booleanAttribute,
  ChangeDetectionStrategy,
  computed,
  Component,
  input,
  model,
} from '@angular/core';
import { SwitchDirective } from '@shared/components/forms/switch/switch.directive';
import { PERIOD_VIEW, PeriodView } from './period-switch.model';

let nextPeriodSwitchId = 0;

@Component({
  selector: 'ipper-period-switch',
  imports: [SwitchDirective],
  templateUrl: './period-switch.component.html',
  styleUrl: './period-switch.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PeriodSwitchComponent {
  public readonly view = model.required<PeriodView>();
  public readonly monthlyDisabled = input(false, { transform: booleanAttribute });
  public readonly monthlyDisabledHint = input('');

  protected readonly PERIOD_VIEW = PERIOD_VIEW;
  protected readonly showHint = computed(
    () => this.monthlyDisabled() && !!this.monthlyDisabledHint(),
  );
  protected readonly name = `ipper-period-switch-${nextPeriodSwitchId++}`;
  protected readonly hintId = `${this.name}-hint`;

  protected select(view: PeriodView): void {
    this.view.set(view);
  }
}
