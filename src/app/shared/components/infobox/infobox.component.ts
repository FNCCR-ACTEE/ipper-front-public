import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  ViewEncapsulation,
} from '@angular/core';
import { cssClasses } from '@shared/tools/css-classes.utils';

export const INFOBOX_TYPE_VALUES = [
  'information',
  'warning',
  'alert',
  'success',
  'neutral',
] as const;
export type InfoboxType = (typeof INFOBOX_TYPE_VALUES)[number];

@Component({
  selector: 'actee-infobox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': 'hostClass()',
  },
  templateUrl: './infobox.component.html',
  styleUrls: ['./infobox.component.less'],
})
export class InfoboxComponent {
  readonly type = input<InfoboxType>('information');

  protected readonly hostClass = computed(() =>
    cssClasses('actee-infobox', {
      type: this.type(),
    }),
  );
}
