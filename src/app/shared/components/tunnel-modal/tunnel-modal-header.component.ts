import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'ipper-tunnel-modal-header',
  templateUrl: './tunnel-modal-header.component.html',
  styleUrl: './tunnel-modal-header.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TunnelModalHeaderComponent {
  /**
   * Titre texte du tunnel. Ignoré si un contenu est projeté dans `[slot=heading]`
   * (ex. un logo) : il faut alors lui donner un `alt` pour nommer le titre.
   */
  readonly heading = input<string>('');
}
