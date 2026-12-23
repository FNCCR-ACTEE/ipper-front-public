import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
} from '@angular/core';
import { TunnelLayoutService } from '@core/services/tunnel-layout.service';
import { HaloTheme } from '@shared/types/halo-theme.types';

export type TunnelModalTheme = HaloTheme;

@Component({
  selector: 'ipper-tunnel-modal',
  templateUrl: './tunnel-modal.component.html',
  styleUrl: './tunnel-modal.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'themeClass()',
  },
})
export class TunnelModalComponent {
  private readonly _tunnelLayout = inject(TunnelLayoutService);

  readonly theme = input.required<TunnelModalTheme>();
  readonly fullWidthContent = input(false, { transform: booleanAttribute });

  protected readonly themeClass = computed(() => {
    const classes = [`tunnel-modal--${this.theme()}`];
    if (this.fullWidthContent()) {
      classes.push('tunnel-modal--full-width-content');
    }
    return classes.join(' ');
  });

  constructor() {
    this._tunnelLayout.register();
    inject(DestroyRef).onDestroy(() => this._tunnelLayout.unregister());
  }
}
