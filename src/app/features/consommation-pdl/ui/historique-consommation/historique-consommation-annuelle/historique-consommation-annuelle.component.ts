import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ActeeDataTableComponent } from '@shared/components/data-table/data-table.component';
import type { ActeeDataTableDataConfiguration } from '@shared/components/data-table/data-table.model';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ActeePaginatorComponent } from '@shared/components/paginator/paginator.component';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import {
  CONSOMMATION_ANNUAL_STATUS,
  ConsommationAnnualResponse,
} from '@domains/consommations-pdl/consommations-pdl-types';
import { ConsommationPdlFacade } from '@features/consommation-pdl/consommation-pdl.facade';
import {
  ConsommationDetailsPipe,
  ConsommationStatusPipe,
  ConsommationVolumePipe,
} from '@shared/pipes/consommation.pipe';
import { CheckOverflowDirective } from '@shared/directives/check-overflow.directive';
import { ConsommationUtils } from '@shared/tools/consommation-pdl.utils';
import { KWH_PCI, KWH_PCS } from '@shared/tools/kwh-equivalence.utils';

@Component({
  selector: 'ipper-historique-consommation-annuelle',
  imports: [
    ActeeDataTableComponent,
    ActeePaginatorComponent,
    BadgeComponent,
    IconComponent,
    SpinnerComponent,
    TooltipDirective,
    CheckOverflowDirective,
    ConsommationDetailsPipe,
    ConsommationStatusPipe,
    ConsommationVolumePipe,
  ],
  templateUrl: './historique-consommation-annuelle.component.html',
  styleUrl: './historique-consommation-annuelle.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistoriqueConsommationAnnuelleComponent {
  private readonly _facade = inject(ConsommationPdlFacade);

  protected get CONSOMMATION_ANNUAL_STATUS() {
    return CONSOMMATION_ANNUAL_STATUS;
  }
  protected readonly kwhPcs = computed(() => KWH_PCS);
  protected readonly kwhPci = computed(() => KWH_PCI);
  protected readonly unitPdl = this._facade.unitPdl;
  protected readonly energieFinaleKind = this._facade.energieFinaleKind;
  protected readonly connectedDistributorLabel = this._facade.connectedDistributorLabel;
  protected readonly isLoading = this._facade.annualConsommationsIsLoading;
  protected readonly rows = computed(() =>
    ConsommationUtils.toAnnualTableRows(this._facade.annualConsommations()),
  );
  protected readonly headersConfig = computed(() => {
    const kind = this.energieFinaleKind();
    const tooltip = this._facade.equivalenceTooltip() ?? undefined;
    const consumption =
      kind === 'gaz'
        ? { title: `Consommation ${KWH_PCS}` }
        : {
            title: `Consommation en ${this.unitPdl()}`,
            tooltip: kind === 'reseau' ? tooltip : undefined,
          };
    return [
      { title: 'Année' },
      consumption,
      ...(kind === 'gaz' ? [{ title: `Énergie finale en ${KWH_PCI}`, tooltip }] : []),
      { title: 'Statut' },
      { title: 'Détail' },
    ];
  });

  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(10);

  protected asRow(row: unknown): ConsommationAnnualResponse {
    return (row as ActeeDataTableDataConfiguration<ConsommationAnnualResponse>).data;
  }

  protected displayedQuantity(data: ConsommationAnnualResponse): number | null {
    if (this.energieFinaleKind() === 'reseau') {
      return data.quantiteKwh ?? null;
    }
    return data.quantite;
  }
}
