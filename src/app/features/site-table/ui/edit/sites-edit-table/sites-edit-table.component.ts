import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import { FieldTree } from '@angular/forms/signals';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { ActeeDataTableComponent } from '@shared/components/data-table/data-table.component';
import { CheckboxComponent } from '@shared/components/forms/checkbox/checkbox.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { IconStatusComponent } from '@shared/components/icons/icon-status/icon-status.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ListboxItemComponent } from '@shared/components/listbox/listbox-item/listbox-item.component';
import { ListboxComponent } from '@shared/components/listbox/listbox.component';
import { PopoverDirective } from '@shared/directives/popover.directive';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { NIVEAU_HPE_ORDER, NiveauHpe } from '@domains/batiment/batiment.model';
import { SiteTableEditFacade } from '@features/site-table/edit/site-table-edit.facade';
import {
  RowFormField,
  RowFormModel,
} from '@features/site-table/edit/site-table-edit-form.model';
import {
  EditTableColumn,
  READONLY_TOOLTIPS,
} from '@features/site-table/edit/site-table-edit.model';
import { SiteTableFacade } from '@features/site-table/site-table.facade';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';
import { CheckOverflowDirective } from '@shared/directives/check-overflow.directive';
import { SirenPipe } from '@shared/pipes/siren.pipe';
import { SurfacePipe } from '@shared/pipes/surface.pipe';
import { HpeUtils } from '@shared/tools/hpe.utils';
import { Usage, UsagesUtils } from '@shared/tools/usages.utils';
import { EditModeStatusComponent } from '@features/site-header/ui/edit-mode-status/edit-mode-status.component';
import { AdresseCellComponent } from '../../cells/adresse-cell/adresse-cell.component';
import { AdresseEditCellComponent } from '../cells/adresse-edit-cell/adresse-edit-cell.component';
import { HpeCellComponent } from '../../cells/hpe-cell/hpe-cell.component';
import { UsageCellComponent } from '../../cells/usage-cell/usage-cell.component';
import { ReadonlyCellComponent } from '../cells/readonly-cell/readonly-cell.component';
import { SelectCellOptionDirective } from '../cells/select-cell/select-cell-option.directive';
import { SelectCellComponent } from '../cells/select-cell/select-cell.component';
import { SelectCellOption } from '../cells/select-cell/select-cell.model';
import { TextCellComponent } from '../cells/text-cell/text-cell.component';

type AriaSort = 'ascending' | 'descending' | null;

const USAGE_OPTIONS: readonly SelectCellOption<Usage | ''>[] = UsagesUtils.usageOptions;

const CHAUFFE_REFROIDI_OPTIONS: readonly SelectCellOption<boolean | null>[] = [
  { value: true, label: 'Oui' },
  { value: false, label: 'Non' },
];

const HPE_OPTIONS: readonly SelectCellOption<NiveauHpe>[] = NIVEAU_HPE_ORDER.filter(
  (niveau) => niveau !== NiveauHpe.NonRenseigne,
).map((niveau) => ({ value: niveau, label: HpeUtils.getHpeTooltipTitle(niveau) }));

export const VERIFIER_SITE_LABEL = 'Vérifier ce site';
export const NOT_LOCATED_VERIFY_TOOLTIP = 'Un site non localisé ne peut pas être vérifié';

export const SORTING_ICON_TOOLTIP = 'Triez les données de la colonne';
export const SORTING_DISABLED_TOOLTIP =
  'Un tri avancé a déjà été appliqué. Vous devez réinitialiser le tri avancé pour trier la colonne';

