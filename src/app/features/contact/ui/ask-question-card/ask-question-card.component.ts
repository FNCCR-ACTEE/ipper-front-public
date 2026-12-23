import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
} from '@angular/core';
import { ContactLinkComponent } from '../contact-link/contact-link.component';

@Component({
  selector: 'ipper-ask-question-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ContactLinkComponent],
  templateUrl: './ask-question-card.component.html',
  styleUrl: './ask-question-card.component.less',
  host: {
    '[class.minimized]': 'minimized()',
  },
})
export class AskQuestionCardComponent {
  public readonly minimized = input(false, { transform: booleanAttribute });
}
