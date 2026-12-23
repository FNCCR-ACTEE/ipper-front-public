import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { LinkComponent } from '@shared/components/link/link.component';

@Component({
  selector: 'ipper-acces-distants-key-summary',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent, LinkComponent],
  templateUrl: './acces-distants-key-summary.component.html',
  styleUrl: './acces-distants-key-summary.component.less',
})
export class AccesDistantsKeySummaryComponent {
  readonly title = input.required<string>();
  readonly keyPrefix = input<string | null>(null);
  readonly commentaire = input<string | null>(null);
  readonly scopeSummary = input('');
  readonly createdAtLabel = input('—');
  readonly createdByName = input<string | null>(null);
  readonly expiresAtLabel = input('—');
  readonly lastUsedLabel = input('Jamais');
  readonly openDocs = output<void>();
}
