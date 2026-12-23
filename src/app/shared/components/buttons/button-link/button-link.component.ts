import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';

export type ButtonLinkVariant = 'primary' | 'secondary' | 'tertiary';

@Component({
  selector: 'actee-button-link',

  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'actee-button-link-wrapper',
  },
  templateUrl: './button-link.component.html',
  styleUrls: ['./button-link.component.less'],
})
/**
 * @deprecated Use `<a acteeLink>` (LinkComponent) instead.
 * ButtonLinkComponent will be removed in a future major version.
 */
export class ButtonLinkComponent {
  readonly variant = input<ButtonLinkVariant>('primary');
  readonly disabled = input<boolean>(false);
  readonly ariaLabel = input<string>();

  readonly clicked = output<void>();

  protected readonly buttonLinkClasses = computed(() => {
    const baseClass = 'actee-button-link';
    const variantClass = `actee-button-link--${this.variant()}`;

    return `${baseClass} ${variantClass}`;
  });

  /**
   * Gère le clic sur le bouton-lien.
   */
  protected handleClick(): void {
    if (!this.disabled()) {
      this.clicked.emit();
    }
  }
}
