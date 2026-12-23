import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';

@Component({
  selector: 'actee-button-card',

  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.disabled]': 'disabled()',
    '[class.active]': 'active()',
  },
  templateUrl: './button-card.component.html',
  styleUrl: './button-card.component.less',
})
export class ButtonCardComponent {
  readonly disabled = input<boolean>(false);
  readonly active = input<boolean>(false);
  readonly ariaLabel = input<string | undefined>();
  readonly size = input<'big' | undefined>(undefined);
  readonly topAligned = input(false, { transform: booleanAttribute });
  readonly clicked = output<void>();

  protected handleClick(): void {
    if (!this.disabled()) {
      this.clicked.emit();
    }
  }
}
