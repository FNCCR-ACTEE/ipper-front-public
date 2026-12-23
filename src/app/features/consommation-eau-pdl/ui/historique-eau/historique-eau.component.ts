import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { ActeeDataTableComponent } from '@shared/components/data-table/data-table.component';
import type { ActeeDataTableDataConfiguration } from '@shared/components/data-table/data-table.model';
import { CheckboxComponent } from '@shared/components/forms/checkbox/checkbox.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { InlineInputDirective } from '@shared/components/forms/inline-input/inline-input.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { EditBannerComponent } from '@features/site-header/ui/edit-banner/edit-banner.component';
import { ConsommationEauPdlFacade } from '../../consommation-eau-pdl.facade';
import { WaterHistoryRow } from '../../consommation-eau-pdl.utils';
import { SuppressionAnneesEauComponent } from '../suppression-annees-eau/suppression-annees-eau.component';

@Component({
  selector: 'ipper-historique-eau',
  imports: [
    ActeeDataTableComponent,
    ButtonDirective,
    CheckboxComponent,
    EditBannerComponent,
    FieldLabelComponent,
    IconComponent,
    InlineInputDirective,
    SuppressionAnneesEauComponent,
    TooltipDirective,
  ],
  templateUrl: './historique-eau.component.html',
  styleUrl: './historique-eau.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistoriqueEauComponent {
  private readonly _facade = inject(ConsommationEauPdlFacade);

  protected readonly noPermissionMessage = NO_PERMISSION_MESSAGE;
  protected readonly unit = this._facade.unit;
  protected readonly rows = this._facade.rows;
  protected readonly resultCount = this._facade.resultCount;
  protected readonly canWrite = this._facade.canWrite;
  protected readonly canDelete = this._facade.canDelete;
  protected readonly isEditing = this._facade.isEditing;
  protected readonly saveState = this._facade.saveState;
  protected readonly minutesSinceLastSave = this._facade.minutesSinceLastSave;
  protected readonly isYearSelected = this._facade.isYearSelected;

  protected readonly readColumns = [
    { title: 'Année', width: '180px' },
    { title: `Consommation en ${this.unit()}`, width: '190px' },
    { title: 'Détail' },
  ];
  protected readonly editColumns = [
    { title: 'Sélection', width: '36px' },
    ...this.readColumns,
  ];

  protected asRow(row: unknown): WaterHistoryRow {
    return (row as ActeeDataTableDataConfiguration<WaterHistoryRow>).data;
  }

  protected addConsumption(): void {
    void this._facade.addConsumption();
  }

  protected enterEditMode(): void {
    this._facade.enterEditMode();
  }

  protected finishEditing(): void {
    void this._facade.finishEditing();
  }

  protected toggleYearSelection(year: number): void {
    this._facade.toggleYearSelection(year);
  }

  protected save(row: WaterHistoryRow, input: HTMLInputElement): void {
    if (input.value.trim() === '') {
      input.value = row.volumeLabel;
    }
    void this._facade.saveYear(row, input.value);
  }

  protected cancel(row: WaterHistoryRow, input: HTMLInputElement): void {
    input.value = row.volumeLabel;
    input.blur();
  }
}
