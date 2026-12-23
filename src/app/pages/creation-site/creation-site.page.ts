import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AbandonTrackable } from '@core/analytics/track-abandon';
import { SiteFormSchema } from '@domains/sites/site-creation.schema';
import { BatimentFormSchema } from '@domains/batiment/batiment.schema';
import { CreateSiteComponent } from '@features/create-site/ui/create-site.component';
import { CreateSiteFacade } from '@features/create-site/create-site.facade';
import { CreateSiteStore } from '@features/create-site/create-site.store';
import { CreateSiteFormService } from '@features/create-site/create-site.form';
import { SiteGeometriesService } from '@features/create-site/services/site-geometries.service';

@Component({
  selector: 'ipper-creation-site-page',
  imports: [CreateSiteComponent],
  providers: [
    CreateSiteStore,
    CreateSiteFacade,
    CreateSiteFormService,
    SiteFormSchema,
    BatimentFormSchema,
    SiteGeometriesService,
  ],
  templateUrl: './creation-site.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreationSitePage implements AbandonTrackable {
  private readonly _facade = inject(CreateSiteFacade);

  public isAbandoned(): boolean {
    return this._facade.isAbandoned();
  }
}
