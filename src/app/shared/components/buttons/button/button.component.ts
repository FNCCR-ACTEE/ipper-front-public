import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';

import { IconName } from '@shared/components/icons/icon/icon-names';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary';
export type ButtonSize = 'small' | 'medium';
export type ButtonColor = 'default' | 'contrast' | 'colored';

/**
 * Composant bouton réutilisable avec support de multiples variantes.
 * Utilise les signals Angular pour une gestion d'état optimale.
 * Suit les design tokens du système de design ACTEE.
 *
 * @deprecated Use `<button acteeButton>` (`ButtonDirective`) instead.
 * `ButtonComponent` will be removed in a future major version.
 *
 * @example
 * ```html
 * <actee-button variant="primary" size="medium" label="Modifier ou vérifier">
 * </actee-button>
 *
 * <actee-button variant="secondary" [startIcon]="iconSrc" label="Avec icône">
 * </actee-button>
 *
 * <actee-button variant="tertiary" size="small" color="contrast" label="Contrast mode">
 * </actee-button>
 * ```
 */
@Component({
  selector: 'actee-button',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'computedWrapperClasses()',
  },
  templateUrl: './button.component.html',
  styleUrls: ['./button.component.less'],
})
export class ButtonComponent {
  readonly variant = input<ButtonVariant>('primary');
  readonly size = input<ButtonSize>('medium');
  readonly color = input<ButtonColor>('default');
  readonly submit = input(false, { transform: booleanAttribute });
  /**
   * @deprecated Use content-projection instead
   */
  readonly label = input<string>('');
  /**
   * @deprecated Use content-projection instead
   */
  readonly startIcon = input<IconName>();
  /**
   * @deprecated Use content-projection insteal
   */
  readonly endIcon = input<IconName>();

  readonly disabled = input<boolean>(false);
  readonly iconOnly = input(false, { transform: booleanAttribute });
  readonly active = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string>();

  readonly clicked = output<void>();

  readonly computedWrapperClasses = computed(() => {
    return 'actee-button-wrapper';
  });
  readonly computedButtonClasses = computed(() => {
    const baseClass = 'actee-button';
    const variantClass = `actee-button--${this.variant()}`;
    const sizeClass = `actee-button--${this.size()}`;
    const colorClass = this.color() !== 'default' ? `actee-button--${this.color()}` : '';
    const activeClass = this.active() ? 'actee-button--active' : '';
    const loadingClass = this.loading() ? 'actee-button--loading' : '';
    const iconOnlyClass = this.iconOnly() ? 'actee-button--icon-only' : '';

    return `${baseClass} ${variantClass} ${sizeClass} ${colorClass} ${activeClass} ${loadingClass} ${iconOnlyClass}`.trim();
  });

  /**
   * Gère le clic sur le bouton.
   */
  protected handleClick(): void {
    if (!this.disabled()) {
      this.clicked.emit();
    }
  }
}
