import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { IdentiteHeaderComponent } from '@shared/components/identite-header/identite-header.component';
import { PdlCardComponent } from '@features/site-pdl-details/ui/pdl-card/pdl-card.component';
import { ConsommationsSiteApiService } from '@domains/consommations-site/consommations-site-api.service';
import { ConsommationsSiteStore } from '@domains/consommations-site/consommations-site.store';
import { SITE_ALLOCATED_SHARE_SENTENCE } from '../consommation-site.utils';
import { ConsommationSiteFacade } from '../consommation-site.facade';
import { ConsommationSiteStore } from '../consommation-site.store';
import { ConsommationSiteChartComponent } from './consommation-site-chart/consommation-site-chart.component';
import { ConsommationSiteEmptyStateComponent } from './consommation-site-empty-state/consommation-site-empty-state.component';
import { ConsommationSiteTabsComponent } from './consommation-site-tabs/consommation-site-tabs.component';

const CONTRIBUTORS_INFO =
  'Liste des PDL inclus dans le graphique ci-dessus, avec leur part de consommation attribuée à ce site.';

@Component({
  selector: 'ipper-consommation-site',
  imports: [
    ButtonDirective,
    IconComponent,
    SpinnerComponent,
    TooltipDirective,
    IdentiteHeaderComponent,
    ConsommationSiteChartComponent,
    ConsommationSiteEmptyStateComponent,
    ConsommationSiteTabsComponent,
    PdlCardComponent,
  ],
  providers: [
    ConsommationSiteStore,
    ConsommationsSiteStore,
    ConsommationsSiteApiService,
    ConsommationSiteFacade,
  ],
  templateUrl: './consommation-site.component.html',
  styleUrl: './consommation-site.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsommationSiteComponent {
  private readonly _facade = inject(ConsommationSiteFacade);

  protected readonly siteName = this._facade.siteName;
  protected readonly tabs = this._facade.tabs;
  protected readonly pdlsLoading = this._facade.pdlsLoading;
  protected readonly consumptionLoading = this._facade.consumptionLoading;
  protected readonly chartEmptyState = this._facade.chartEmptyState;
  protected readonly chartLoadFailed = this._facade.chartLoadFailed;
  protected readonly showAllocatedShare = this._facade.showAllocatedShare;
  protected readonly allocatedShareSentence = SITE_ALLOCATED_SHARE_SENTENCE;
  protected readonly displayedPdls = this._facade.displayedPdls;
  protected readonly contributorTitle = this._facade.contributorTitle;
  protected readonly contributorsInfo = CONTRIBUTORS_INFO;
}
