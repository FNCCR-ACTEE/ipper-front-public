import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  inject,
  input,
} from '@angular/core';

import {
  SWITCH_BUTTON,
  SWITCH_BUTTON_GROUP,
  type SwitchButtonGroup,
} from '@shared/components/forms/switch-button/switch-button-group.token';

@Component({
  selector: 'actee-switch-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: SWITCH_BUTTON,
      useExisting: forwardRef(() => SwitchButtonComponent),
    },
  ],
  templateUrl: './switch-button.component.html',
  styleUrls: ['./switch-button.component.less'],
  host: {
    role: 'radio',
    '[class.actee-switch-button--active]': 'isChecked()',
    '[class.actee-switch-button--inactive]': '!isChecked()',
    '[class.actee-switch-button--disabled]': 'isDisabled()',
    '[class.actee-switch-button--readonly]': 'isReadonly()',
    '[attr.aria-checked]': 'isChecked()',
    '[attr.aria-disabled]': 'isDisabled() || null',
    '[attr.tabindex]': 'isDisabled() || isReadonly() ? -1 : 0',
    '[style.display]': 'isHidden() ? "none" : null',
    '(click)': 'handleClick()',
    '(keydown.space)': 'handleKeydown($event)',
    '(keydown.enter)': 'handleKeydown($event)',
  },
})
export class SwitchButtonComponent<T = unknown> {
  readonly value = input.required<T>();
  readonly disabled = input<boolean>(false);

  private readonly group = inject(SWITCH_BUTTON_GROUP, {
    optional: true,
  }) as SwitchButtonGroup<T> | null;

  readonly isChecked = computed(() =>
    this.group ? this.group.value() === this.value() : false,
  );

  readonly isDisabled = computed(
    () => (this.group?.isDisabled() ?? false) || this.disabled(),
  );

  readonly isReadonly = computed(() => this.group?.readonly() ?? false);

  protected readonly isHidden = computed(() => this.isReadonly() && !this.isChecked());

  constructor() {
    if (typeof ngDevMode === 'undefined' || ngDevMode) {
      if (!this.group) {
        console.warn(
          "[actee-switch-button] doit être placé à l'intérieur d'un <actee-switch-button-group>.",
        );
      }
    }
  }

  protected handleClick(): void {
    if (this.isDisabled() || this.isReadonly() || this.isChecked()) {
      return;
    }
    this.group?.select(this.value());
  }

  protected handleKeydown(event: Event): void {
    if (this.isDisabled() || this.isReadonly()) {
      return;
    }
    event.preventDefault();
    this.handleClick();
  }
}
