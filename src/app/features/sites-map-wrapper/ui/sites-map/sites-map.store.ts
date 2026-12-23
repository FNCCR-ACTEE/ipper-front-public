import { computed, inject } from '@angular/core';
import { signalStore, withComputed, withProps } from '@ngrx/signals';
import { bbox } from '@turf/turf';
import { LngLatBoundsLike } from 'maplibre-gl';
import { CartoApiService } from '@domains/carto/carto.api';
import { OpStore } from '@domains/op/op.store';
import { SiteStore } from '@domains/sites/sites.store';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { MiniFiche } from './sites-map.model';
import { miniFicheAdresse, miniFicheEnergies, sitesBounds } from './sites-map.utils';

const MAX_VISIBLE_ENERGIES = 6;

export const SitesMapStore = signalStore(
  withProps(() => ({
    _carto: inject(CartoApiService),
    _siteStore: inject(SiteStore),
    _opStore: inject(OpStore),
    _pdlsStore: inject(PdlsStore),
  })),
  withComputed((store) => ({
    opId: computed(() => store._opStore.selectedOpData()?.id ?? null),

    selectedSite: computed(() => store._siteStore.selectedSite()),

    centerBounds: computed<LngLatBoundsLike | null>(() => {
      const contour = store._carto.contour();
      if (contour) {
        return bbox(contour) as LngLatBoundsLike;
      }
      if (store._carto.isContourPending()) {
        return null;
      }
      return sitesBounds(store._siteStore.entities());
    }),

    selectedMiniFiche: computed<MiniFiche | null>(() => {
      const site = store._siteStore.selectedSite();
      if (!site) {
        return null;
      }
      const energies = miniFicheEnergies(
        site,
        store._pdlsStore.pdlListEntityMap(),
        store._pdlsStore.typeEnergieEntities(),
      );
      const hiddenEnergies = energies.slice(MAX_VISIBLE_ENERGIES);
      return {
        site,
        usage: site.usagePrincipal ?? null,
        adresse: miniFicheAdresse(site),
        surface: site.surfaceTotale > 0 ? site.surfaceTotale : null,
        surfacesManquantes: site.surfacesManquantes ?? 0,
        energies,
        visibleEnergies: energies.slice(0, MAX_VISIBLE_ENERGIES),
        hiddenEnergiesCount: hiddenEnergies.length,
        hiddenEnergiesLabel: hiddenEnergies.map(({ label }) => label).join(', '),
        pdlCount: site.pdls.length,
      };
    }),
  })),
);
