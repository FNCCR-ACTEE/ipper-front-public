import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  model,
} from '@angular/core';
import { RadioGroupComponent } from '@shared/components/forms/radio/radio-group.component';

@Component({
  selector: 'actee-radio',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './radio.component.html',
  styleUrls: ['./radio.component.less'],
  host: {
    '[style.display]': 'isHidden() ? "none" : null',
  },
})
export class RadioComponent<T> {
  readonly value = input.required<T>();
  readonly checked = model(false);
  readonly disabled = model(false);
  readonly name = input<string>('');

  private readonly group = inject(RadioGroupComponent, { optional: true });

  readonly isChecked = computed(() =>
    this.group ? this.group.value() === this.value() : this.checked(),
  );

  readonly isDisabled = computed(() =>
    this.group ? this.group.disabled() : this.disabled(),
  );

  readonly isReadonly = computed(() => this.group?.readonly() ?? false);

  protected readonly isHidden = computed(() => this.isReadonly() && !this.isChecked());

  constructor() {
    if (typeof ngDevMode === 'undefined' || ngDevMode) {
      if (!this.group) {
        console.warn(
          "actee-radio: <actee-radio> doit être placé à l'intérieur d'un <actee-radio-group>.",
        );
      }
    }
  }

  protected handleClick(): void {
    if (this.isDisabled() || this.isChecked()) {
      return;
    }
    this.group?.select(this.value());
  }

  protected handleKeydown(event: Event): void {
    if (this.isDisabled()) {
      return;
    }
    event.preventDefault();
    this.handleClick();
  }
}
