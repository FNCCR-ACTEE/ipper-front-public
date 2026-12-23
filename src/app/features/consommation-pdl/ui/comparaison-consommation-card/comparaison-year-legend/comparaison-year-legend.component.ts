import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { ConsommationPdlFacade } from '@features/consommation-pdl/consommation-pdl.facade';
import {
  getChartYearMarkerDataUri,
  getChartYearStyle,
} from '@features/consommation-pdl/model/chart-year.styles';
import { MAX_VISIBLE_LIVRAISON_MENSUELLE_YEARS_TOOLTIP } from '@shared/tools/livraison.utils';

@Component({
  selector: 'ipper-comparaison-year-legend',
  imports: [ButtonDirective, IconComponent, TooltipDirective],
  templateUrl: './comparaison-year-legend.component.html',
  styleUrl: './comparaison-year-legend.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComparaisonYearLegendComponent {
  private readonly _facade = inject(ConsommationPdlFacade);

  protected readonly MAX_YEARS_TOOLTIP = MAX_VISIBLE_LIVRAISON_MENSUELLE_YEARS_TOOLTIP;
  protected readonly availableYears = this._facade.comparaisonMensuelleAvailableYears;
  protected readonly isYearVisible = this._facade.isYearVisible;
  protected readonly isYearToggleBlocked = this._facade.isYearToggleBlocked;
  protected readonly canResetYears = this._facade.canResetYears;
  protected readonly toggleYear = this._facade.toggleYear;
  protected readonly resetYears = this._facade.resetYears;

  protected getYearMarkerUri(year: number): string {
    const colorToken = getChartYearStyle(year).colorToken;
    const color = window
      .getComputedStyle(document.body)
      .getPropertyValue(`--${colorToken}`)
      .trim();
    return getChartYearMarkerDataUri(year, color);
  }

  protected getYearColorVar(year: number): string {
    return `var(--${getChartYearStyle(year).colorToken})`;
  }
}
