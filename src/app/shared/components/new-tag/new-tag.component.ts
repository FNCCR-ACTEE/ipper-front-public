import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';

@Component({
  selector: 'ipper-new-tag',
  imports: [BadgeComponent],
  templateUrl: './new-tag.component.html',
  styleUrl: './new-tag.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewTagComponent {}
