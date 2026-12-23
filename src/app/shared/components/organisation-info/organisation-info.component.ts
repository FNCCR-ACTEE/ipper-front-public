import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { DetailsCardComponent } from '@shared/components/details-card/details-card.component';
import { OrganisationInfo } from '@shared/models/user-details.model';
import { SiretPipe } from '@shared/pipes/siret.pipe';

@Component({
  selector: 'ipper-organisation-info',
  imports: [IconComponent, DetailsCardComponent, BadgeComponent, SiretPipe],
  templateUrl: './organisation-info.component.html',
  styleUrl: './organisation-info.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrganisationInfoComponent {
  readonly organisation = input.required<OrganisationInfo>();
}
