import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

@Component({
  selector: 'ipper-demandes-historique',
  imports: [IconComponent],
  templateUrl: './demandes-historique.component.html',
  styleUrl: './demandes-historique.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.demandes-historique--expanded]': 'expanded()',
  },
})
export class DemandesHistoriqueComponent {
  readonly label = input.required<string>();
  readonly count = input.required<number>();

  protected readonly expanded = signal(false);
  protected readonly contentId = `demandes-historique-${crypto.randomUUID()}`;

  protected toggle(): void {
    this.expanded.update((expanded) => !expanded);
  }
}
