import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { ActeeDataTableComponent } from '@shared/components/data-table/data-table.component';
import type { ActeeDataTableDataConfiguration } from '@shared/components/data-table/data-table.model';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ActeePaginatorComponent } from '@shared/components/paginator/paginator.component';
import { ContextMenuDirective } from '@shared/directives/context-menu.directive';
import type { MenuAction } from '@shared/directives/context-menu.directive';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { ConsommationResponse } from '@domains/consommations-pdl/consommations-pdl-types';
import { ConsommationPdlFacade } from '@features/consommation-pdl/consommation-pdl.facade';
import {
  CONSOMMATION_ROW_ACTION,
  ConsommationRowActionKind,
} from '@features/consommation-pdl/model/consommation-row-actions';
import { ConsommationMensuelleRow } from '@features/consommation-pdl/model/consommation-pdl.types';
import { ConsommationVolumePipe } from '@shared/pipes/consommation.pipe';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';
import { KWH_PCI, KWH_PCS } from '@shared/tools/kwh-equivalence.utils';
import { ColumnFilterComponent } from '@shared/components/column-filter/column-filter.component';
import { FilterableHeaderConfiguration } from '@shared/components/column-filter/column-filter.model';

function onEntity(
  handler: (entity: ConsommationResponse) => void,
): (row: ConsommationMensuelleRow) => void {
  return (row) => {
    if (row.entity) {
      handler(row.entity);
    }
  };
}

@Component({
  selector: 'ipper-historique-consommation-mensuelle',
  imports: [
    ActeeDataTableComponent,
    ActeePaginatorComponent,
    BadgeComponent,
    ButtonDirective,
    ColumnFilterComponent,
    ConsommationVolumePipe,
    ContextMenuDirective,
    IconComponent,
    TooltipDirective,
  ],
  templateUrl: './historique-consommation-mensuelle.component.html',
  styleUrl: './historique-consommation-mensuelle.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistoriqueConsommationMensuelleComponent {
  private readonly _facade = inject(ConsommationPdlFacade);

  protected get NO_PERMISSION_MESSAGE() {
    return NO_PERMISSION_MESSAGE;
  }
  protected readonly kwhPci = computed(() => KWH_PCI);
  protected readonly unitPdl = this._facade.unitPdl;
  protected readonly energieFinaleKind = this._facade.energieFinaleKind;
  protected readonly headersConfig = computed((): FilterableHeaderConfiguration[] => {
    const kind = this.energieFinaleKind();
    const tooltip = this._facade.equivalenceTooltip() ?? undefined;
    const consumption: FilterableHeaderConfiguration =
      kind === 'gaz'
        ? { title: `Consommation ${KWH_PCS}` }
        : {
            title: `Consommation en ${this.unitPdl()}`,
            tooltip: kind === 'reseau' ? tooltip : undefined,
          };
    return [
      {
        title: 'Année',
        filter: {
          options: this._facade.availableConsommationYears(),
          selected: this._facade.consommationYearFilter(),
          select: this._facade.setConsommationYearFilter,
        },
      },
      {
        title: 'Mois',
        filter: {
          options: this._facade.availableConsommationMonths(),
          selected: this._facade.consommationMonthFilter(),
          select: this._facade.setConsommationMonthFilter,
        },
      },
      consumption,
      ...(kind === 'gaz' ? [{ title: `Énergie finale en ${KWH_PCI}`, tooltip }] : []),
      {
        title: 'Source',
        filter: this._facade.isConnectedDistributor()
          ? {
              options: this._facade.availableConsommationSources(),
              selected: this._facade.consommationSourceFilter(),
              select: this._facade.setConsommationSourceFilter,
            }
          : undefined,
      },
      { title: 'Détail' },
      { title: '' },
    ];
  });
  protected readonly rows = this._facade.filteredConsommationRows;
  protected readonly canWrite = this._facade.canWrite;

  protected readonly pageIndex = linkedSignal({
    source: this._facade.consommationFilters,
    computation: () => 0,
  });
  protected readonly pageSize = signal(10);
  protected readonly openFilterColumn = signal<number | null>(null);

  private readonly _handlers: Record<
    ConsommationRowActionKind,
    (row: ConsommationMensuelleRow) => void
  > = {
    [CONSOMMATION_ROW_ACTION.EDIT]: onEntity((entity) => this.editConsommation(entity)),
    [CONSOMMATION_ROW_ACTION.DELETE]: onEntity((entity) =>
      this.deleteConsommation(entity.id),
    ),
    [CONSOMMATION_ROW_ACTION.CREATE_CORRECTION]: onEntity((entity) =>
      this.createCorrection(entity),
    ),
    [CONSOMMATION_ROW_ACTION.EDIT_MANUAL_ENTRY]: onEntity((entity) =>
      this.editConsommation(entity),
    ),
    [CONSOMMATION_ROW_ACTION.DELETE_MANUAL_ENTRY]: onEntity((entity) =>
      this.deleteManualEntry(entity),
    ),
    [CONSOMMATION_ROW_ACTION.CREATE_MANUAL_ENTRY]: (row) => this.createManualEntry(row),
    [CONSOMMATION_ROW_ACTION.EDIT_CORRECTION]: onEntity((entity) =>
      this.editCorrection(entity),
    ),
    [CONSOMMATION_ROW_ACTION.RESTORE_API_VALUE]: onEntity((entity) =>
      this.restoreApiValue(entity),
    ),
  };

  // Le template du design-system expose la ligne en `any` : on la retype ici pour
  // que la vérification stricte des templates s'applique aux cellules.
  protected asRow(row: unknown): ConsommationMensuelleRow {
    return (row as ActeeDataTableDataConfiguration<ConsommationMensuelleRow>).data;
  }

  protected asHeader(column: unknown): FilterableHeaderConfiguration {
    return column as FilterableHeaderConfiguration;
  }

  protected onFilterOpenChange(columnIndex: number, isOpen: boolean): void {
    if (isOpen) {
      this.openFilterColumn.set(columnIndex);
    } else if (this.openFilterColumn() === columnIndex) {
      this.openFilterColumn.set(null);
    }
  }

  protected rowMenu(row: ConsommationMensuelleRow): MenuAction[] {
    return row.actions.map((action) => ({
      label: action.label,
      icon: action.icon,
      action: () => this._handlers[action.kind](row),
    }));
  }

  protected resolveConflict(row: ConsommationMensuelleRow): void {
    if (row.entity) {
      this._facade.resolveConflict(row.entity);
    }
  }

  private createManualEntry({ annee, mois }: ConsommationMensuelleRow): void {
    this._facade.createManualEntry({ annee, mois });
  }

  private createCorrection(consommation: ConsommationResponse): void {
    this._facade.createCorrection(consommation);
  }

  private editCorrection(consommation: ConsommationResponse): void {
    this._facade.editCorrection(consommation);
  }

  private restoreApiValue(consommation: ConsommationResponse): void {
    this._facade.restoreApiValue(consommation);
  }

  private editConsommation(consommation: ConsommationResponse): void {
    this._facade.editConsommation(consommation);
  }

  private deleteConsommation(consommationId: string): void {
    this._facade.deleteConsommation(consommationId);
  }

  private deleteManualEntry(consommation: ConsommationResponse): void {
    this._facade.deleteManualEntry(consommation);
  }
}
