import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  effect,
  input,
  signal,
} from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { IconName } from '@shared/components/icons/icon/icon-names';
import { TooltipDirective } from '@shared/directives/tooltip.directive';

export type TabSwitchVariant = 'neutral' | 'secondary';

export interface TabSwitchAction {
  /** Peut résoudre `false` pour refuser le changement d'onglet. */
  action: () => unknown;
  label: string;
  /** Icône affichée à la place du libellé en mode `iconOnly`. */
  icon?: IconName;
}

@Component({
  selector: 'ipper-tab-switch',
  imports: [IconComponent, TooltipDirective],
  templateUrl: './tab-switch.component.html',
  styleUrl: './tab-switch.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style.--tab-switch-count]': 'actions().length',
    '[style.--tab-switch-index]': 'selection()',
    '[class.tab-switch--secondary]': 'variant() === "secondary"',
  },
})
export class TabSwitchComponent {
  public readonly actions = input.required<TabSwitchAction[]>();
  public readonly selectedIndex = input(0);
  public readonly iconOnly = input(false, { transform: booleanAttribute });
  public readonly variant = input<TabSwitchVariant>('neutral');
  protected readonly selection = signal(0);

  constructor() {
    effect(() => {
      this.selection.set(this.selectedIndex());
    });
  }

  public async handleClick(index: number): Promise<void> {
    this.selection.set(index);
    const accepted = await this.actions()[index].action();
    if (accepted === false) {
      this.selection.set(this.selectedIndex());
    }
  }
}