@Component({
  selector: 'ipper-sites-edit-table',
  imports: [
    ActeeDataTableComponent,
    AdresseCellComponent,
    AdresseEditCellComponent,
    ButtonDirective,
    CdkConnectedOverlay,
    CheckboxComponent,
    CdkOverlayOrigin,
    CheckOverflowDirective,
    FieldLabelComponent,
    HpeCellComponent,
    IconComponent,
    IconStatusComponent,
    ListboxComponent,
    ListboxItemComponent,
    PopoverDirective,
    ReadonlyCellComponent,
    SelectCellComponent,
    SelectCellOptionDirective,
    SirenPipe,
    SurfacePipe,
    TextCellComponent,
    TooltipDirective,
    UsageCellComponent,
    EditModeStatusComponent,
  ],
  templateUrl: './sites-edit-table.component.html',
  styleUrl: './sites-edit-table.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SitesEditTableComponent {
  private readonly _editFacade = inject(SiteTableEditFacade);
  private readonly _tableFacade = inject(SiteTableFacade);

  protected get READONLY_TOOLTIPS() {
    return READONLY_TOOLTIPS;
  }
  protected get SORTING_DISABLED_TOOLTIP() {
    return SORTING_DISABLED_TOOLTIP;
  }
  protected get SORTING_ICON_TOOLTIP() {
    return SORTING_ICON_TOOLTIP;
  }
  protected readonly usageOptions = USAGE_OPTIONS;
  protected readonly chauffeRefroidiOptions = CHAUFFE_REFROIDI_OPTIONS;
  protected readonly hpeOptions = HPE_OPTIONS;
  protected readonly columns = this._editFacade.columns;
  protected readonly canWrite = this._editFacade.canWrite;
  protected readonly canDelete = this._editFacade.canDelete;
  protected readonly noPermissionMessage = NO_PERMISSION_MESSAGE;
  protected readonly isBatimentsLoading = this._editFacade.isBatimentsLoading;
  protected readonly sortValue = this._editFacade.sortValue;
  protected readonly sortTogglesActive = this._editFacade.sortTogglesActive;
  protected readonly verifierSiteLabel = VERIFIER_SITE_LABEL;
  protected readonly tableData = computed(() =>
    this._editFacade.editRows().map((row) => ({
      id: row.id,
      data: row,
      isExpanded: row.isExpanded,
      isSubRow: row.isSubRow,
    })),
  );

  protected cellField<F extends RowFormField>(
    rowId: string,
    field: F,
  ): FieldTree<RowFormModel[F]> | undefined {
    return this._editFacade.rowField(rowId, field);
  }

  protected ariaSort(column: EditTableColumn): AriaSort {
    const { active, direction } = this.sortValue();
    if (!column.sortKey || active !== column.sortKey) {
      return null;
    }
    return direction === 'asc' ? 'ascending' : 'descending';
  }

  protected updateSorting(event: {
    active: string | null;
    direction: 'asc' | 'desc';
  }): void {
    this._editFacade.setSorting(event);
  }

  protected getVerifiedTooltip(verified: 'verified' | 'pending' | 'missing'): string {
    return this._tableFacade.getVerifiedTooltip(verified);
  }

  protected canVerify(notLocated: boolean): boolean {
    return this.canWrite() && !notLocated;
  }

  protected verifyTooltip(
    notLocated: boolean,
    verified: 'verified' | 'pending' | 'missing',
  ): string {
    if (!this.canWrite()) {
      return NO_PERMISSION_MESSAGE;
    }
    if (notLocated) {
      return NOT_LOCATED_VERIFY_TOOLTIP;
    }
    return this.getVerifiedTooltip(verified);
  }

  protected toggleVerifyPopover(popover: PopoverDirective): void {
    if (popover.isOpen()) {
      popover.close();
    } else {
      popover.open();
    }
  }

  protected closeOnEscape(event: KeyboardEvent, popover: PopoverDirective): void {
    if (event.key !== 'Escape') {
      return;
    }
    event.preventDefault();
    popover.close();
  }

  protected verifierSite(siteId: string, popover: PopoverDirective): void {
    popover.close();
    void this._editFacade.verifierSite(siteId);
  }

  protected isSiteSelected(siteId: string): boolean {
    return this._editFacade.isSiteSelected(siteId);
  }

  protected toggleSiteSelection(siteId: string): void {
    this._editFacade.toggleSiteSelection(siteId);
  }

  protected hpeTooltip(niveau: NiveauHpe): string {
    return this._tableFacade.hpeTooltipForSitesTable(niveau);
  }

  protected hpeTooltipTitle(niveau: NiveauHpe): string {
    return this._tableFacade.hpeTooltipTitleForSitesTable(niveau);
  }
}
