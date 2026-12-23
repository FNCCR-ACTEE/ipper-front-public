import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'ipper-card',
  templateUrl: './card.component.html',
  styleUrl: './card.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CardComponent {}
