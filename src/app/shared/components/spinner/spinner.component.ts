import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type SpinnerSize = 'small' | 'medium' | 'large';

export type SpinnerTheme = 'light' | 'dark';
@Component({
  selector: 'actee-spinner',
  templateUrl: './spinner.component.html',
  styleUrl: './spinner.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpinnerComponent {
  readonly theme = input<SpinnerTheme>('light');
  readonly size = input<SpinnerSize>('small');

  readonly iconPath = computed(
    () => `./assets/svg/spinner-${this.size()}-${this.theme()}.svg`,
  );
}
