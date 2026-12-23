import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { DetailsCardComponent } from '@shared/components/details-card/details-card.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { UserGeneralInfo } from '@shared/models/user-details.model';

@Component({
  selector: 'ipper-user-general-info',
  imports: [IconComponent, DetailsCardComponent],
  templateUrl: './user-general-info.component.html',
  styleUrl: './user-general-info.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserGeneralInfoComponent {
  readonly user = input.required<UserGeneralInfo>();
  readonly subjectLabel = input('du membre');
}
