import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  ViewEncapsulation,
} from '@angular/core';

import {
  ButtonColor,
  ButtonSize,
  ButtonVariant,
} from '@shared/components/buttons/button/button.component';

export type ButtonType = 'button' | 'submit' | 'reset';

/**
 * Button directive (Figma: Button)
 *
 * Applied as an attribute on a native `<button>` or `<a>` element to style it as a
 * design-system button. Reuses all variants/styles of `<actee-button>` via the shared
 * `button-shared.less`. Content (label, icons) is provided through content projection.
 *
 * This is the modern replacement for the deprecated `ButtonComponent` (`<actee-button>`).
 *
 * @example
 * ```html
 * <button acteeButton variant="primary">Modifier ou vérifier</button>
 *
 * <button acteeButton variant="secondary">
 *   <actee-icon name="edit" />
 *   Avec icône
 * </button>
 *
 * <a href="/dashboard" acteeButton variant="tertiary" color="contrast">Dashboard</a>
 *
 * <button acteeButton iconOnly aria-label="Fermer">
 *   <actee-icon name="close" />
 * </button>
 * ```
 */
@Component({
  selector: 'button[acteeButton], a[acteeButton]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': 'hostClass()',
    '[attr.type]': 'type()',
    '[attr.disabled]': 'disabled() || loading() || null',
    '[attr.aria-disabled]': 'disabled() || loading() || null',
    '[attr.aria-busy]': 'loading() || null',
    '(click)': 'handleClick($event)',
  },
  template: '<ng-content/>',
  styleUrls: ['./button.directive.less'],
})
export class ButtonDirective {
  private readonly el = inject(ElementRef);

  readonly variant = input<ButtonVariant>('primary');
  readonly size = input<ButtonSize>('medium');
  readonly color = input<ButtonColor>('default');
  readonly type = input<ButtonType>('button');

  readonly disabled = input(false, { transform: booleanAttribute });
  readonly iconOnly = input(false, { transform: booleanAttribute });
  readonly active = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });

  protected readonly hostClass = computed(() => {
    const baseClass = 'actee-button';
    const variantClass = `actee-button--${this.variant()}`;
    const sizeClass = `actee-button--${this.size()}`;
    const colorClass = this.color() !== 'default' ? `actee-button--${this.color()}` : '';
    const activeClass = this.active() ? 'actee-button--active' : '';
    const loadingClass = this.loading() ? 'actee-button--loading' : '';
    const iconOnlyClass = this.iconOnly() ? 'actee-button--icon-only' : '';

    return `${baseClass} ${variantClass} ${sizeClass} ${colorClass} ${activeClass} ${loadingClass} ${iconOnlyClass}`.trim();
  });

  // `<a>` has no native `disabled`, so guard activation/navigation manually.
  protected handleClick(event: Event): void {
    if ((this.disabled() || this.loading()) && this.el.nativeElement.tagName === 'A') {
      event.preventDefault();
    }
  }
}
