import { withEntityResources } from '@angular-architects/ngrx-toolkit';
import { inject, resource } from '@angular/core';
import { AdressesApiService } from '@domains/adresses/adresses.api';
import { RNB } from '@domains/adresses/adresses.models';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { BatimentStore } from '@domains/batiment/batiment.store';
import { AdresseBan } from '@domains/sites/site-creation.models';
import { BanId, BaseAdresse } from '@shared/types/adresse.types';
import { SiteStore } from '@domains/sites/sites.store';
import { signalStore, withMethods, withProps } from '@ngrx/signals';

export const AdressesStore = signalStore(
  { providedIn: 'root' },
  withProps(() => ({
    _adressesApiService: inject(AdressesApiService),
    _siteStore: inject(SiteStore),
    _batimentStore: inject(BatimentStore),
  })),
  withEntityResources((store) => {
    return resource({
      params: () => {
        const siteId = store._siteStore.selectedSiteId();
        if (siteId) {
          const batiments = store._batimentStore.batimentsEntityMap()[siteId];
          if (batiments) {
            const rnbs = batiments.batiments.flatMap((batiment) =>
              batiment.rnbs.map((rnb) => ({ rnb: rnb.rnbId, batId: batiment.id })),
            );
            if (rnbs.length === 0) {
              return undefined;
            }
            return { siteId, rnbs };
          }
          return undefined;
        }
        return undefined;
      },
      loader: async ({ params }) => {
        const response = await store._adressesApiService.getAdresses(
          params.rnbs.map((rnb) => rnb.rnb),
        );
        return AdressesUtils.mapAndGroupAdresses(response, params);
      },
      defaultValue: [],
    });
  }),
  withMethods((store) => ({
    getRnbsByParcelle: (reference: string): Promise<RNB[]> =>
      store._adressesApiService.getRnbsByParcelle(reference),
    searchBanAdresses: (text: string): Promise<AdresseBan[]> =>
      store._adressesApiService.searchBanAdresses(text),
    getFullAdresse(
      cleInteropBan: BanId,
      fallbackAdresse?: (BaseAdresse & { cleInteropBan: BanId }) | null,
    ): AdresseBan | null {
      const rnbMatch = store
        .entities()
        .find((a) => a.adresse.cleInteropBan === cleInteropBan);
      if (rnbMatch) {
        return AdressesUtils.convertRnbAdresstoAdress(rnbMatch.adresse, rnbMatch.point);
      }
      if (fallbackAdresse?.cleInteropBan === cleInteropBan) {
        return { ...fallbackAdresse, position: null };
      }
      return null;
    },
  })),
);
