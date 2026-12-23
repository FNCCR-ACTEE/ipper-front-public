import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import {
  TabSwitchAction,
  TabSwitchComponent,
} from '@shared/components/tab-switch/tab-switch.component';
import { PdlRepartitionFacade } from '../pdl-repartition.facade';
import { RepartitionSiteListComponent } from './repartition-site-list/repartition-site-list.component';
import { RepartitionBySiteComponent } from './repartition-by-site/repartition-by-site.component';
import { RepartitionByBatimentComponent } from './repartition-by-batiment/repartition-by-batiment.component';

@Component({
  selector: 'ipper-pdl-repartition',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IconComponent,
    TooltipDirective,
    RepartitionSiteListComponent,
    RepartitionBySiteComponent,
    RepartitionByBatimentComponent,
    TabSwitchComponent,
  ],
  templateUrl: './pdl-repartition.component.html',
  styleUrl: './pdl-repartition.component.less',
})
export class PdlRepartitionComponent {
  private readonly _facade = inject(PdlRepartitionFacade);

  readonly headingTitle = input.required<string>();
  readonly modifySelection = output<void>();
  readonly repartitionTypeChange = output<'site' | 'batiment'>();

  protected readonly repartitionType = this._facade.repartitionType;
  protected readonly selectedTabIndex = computed(() =>
    this.repartitionType() === 'batiment' ? 1 : 0,
  );
  protected readonly actions: TabSwitchAction[] = [
    {
      label: 'Répartir par site',
      action: () => this.repartitionTypeChange.emit('site'),
    },
    {
      label: 'Répartir par bâtiment',
      action: () => this.repartitionTypeChange.emit('batiment'),
    },
  ];

  protected onModifySelection(): void {
    this.modifySelection.emit();
  }
}
