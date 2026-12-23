import { ChangeDetectionStrategy, Component } from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

@Component({
  selector: 'ipper-consentements-pdl-empty-state',
  imports: [IconComponent],
  templateUrl: './consentements-pdl-empty-state.component.html',
  styleUrl: './consentements-pdl-empty-state.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsentementsPdlEmptyStateComponent {}
