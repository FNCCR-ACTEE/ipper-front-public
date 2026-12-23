import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ChartQuantityUnit } from '@features/consommation-pdl/model/chart-quantity-unit';
import {
  getChartYearMarkerDataUri,
  getChartYearStyle,
} from '@features/consommation-pdl/model/chart-year.styles';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import {
  SelectInputComponent,
  SelectOption,
  SelectOptionValue,
} from '@shared/components/forms/select-input/select-input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { ComboChartComponent } from '@shared/components/combo-chart/combo-chart.component';
import { GroupedBarChartComponent } from '@shared/components/grouped-bar-chart/grouped-bar-chart.component';
import { LineChartComponent } from '@shared/components/line-chart/line-chart.component';
import { PeriodSwitchComponent } from '@shared/components/period-switch/period-switch.component';
import { MONTHLY_VIEW_UNAVAILABLE_HINT } from '@shared/constants/consommation-messages.constants';
import { MAX_VISIBLE_LIVRAISON_MENSUELLE_YEARS_TOOLTIP } from '@shared/tools/livraison.utils';
import { PERIOD_VIEW } from '@shared/components/period-switch/period-switch.model';
import { ConsommationSiteFacade } from '../../consommation-site.facade';

const COMPARAISON_MENSUELLE_INFO_TOOLTIP =
  'Comparez la consommation mois par mois sur plusieurs années. Cliquez sur une année dans la légende pour l’afficher ou la masquer.';

const LIVRAISON_MENSUELLE_INFO_TOOLTIP =
  'Par défaut : 2 années affichées. Cliquez sur les années pour personnaliser l’affichage (3 années maximum).';

@Component({
  selector: 'ipper-consommation-site-chart',
  imports: [
    ButtonDirective,
    IconComponent,
    SelectInputComponent,
    TooltipDirective,
    PeriodSwitchComponent,
    ComboChartComponent,
    GroupedBarChartComponent,
    LineChartComponent,
  ],
  templateUrl: './consommation-site-chart.component.html',
  styleUrl: './consommation-site-chart.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsommationSiteChartComponent {
  private readonly _facade = inject(ConsommationSiteFacade);

  protected get PERIOD_VIEW() {
    return PERIOD_VIEW;
  }
  protected readonly MAX_YEARS_TOOLTIP = MAX_VISIBLE_LIVRAISON_MENSUELLE_YEARS_TOOLTIP;
  protected readonly chartView = this._facade.chartView;
  protected readonly isMonthlyViewAvailable = this._facade.isMonthlyViewAvailable;
  protected readonly isWaterTab = this._facade.isWaterTab;
  protected readonly MONTHLY_VIEW_UNAVAILABLE_HINT = MONTHLY_VIEW_UNAVAILABLE_HINT;
  protected readonly selectChartView = this._facade.selectChartView;
  protected readonly chartTitlePrefix = this._facade.chartTitlePrefix;
  protected readonly showChartUnitSwitch = this._facade.showChartUnitSwitch;
  protected readonly chartUnit = this._facade.chartUnit;
  protected readonly chartUnitOptions = computed((): SelectOption[] =>
    this._facade.chartUnitOptions(),
  );
  protected readonly equivalenceTooltip = this._facade.equivalenceTooltip;
  protected readonly kwhExclusionMessage = this._facade.kwhExclusionMessage;
  protected readonly isLivraison = () => !!this._facade.activeTab()?.isLivraison;
  protected readonly unitLabel = this._facade.unitLabel;
  protected readonly yAxisLabel = this._facade.yAxisLabel;
  protected readonly categories = this._facade.categories;
  protected readonly chartSeries = this._facade.chartSeries;
  protected readonly groupedBarSeries = this._facade.groupedBarSeries;
  protected readonly annualChartData = this._facade.annualChartData;
  protected readonly annualChartCategoryAlerts = this._facade.annualChartCategoryAlerts;
  protected readonly annualChartCategoryConflicts =
    this._facade.annualChartCategoryConflicts;
  protected readonly annualChartCategoryEmpties = this._facade.annualChartCategoryEmpties;
  protected readonly hasVisibleYears = this._facade.hasVisibleYears;
  protected readonly availableYears = this._facade.availableYears;
  protected readonly isYearVisible = this._facade.isYearVisible;
  protected readonly isYearToggleBlocked = this._facade.isYearToggleBlocked;
  protected readonly canResetYears = this._facade.canResetYears;
  protected readonly toggleYear = this._facade.toggleYear;
  protected readonly resetYears = this._facade.resetYears;
  protected readonly formatMensuelleTooltip = this._facade.formatMensuelleTooltip;
  protected readonly formatAnnualTooltip = this._facade.formatAnnualTooltip;

  protected onChartUnit(value: SelectOptionValue | SelectOptionValue[] | null): void {
    if (value === 'native' || value === 'kwh') {
      this._facade.setChartUnit(value satisfies ChartQuantityUnit);
    }
  }

  protected infoTooltip(): string {
    return this.isLivraison()
      ? LIVRAISON_MENSUELLE_INFO_TOOLTIP
      : COMPARAISON_MENSUELLE_INFO_TOOLTIP;
  }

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
