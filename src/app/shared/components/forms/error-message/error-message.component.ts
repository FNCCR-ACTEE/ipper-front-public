import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type ErrorSize = 'small' | 'medium';

@Component({
  selector: 'actee-error-message',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './error-message.component.html',
  styleUrls: ['./error-message.component.less'],
})
export class ErrorMessageComponent {
  readonly size = input<ErrorSize>('small');
}
