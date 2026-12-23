import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IconEnergyName } from '@shared/components/icons/icon-energy/icon-energy-names';

/**
 * Composant d'icône d'énergie affichant les icônes SVG des sources d'énergie.
 * Charge les icônes depuis le dossier assets/icons-energy/.
 *
 * @example
 * ```html
 * <actee-icon-energy name="electricty" size="2rem"></actee-icon-energy>
 * <actee-icon-energy name="gaz" [size]="'var(--actee-icon-size)'"></actee-icon-energy>
 * ```
 */
@Component({
  selector: 'actee-icon-energy',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './icon-energy.component.html',
  styleUrl: './icon-energy.component.less',
  host: {
    '[style.width]': 'size()',
    '[style.height]': 'size()',
    '[style.display]': '"inline-block"',
  },
})
export class IconEnergyComponent {
  readonly name = input.required<IconEnergyName>();

  readonly size = input<string>('1.5rem');

  protected readonly iconPath = computed(() => `assets/icons-energy/${this.name()}.svg`);
}
