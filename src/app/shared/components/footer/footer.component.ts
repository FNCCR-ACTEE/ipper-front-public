import { booleanAttribute, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContactUtils } from '@shared/tools/contact.utils';
import { TrackEventDirective } from '@core/analytics/track-event.directive';

@Component({
  selector: 'ipper-footer',
  imports: [RouterLink, TrackEventDirective],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.less',
  host: {
    '[class.minimized]': 'minimized()',
    '[class.sticky]': 'sticky()',
  },
})
export class FooterComponent {
  public minimized = input(false, { transform: booleanAttribute });
  public sticky = input(false, { transform: booleanAttribute });
  protected currentYear = new Date().getFullYear();
  protected readonly mailToSupportLink = ContactUtils.createMailToSupportLink();
}
