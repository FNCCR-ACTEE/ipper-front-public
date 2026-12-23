import { NgOptimizedImage } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { HaloTheme } from '@shared/types/halo-theme.types';

@Component({
  selector: 'ipper-empty-state',
  imports: [NgOptimizedImage],
  templateUrl: './empty-state.component.html',
  styleUrl: './empty-state.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'themeClass()',
  },
})
export class EmptyStateComponent {
  readonly image = input.required<string>();
  readonly canWrite = input(false, { transform: booleanAttribute });
  readonly theme = input<HaloTheme>('pdl');

  protected readonly themeClass = computed(() => `empty-state--${this.theme()}`);
}
