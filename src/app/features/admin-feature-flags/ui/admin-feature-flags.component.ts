import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { ActeeDataTableComponent } from '@shared/components/data-table/data-table.component';
import {
  ActeeDataTableDataConfiguration,
  ActeeDataTableHeaderConfiguration,
} from '@shared/components/data-table/data-table.model';
import { SwitchDirective } from '@shared/components/forms/switch/switch.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { FeatureFlagState } from '@domains/admin/feature-flags/feature-flag-states.models';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { LoaderComponent } from '@shared/components/loader/loader.component';
import { AdminFeatureFlagsFacade } from '../admin-feature-flags.facade';
import { FeatureFlagRow } from '../admin-feature-flags.models';
import { AdminFeatureFlagsStore } from '../admin-feature-flags.store';

// Fixed widths make the Feature column wrap instead of pushing the switch out of view.
const TABLE_HEADERS: ActeeDataTableHeaderConfiguration[] = [
  { title: 'Feature' },
  { title: 'Modifié par', width: '200px' },
  { title: 'Modifié le', width: '160px' },
  { title: 'Activation', width: '240px' },
];

const OBSOLETE_TABLE_HEADERS: ActeeDataTableHeaderConfiguration[] = [
  { title: 'Flag' },
  { title: 'État en base' },
  { title: 'Modifié par' },
  { title: 'Modifié le' },
  { title: 'Action' },
];

@Component({
  selector: 'ipper-admin-feature-flags',
  imports: [
    PageHeaderComponent,
    LoaderComponent,
    ActeeDataTableComponent,
    ButtonDirective,
    IconComponent,
    InfoboxComponent,
    SwitchDirective,
    DatePipe,
  ],
  providers: [AdminFeatureFlagsFacade, AdminFeatureFlagsStore],
  templateUrl: './admin-feature-flags.component.html',
  styleUrl: './admin-feature-flags.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminFeatureFlagsComponent {
  private readonly _facade = inject(AdminFeatureFlagsFacade);

  protected readonly rows = this._facade.rows;
  protected readonly isLoading = this._facade.isLoading;
  protected readonly error = this._facade.error;
  protected readonly canWrite = this._facade.canWrite;
  protected readonly obsoleteFlags = this._facade.obsoleteFlags;
  protected readonly canDelete = this._facade.canDelete;
  protected readonly tableHeaders = TABLE_HEADERS;
  protected readonly obsoleteTableHeaders = OBSOLETE_TABLE_HEADERS;

  protected dataTable(): ActeeDataTableDataConfiguration<FeatureFlagRow>[] {
    return this.rows().map((row) => ({ id: row.name, data: row }));
  }

  protected obsoleteDataTable(): ActeeDataTableDataConfiguration<FeatureFlagState>[] {
    return this.obsoleteFlags().map((flag) => ({ id: flag.name, data: flag }));
  }

  protected reload(): void {
    this._facade.reload();
  }

  protected toggle(row: FeatureFlagRow, isEnabled: boolean): void {
    void this._facade.toggle(row, isEnabled);
  }

  protected deleteObsolete(flag: FeatureFlagState): void {
    void this._facade.deleteObsolete(flag);
  }
}
