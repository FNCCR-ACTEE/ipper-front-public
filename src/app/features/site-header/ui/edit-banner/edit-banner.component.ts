import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { SaveState } from '@features/site-table/edit/site-table-edit.model';
import { SaveStateIndicatorComponent } from '../save-state-indicator/save-state-indicator.component';

@Component({
  selector: 'ipper-edit-banner',
  imports: [IconComponent, InfoboxComponent, SaveStateIndicatorComponent],
  templateUrl: './edit-banner.component.html',
  styleUrl: './edit-banner.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditBannerComponent {
  public readonly saveState = input<SaveState>('idle');
  public readonly minutesSinceLastSave = input<number | null>(null);
}
