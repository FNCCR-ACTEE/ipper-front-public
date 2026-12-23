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
import { EllipsisTooltipDirective } from '@shared/directives/ellipsis-tooltip.directive';

export type LinkVariant = 'primary' | 'secondary' | 'tertiary';

/**
 * Link directive component (Figma: ButtonLink)
 *
 * Applied as an attribute on a native `<a>` element to style it as a design-system link.
 * Navigation is handled by the `href` attribute of the host element.
 *
 * @example
 * ```html
 * <a href="/dashboard" acteeLink>Dashboard</a>
 * <a href="/settings" acteeLink variant="secondary">Settings</a>
 * <a href="/docs" acteeLink disabled>Disabled link</a>
 * ```
 */
@Component({
  selector: 'a[acteeLink], button[acteeLink]',
  templateUrl: './link.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // None required: projected content carries the parent's _ngcontent attribute,
  // not this component's, so Emulated encapsulation would silently drop all child rules.
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': 'hostClass()',
    '[attr.aria-disabled]': 'disabled() || null',
    '[attr.disabled]': 'disabled() || null',
    '(click)': 'handleClick($event)',
  },
  styleUrls: ['./link.component.less'],
  imports: [EllipsisTooltipDirective],
})
export class LinkComponent {
  private readonly el = inject(ElementRef);

  readonly variant = input<LinkVariant>('primary');
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly hostClass = computed(() => {
    return `actee-link actee-link--${this.variant()}`;
  });

  // The handleClick is necessary to handle disable state of the link because it is not a native behaviour.
  protected handleClick(event: Event): void {
    if (this.disabled() && this.el.nativeElement.tagName === 'A') {
      event.preventDefault();
    }
  }
}
