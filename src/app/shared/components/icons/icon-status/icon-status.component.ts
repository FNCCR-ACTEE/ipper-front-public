import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IconStatusName } from '@shared/components/icons/icon-status/icon-status-names';

/**
 * Composant d'icône de statut affichant les icônes SVG des statuts de données.
 * Charge les icônes depuis le dossier assets/data-status-icons/.
 *
 * @example
 * ```html
 * <actee-icon-status name="missing" size="2rem"></actee-icon-status>
 * <actee-icon-status name="verified" [size]="'var(--actee-icon-size)'"></actee-icon-status>
 * ```
 */
@Component({
  selector: 'actee-icon-status',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './icon-status.component.html',
  styleUrl: './icon-status.component.less',
  host: {
    '[style.width]': 'size()',
    '[style.height]': 'size()',
    '[style.display]': '"inline-block"',
  },
})
export class IconStatusComponent {
  readonly name = input.required<IconStatusName>();

  readonly size = input<string>('1.5rem');

  protected readonly iconPath = computed(
    () => `assets/data-status-icons/data-status-${this.name()}.svg`,
  );
}
