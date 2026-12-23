import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { VehiculesFacade } from '@features/vehicules/vehicules.facade';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { VehiculesStore } from '@features/vehicules/vehicules.store';
import { VehiculesActionsComponent } from '@features/vehicules/ui/vehicules-actions/vehicules-actions.component';
import { VehiculesForm } from '@features/vehicules/vehicules.form';
import { VehiculesHistoriqueComponent } from '@features/vehicules/ui/vehicules-historique/vehicules-historique.component';
import { VehiculesGraphComponent } from '@features/vehicules/ui/vehicules-graph/vehicules-graph.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

@Component({
  selector: 'ipper-vehicules-page',
  templateUrl: './vehicules.page.html',
  styleUrl: './vehicules.page.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeaderComponent,
    VehiculesActionsComponent,
    VehiculesHistoriqueComponent,
    VehiculesGraphComponent,
    EmptyStateComponent,
    ButtonDirective,
    IconComponent,
    NgOptimizedImage,
  ],
  providers: [VehiculesFacade, VehiculesStore, VehiculesForm],
})
export class VehiculesPage {
  private readonly _facade = inject(VehiculesFacade);

  protected readonly isLoading = this._facade.isLoading;
  protected readonly hasNoConsommations = this._facade.hasNoConsommations;
  protected readonly showEmptyState = this._facade.showEmptyState;
  protected readonly canWrite = this._facade.canWrite;
  protected readonly helpUrl =
    'https://ipper.zendesk.com/hc/fr/sections/36033407959837-G%C3%A9rer-mes-v%C3%A9hicules';

  protected openAddConsommation(): void {
    this._facade.openAddConsommation();
  }
}
