import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IconName } from '@shared/components/icons/icon/icon-names';

@Component({
  selector: 'actee-icon',
  templateUrl: './icon.component.html',
  styleUrl: './icon.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'icon',
    '[class]': 'name()',
    role: 'img',
  },
})
export class IconComponent {
  readonly name = input.required<IconName>();
}
