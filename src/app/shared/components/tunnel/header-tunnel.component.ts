import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  Signal,
} from '@angular/core';
import { TunnelLayoutService } from '@core/services/tunnel-layout.service';

@Component({
  selector: 'ipper-header-tunnel',
  imports: [],
  templateUrl: './header-tunnel.component.html',
  styleUrl: './header-tunnel.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderTunnelComponent {
  private readonly _tunnelLayout = inject(TunnelLayoutService);

  readonly currentStep = input<number>(1);
  readonly totalSteps = input<number>(1);
  readonly showStepperBar = input<boolean>(true);
  public stepWidth: Signal<string> = computed(() => {
    if (this.totalSteps() === 0) {
      return `100%`;
    }
    return `${(100 * this.currentStep()) / this.totalSteps()}%`;
  });

  constructor() {
    this._tunnelLayout.register();
    inject(DestroyRef).onDestroy(() => this._tunnelLayout.unregister());
  }
}
