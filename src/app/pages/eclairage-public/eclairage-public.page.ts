import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { EclairagePublicFacade } from '@features/eclairage-public/eclairage-public.facade';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { EclairagePublicStore } from '@features/eclairage-public/eclairage-public.store';
import { EclairagePublicActionsComponent } from '@features/eclairage-public/ui/eclairage-public-actions/eclairage-public-actions.component';
import { EclairagePublicForm } from '@features/eclairage-public/eclairage-public.form';
import { EclairagePublicHistoriqueComponent } from '@features/eclairage-public/ui/eclairage-public-historique/eclairage-public-historique.component';
import { EclairagePublicGraphComponent } from '@features/eclairage-public/ui/eclairage-public-graph/eclairage-public-graph.component';
import { EclairagePublicRattachementComponent } from '@features/eclairage-public/ui/eclairage-public-rattachement/eclairage-public-rattachement.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

@Component({
  selector: 'ipper-eclairage-public-page',
  templateUrl: './eclairage-public.page.html',
  styleUrl: './eclairage-public.page.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeaderComponent,
    EclairagePublicActionsComponent,
    EclairagePublicHistoriqueComponent,
    EclairagePublicGraphComponent,
    EclairagePublicRattachementComponent,
    EmptyStateComponent,
    ButtonDirective,
    IconComponent,
    NgOptimizedImage,
  ],
  providers: [EclairagePublicFacade, EclairagePublicStore, EclairagePublicForm],
})
export class EclairagePublicPage {
  private readonly _facade = inject(EclairagePublicFacade);

  protected readonly isLoading = this._facade.isLoading;
  protected readonly hasNoConsommations = this._facade.hasNoConsommations;
  protected readonly showEmptyState = this._facade.showEmptyState;
  protected readonly canWrite = this._facade.canWrite;
  protected readonly metersCount = this._facade.metersCount;
  protected readonly helpUrl =
    'https://ipper.zendesk.com/hc/fr/sections/36156697067037-%C3%89clairage-public';

  protected openAddConsommation(): void {
    this._facade.openAddConsommation();
  }
}
