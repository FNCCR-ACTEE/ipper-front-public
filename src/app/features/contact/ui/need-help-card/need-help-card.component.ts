import { ChangeDetectionStrategy, Component } from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ContactLinkComponent } from '../contact-link/contact-link.component';

@Component({
  selector: 'ipper-need-help-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent, ContactLinkComponent],
  templateUrl: './need-help-card.component.html',
  styleUrl: './need-help-card.component.less',
})
export class NeedHelpCardComponent {}
