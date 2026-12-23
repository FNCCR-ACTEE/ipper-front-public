import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import {
  SITE_CHART_EMPTY_STATE,
  SiteChartEmptyState,
} from '../../consommation-site.utils';

const EMPTY_STATE_CONTENT: Record<
  SiteChartEmptyState,
  { title: string; description: string; illustration: string }
> = {
  [SITE_CHART_EMPTY_STATE.CONSOMMATION]: {
    title: 'Aucune consommation enregistrée',
    description:
      'Renseignez vos consommations depuis chaque fiche PDL pour suivre votre consommation mensuelle et annuelle.',
    illustration: 'images/empty-state/energy-no-consumption.svg',
  },
  [SITE_CHART_EMPTY_STATE.LIVRAISON]: {
    title: 'Aucune livraison enregistrée',
    description:
      'Renseignez vos livraisons depuis chaque fiche PDL pour suivre votre consommation annuelle.',
    illustration: 'images/empty-state/energy-no-delivery.svg',
  },
  [SITE_CHART_EMPTY_STATE.WATER]: {
    title: 'Aucune consommation enregistrée',
    description:
      'Renseignez vos consommations depuis chaque fiche PDL pour suivre votre consommation annuelle.',
    illustration: 'images/empty-state/water-meter-no-consumption.svg',
  },
};

@Component({
  selector: 'ipper-consommation-site-empty-state',
  imports: [NgOptimizedImage],
  templateUrl: './consommation-site-empty-state.component.html',
  styleUrl: './consommation-site-empty-state.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsommationSiteEmptyStateComponent {
  readonly kind = input.required<SiteChartEmptyState>();

  protected readonly content = computed(() => EMPTY_STATE_CONTENT[this.kind()]);
}
