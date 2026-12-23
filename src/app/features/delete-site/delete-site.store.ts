import { computed, inject } from '@angular/core';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { getPdlTypeEnergieInfo } from '@domains/pdls/pdls.utils';
import { SiteStore } from '@domains/sites/sites.store';
import { signalStore, withComputed } from '@ngrx/signals';

export const DeleteSiteStore = signalStore(
  withComputed((_, siteStore = inject(SiteStore), pdlStore = inject(PdlsStore)) => ({
    isDeletePending: siteStore.deleteSiteIsPending,
    siteName: computed(() => siteStore.selectedSite()?.nom),
    sitePdls: computed(() => {
      const selectedSiteId = siteStore.selectedSiteId();
      if (!selectedSiteId) return [];
      const energyList = pdlStore.typeEnergieEntities();
      return pdlStore
        .pdlListEntities()
        .filter((pdl) =>
          pdl.distribution.items.some(
            (distribution) => distribution.siteId === selectedSiteId,
          ),
        )
        .map((pdl) => ({ ...pdl, energyInfo: getPdlTypeEnergieInfo(pdl, energyList) }));
    }),
  })),
  withComputed((store) => ({
    sitePdlsLength: computed(() => store.sitePdls().length),
    hasPdls: computed(() => store.sitePdls().length > 0),
  })),
);
