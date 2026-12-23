import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
} from '@angular/core';
import { ActeeDataTableComponent } from '@shared/components/data-table/data-table.component';
import type { ActeeDataTableDataConfiguration } from '@shared/components/data-table/data-table.model';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';
import { ContextMenuDirective } from '@shared/directives/context-menu.directive';
import type { MenuAction } from '@shared/directives/context-menu.directive';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { LivraisonResponse } from '@domains/livraisons-pdl/livraisons-pdl-types';
import { ConsommationPdlFacade } from '@features/consommation-pdl/consommation-pdl.facade';
import { CheckOverflowDirective } from '@shared/directives/check-overflow.directive';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';
import { LivraisonVolumePipe } from '@shared/pipes/livraison.pipe';
import { LivraisonHistoryRow, LivraisonUtils } from '@shared/tools/livraison.utils';

@Component({
  selector: 'ipper-historique-livraison-annuelle',
  imports: [
    ActeeDataTableComponent,
    ButtonDirective,
    IconComponent,
    SpinnerComponent,
    ContextMenuDirective,
    TooltipDirective,
    CheckOverflowDirective,
    LivraisonVolumePipe,
  ],
  templateUrl: './historique-livraison-annuelle.component.html',
  styleUrl: './historique-livraison-annuelle.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistoriqueLivraisonAnnuelleComponent {
  private readonly _facade = inject(ConsommationPdlFacade);
  private readonly _collapsedYears = linkedSignal({
    source: () => this._facade.selectedPdl()?.id,
    computation: () => new Set<number>(),
  });

  protected get NO_PERMISSION_MESSAGE() {
    return NO_PERMISSION_MESSAGE;
  }

  protected readonly unitPdl = this._facade.unitPdl;
  protected readonly canWrite = this._facade.canWrite;
  protected readonly canDelete = this._facade.canDelete;
  protected readonly canAct = computed(() => this.canWrite() || this.canDelete());
  protected readonly emptyMessage = this._facade.emptyMessage;
  protected readonly isLoading = computed(
    () => this._facade.annualLivraisonsIsLoading() || this._facade.isLoading(),
  );
  protected readonly hasContent = computed(
    () =>
      this._facade.annualLivraisons().length > 0 ||
      this._facade.livraisonRows().length > 0,
  );
  protected readonly rows = computed(() =>
    LivraisonUtils.buildHistoryRows(
      this._facade.annualLivraisons(),
      this._facade.livraisonRows().map((row) => row.data),
      {
        unit: this._facade.selectedPdl()?.unit,
        coefficient: this._facade.conversionCoefficient(),
        collapsedYears: this._collapsedYears(),
      },
    ),
  );
  protected readonly headersConfig = computed(() => [
    { title: 'Date de livraison' },
    { title: `Volumes livrés en ${this.unitPdl()}` },
    {
      title: 'Énergie finale en kWh',
      tooltip: this._facade.equivalenceTooltip() ?? undefined,
    },
    { title: 'Détail' },
    { title: '' },
  ]);

  protected asRow(row: unknown): LivraisonHistoryRow {
    return (row as ActeeDataTableDataConfiguration<LivraisonHistoryRow>).data;
  }

  protected toggleYear(id: string): void {
    if (!id.startsWith('year-')) {
      return;
    }
    const year = Number(id.slice('year-'.length));
    this._collapsedYears.update((current) => {
      const next = new Set(current);
      if (next.has(year)) {
        next.delete(year);
      } else {
        next.add(year);
      }
      return next;
    });
  }

  protected rowMenu(livraison: LivraisonResponse): MenuAction[] {
    const actions: MenuAction[] = [];
    if (this.canWrite()) {
      actions.push({
        label: 'Modifier',
        icon: 'edit',
        action: () => this._facade.editLivraison(livraison),
      });
    }
    if (this.canDelete()) {
      actions.push({
        label: 'Supprimer',
        icon: 'delete',
        action: () => this._facade.deleteLivraison(livraison.id),
      });
    }
    return actions;
  }
}
