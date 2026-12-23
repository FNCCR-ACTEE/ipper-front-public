import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { cssClasses } from '@shared/tools/css-classes.utils';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

@Component({
  selector: 'actee-drawer-top-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'hostClasses()',
  },
  imports: [IconComponent, ButtonComponent],
  templateUrl: './drawer-top-bar.component.html',
  styleUrls: ['./drawer-top-bar.component.less'],
})
export class DrawerTopBarComponent {
  readonly color = input<'light' | 'dark'>('dark');
  readonly showCloseButton = input<boolean>(true);
  readonly closeClick = output<void>();

  readonly hostClasses = computed(() =>
    cssClasses('actee-drawer-top-bar', {
      color: this.color(),
    }),
  );
}
