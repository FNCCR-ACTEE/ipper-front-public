import { inject, resource } from '@angular/core';
import { signalStore } from '@ngrx/signals';
import { SiteStore } from '@domains/sites/sites.store';
import { withResource } from '@shared/tools/signal-store-features';
import { ConsommationsSiteApiService } from './consommations-site-api.service';
import { ConsommationsEauSiteResponse } from './consommations-site.model';

export const ConsommationsSiteStore = signalStore(
  withResource(() => inject(ConsommationsSiteApiService).siteConsommationsResource, {
    name: 'siteConsommations',
  }),
  withResource(
    () => {
      const api = inject(ConsommationsSiteApiService);
      const siteStore = inject(SiteStore);
      return resource({
        params: (): string | undefined => siteStore.selectedSiteId() ?? undefined,
        loader: ({ params: siteId }): Promise<ConsommationsEauSiteResponse> =>
          api.getSiteWaterConsommations(siteId),
      });
    },
    { name: 'siteWaterConsommations' },
  ),
);
