import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { HISTORY_TYPE } from '@domains/pdls/models/history-type.model';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { PdlDetailsFacade } from '@features/identite-pdl/identite-pdl.facade';
import { PdlKpiCardViewModel } from '../../models/pdl-kpis.model';

@Component({
  selector: 'ipper-pdl-kpis',
  imports: [
    ButtonComponent,
    DecimalPipe,
    IconComponent,
    SpinnerComponent,
    TooltipDirective,
  ],
  templateUrl: './pdl-kpis.component.html',
  styleUrl: './pdl-kpis.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PdlKpisComponent {
  private readonly _facade = inject(PdlDetailsFacade);

  protected get HISTORY_TYPE() {
    return HISTORY_TYPE;
  }
  protected readonly kpis = this._facade.kpis;
  protected readonly pdlHistoryType = this._facade.pdlHistoryType;
  protected readonly showKpisEmptyState = this._facade.showKpisEmptyState;
  protected readonly kpisCurrentYear = this._facade.kpisCurrentYear;

  protected readonly canGiveConsent = this._facade.canGiveConsent;
  protected readonly isWaterMeter = this._facade.isWaterMeter;
  protected readonly canAddConsommation = this._facade.canAddConsommation;

  protected getCardLinkLabel(card: PdlKpiCardViewModel): string {
    return `Voir le détail de ${card.title.toLowerCase()}`;
  }

  protected onAddConsommation(): void {
    this._facade.addConsommation();
  }

  protected onAddLivraison(): void {
    this._facade.addLivraison();
  }

  protected onGiveConsent(): void {
    this._facade.navigateToConsentements();
  }
}
