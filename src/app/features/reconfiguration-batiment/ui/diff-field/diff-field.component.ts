import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
} from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

@Component({
  selector: 'ipper-diff-field',
  templateUrl: './diff-field.component.html',
  styleUrl: './diff-field.component.less',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.modified]': 'modified()',
  },
})
export class DiffFieldComponent {
  public readonly label = input.required<string>();
  public readonly modified = input(false, { transform: booleanAttribute });
}
