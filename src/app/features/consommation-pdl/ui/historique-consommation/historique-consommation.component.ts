import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { PeriodSwitchComponent } from '@shared/components/period-switch/period-switch.component';
import {
  PERIOD_VIEW,
  PeriodView,
} from '@shared/components/period-switch/period-switch.model';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { ConsommationPdlFacade } from '@features/consommation-pdl/consommation-pdl.facade';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';
import { HistoriqueConsommationMensuelleComponent } from './historique-consommation-mensuelle/historique-consommation-mensuelle.component';
import { HistoriqueConsommationAnnuelleComponent } from './historique-consommation-annuelle/historique-consommation-annuelle.component';

@Component({
  selector: 'ipper-historique-consommation',
  imports: [
    IconComponent,
    SpinnerComponent,
    PeriodSwitchComponent,
    TooltipDirective,
    HistoriqueConsommationMensuelleComponent,
    HistoriqueConsommationAnnuelleComponent,
    ButtonDirective,
  ],
  templateUrl: './historique-consommation.component.html',
  styleUrl: './historique-consommation.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistoriqueConsommationComponent {
  private readonly _facade = inject(ConsommationPdlFacade);

  protected get NO_PERMISSION_MESSAGE() {
    return NO_PERMISSION_MESSAGE;
  }
  protected get PERIOD_VIEW() {
    return PERIOD_VIEW;
  }
  protected readonly canWrite = this._facade.canWrite;
  protected readonly resultCount = this._facade.resultCount;
  protected readonly totalCount = this._facade.totalCount;
  protected readonly isLoading = this._facade.isLoading;
  protected readonly emptyMessage = this._facade.emptyMessage;
  protected readonly cardTitle = this._facade.cardTitle;

  protected readonly view = signal<PeriodView>(PERIOD_VIEW.MENSUELLE);

  protected readonly displayedCount = computed(() =>
    this.view() === PERIOD_VIEW.MENSUELLE ? this.resultCount() : this.totalCount(),
  );

  protected addConsommation(): void {
    this._facade.addConsommation();
  }
}
