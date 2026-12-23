import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';

import { IconComponent } from '@shared/components/icons/icon/icon.component';

export type DropoverItemVariant = 'default' | 'favorite';

/**
 * @deprecated Use the ListboxItem instead
 */
@Component({
  selector: 'actee-dropover-item',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dropover-item.component.html',
  styleUrls: ['./dropover-item.component.less'],
})
export class DropoverItemComponent {
  readonly variant = input<DropoverItemVariant>('default');
  readonly separator = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly danger = input(false, { transform: booleanAttribute });
  readonly selected = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string>();

  readonly clicked = output<void>();

  protected handleClick(): void {
    if (!this.disabled()) {
      this.clicked.emit();
    }
  }
}
