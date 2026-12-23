import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
  ViewEncapsulation,
} from '@angular/core';

@Component({
  selector: 'ipper-details-card',
  templateUrl: './details-card.component.html',
  styleUrl: './details-card.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class DetailsCardComponent {
  isEditMode = input(false, { transform: booleanAttribute });
}
