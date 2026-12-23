import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

@Component({
  selector: 'actee-chip',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './chip.component.html',
  styleUrls: ['./chip.component.less'],
  host: {
    role: 'listitem',
    '[tabindex]': 'focusable() ? 0 : -1',
    '[class]': 'computedClasses()',
    '[attr.aria-disabled]': 'disabled() || null',
  },
})
export class ChipComponent {
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly removable = input(true, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly focusable = input(false, { transform: booleanAttribute });
  readonly label = input<string>('');

  readonly removed = output<void>();

  readonly computedClasses = computed(() => {
    const classes = ['actee-chip'];

    if (this.disabled()) {
      classes.push('actee-chip--disabled');
    }

    if (this.readonly()) {
      classes.push('actee-chip--readonly');
    }

    if (this.invalid()) {
      classes.push('actee-chip--invalid');
    }

    return classes.join(' ');
  });

  readonly showRemoveButton = computed(() => {
    return this.removable() && !this.disabled() && !this.readonly();
  });

  onRemove(event: Event): void {
    event.stopPropagation();
    if (!this.disabled() && !this.readonly()) {
      this.removed.emit();
    }
  }
}
