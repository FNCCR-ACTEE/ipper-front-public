import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'ipper-politique-confidentialite',
  imports: [InfoboxComponent],
  templateUrl: './politique-confidentialite.page.html',
  styleUrls: ['../../legal.page.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PolitiqueConfidentialitePage {}
