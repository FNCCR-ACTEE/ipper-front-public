import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'ipper-empty-container-icon',
  templateUrl: './empty-container-icon.component.html',
  styleUrl: './empty-container-icon.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyContainerIconComponent {}
