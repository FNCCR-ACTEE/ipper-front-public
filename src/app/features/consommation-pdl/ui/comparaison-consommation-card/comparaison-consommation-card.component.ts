import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import {
  SelectInputComponent,
  SelectOption,
  SelectOptionValue,
} from '@shared/components/forms/select-input/select-input.component';
import {
  KWH_CONVERSION_IMPOSSIBLE_HINT,
  KWH_PCI,
  KWH_PCS,
} from '@shared/tools/kwh-equivalence.utils';
import { PeriodSwitchComponent } from '@shared/components/period-switch/period-switch.component';
import {
  PERIOD_VIEW,
  PeriodView,
} from '@shared/components/period-switch/period-switch.model';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { ConsommationPdlFacade } from '@features/consommation-pdl/consommation-pdl.facade';
import { ChartQuantityUnit } from '@features/consommation-pdl/model/chart-quantity-unit';
import * as consommationMessages from '@shared/constants/consommation-messages.constants';
import { ComparaisonConsommationAnnuelleComponent } from './comparaison-consommation-annuelle/comparaison-consommation-annuelle.component';
import { ComparaisonConsommationMensuelleComponent } from './comparaison-consommation-mensuelle/comparaison-consommation-mensuelle.component';
import { ComparaisonLivraisonMensuelleComponent } from './comparaison-livraison-mensuelle/comparaison-livraison-mensuelle.component';

const COMPARAISON_MENSUELLE_INFO_TOOLTIP =
  'Comparez la consommation mois par mois sur plusieurs années. Cliquez sur une année dans la légende pour l’afficher ou la masquer.';

const LIVRAISON_MENSUELLE_INFO_TOOLTIP =
  'Par défaut : 2 années affichées. Cliquez sur les années pour personnaliser l’affichage (3 années maximum).';

@Component({
  selector: 'ipper-comparaison-consommation-card',
  imports: [
    IconComponent,
    TooltipDirective,
    SelectInputComponent,
    PeriodSwitchComponent,
    ComparaisonConsommationAnnuelleComponent,
    ComparaisonConsommationMensuelleComponent,
    ComparaisonLivraisonMensuelleComponent,
  ],
  templateUrl: './comparaison-consommation-card.component.html',
  styleUrl: './comparaison-consommation-card.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComparaisonConsommationCardComponent {
  private readonly _facade = inject(ConsommationPdlFacade);

  protected get PERIOD_VIEW() {
    return PERIOD_VIEW;
  }
  protected readonly COMPARAISON_MENSUELLE_INFO_TOOLTIP =
    COMPARAISON_MENSUELLE_INFO_TOOLTIP;
  protected readonly LIVRAISON_MENSUELLE_INFO_TOOLTIP = LIVRAISON_MENSUELLE_INFO_TOOLTIP;
  protected readonly isLivraison = this._facade.isLivraison;
  protected readonly isMonthlyViewAvailable = this._facade.isMonthlyViewAvailable;
  protected readonly consommationMessages = consommationMessages;
  protected readonly selectedView = signal<PeriodView>(PERIOD_VIEW.ANNUELLE);
  protected readonly view = computed(() =>
    this.isMonthlyViewAvailable() ? this.selectedView() : PERIOD_VIEW.ANNUELLE,
  );
  protected readonly title = computed(() =>
    this.view() === PERIOD_VIEW.MENSUELLE
      ? this._facade.comparaisonMensuelleTitle()
      : this._facade.comparaisonTitle(),
  );
  protected readonly showChartUnitSwitch = computed(() => {
    if (!this._facade.canSwitchChartUnit()) {
      return false;
    }
    if (this._facade.energieFinaleKind() === 'gaz') {
      return true;
    }
    return this.view() === PERIOD_VIEW.ANNUELLE;
  });
  protected readonly showEquivalenceInfo = computed(() => {
    if (!this.equivalenceTooltip()) {
      return false;
    }
    const kind = this._facade.energieFinaleKind();
    if (kind === 'gaz' || kind === 'reseau') {
      return true;
    }
    return this.view() === PERIOD_VIEW.ANNUELLE;
  });
  protected readonly chartUnit = this._facade.chartUnit;
  protected readonly equivalenceTooltip = this._facade.equivalenceTooltip;
  protected readonly unitOptions = computed((): SelectOption[] => {
    if (this._facade.energieFinaleKind() === 'gaz') {
      return [
        { value: 'native', label: KWH_PCS },
        { value: 'kwh', label: KWH_PCI },
      ];
    }
    const coefficient = this._facade.conversionCoefficient();
    return [
      { value: 'native', label: this._facade.unitPdl() },
      {
        value: 'kwh',
        label: 'kWh',
        disabled: typeof coefficient !== 'number',
        disabledHint: coefficient === null ? KWH_CONVERSION_IMPOSSIBLE_HINT : undefined,
      },
    ];
  });

  protected onChartUnit(value: SelectOptionValue | SelectOptionValue[] | null): void {
    if (value === 'native' || value === 'kwh') {
      this._facade.setChartUnit(value satisfies ChartQuantityUnit);
    }
  }
}
